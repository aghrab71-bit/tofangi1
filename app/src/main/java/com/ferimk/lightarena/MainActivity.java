package com.ferimk.lightarena;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.view.View;
import android.view.WindowManager;
import android.net.wifi.WifiManager;
import android.content.Context;
import java.net.InetAddress;
import java.net.Inet4Address;
import java.net.NetworkInterface;
import java.net.InetSocketAddress;
import java.util.Collections;
import org.java_websocket.WebSocket;
import org.java_websocket.handshake.ClientHandshake;
import org.java_websocket.server.WebSocketServer;
import org.java_websocket.client.WebSocketClient;
import org.json.JSONObject;

public class MainActivity extends Activity {
  private WebView web;
  private ArenaServer server;
  private WebSocketClient client;
  private WifiManager.MulticastLock multicastLock;

  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    getWindow().getDecorView().setSystemUiVisibility(
      View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN |
      View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
      View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    web = new WebView(this);
    web.setBackgroundColor(0xff071225);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(true);
    web.addJavascriptInterface(new LanBridge(), "AndroidLan");
    web.setWebChromeClient(new WebChromeClient());
    setContentView(web);
    web.loadUrl("file:///android_asset/index.html");
  }

  private void js(String script) {
    runOnUiThread(() -> { if (web != null) web.evaluateJavascript(script, null); });
  }
  private String localIp() {
    try {
      WifiManager wm = (WifiManager)getApplicationContext().getSystemService(Context.WIFI_SERVICE);
      int ip = wm.getConnectionInfo().getIpAddress();
      if (ip != 0) return String.format(java.util.Locale.US, "%d.%d.%d.%d", ip & 255, (ip >> 8) & 255, (ip >> 16) & 255, (ip >> 24) & 255);
      for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces()))
        for (InetAddress a : Collections.list(ni.getInetAddresses()))
          if (!a.isLoopbackAddress() && a instanceof Inet4Address) return a.getHostAddress();
    } catch (Exception ignored) {}
    return "IP unavailable";
  }
  private void broadcastToWeb(String json) { js("window.onLanMessage && window.onLanMessage(" + JSONObject.quote(json) + ");"); }

  private class LanBridge {
    @JavascriptInterface public void startHost() {
      try {
        if (server != null) server.stop();
        WifiManager wm = (WifiManager)getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        multicastLock = wm.createMulticastLock("LightArenaLAN"); multicastLock.setReferenceCounted(false); multicastLock.acquire();
        server = new ArenaServer(); server.start();
        js("window.onLanStatus && window.onLanStatus('HOSTING'," + JSONObject.quote(localIp()) + ");");
      } catch (Exception e) { js("window.onLanStatus && window.onLanStatus('ERROR'," + JSONObject.quote(e.getMessage()) + ");"); }
    }
    @JavascriptInterface public void joinHost(String host) {
      try {
        if (client != null) client.close();
        client = new WebSocketClient(new java.net.URI("ws://" + host.trim() + ":8765")) {
          @Override public void onOpen(ClientHandshake h) { js("window.onLanStatus && window.onLanStatus('CONNECTED'," + JSONObject.quote(host) + ");"); }
          @Override public void onMessage(String message) { broadcastToWeb(message); }
          @Override public void onClose(int code, String reason, boolean remote) { js("window.onLanStatus && window.onLanStatus('DISCONNECTED'," + JSONObject.quote(reason) + ");"); }
          @Override public void onError(Exception ex) { js("window.onLanStatus && window.onLanStatus('ERROR'," + JSONObject.quote(ex.getMessage()) + ");"); }
        };
        client.connect();
      } catch (Exception e) { js("window.onLanStatus && window.onLanStatus('ERROR'," + JSONObject.quote(e.getMessage()) + ");"); }
    }
    @JavascriptInterface public void send(String message) {
      try {
        if (client != null && client.isOpen()) client.send(message);
        if (server != null) server.broadcast(message);
      } catch (Exception ignored) {}
    }
    @JavascriptInterface public void stop() {
      try { if (client != null) client.close(); } catch (Exception ignored) {}
      try { if (server != null) { server.stop(); server = null; } } catch (Exception ignored) {}
      try { if (multicastLock != null && multicastLock.isHeld()) multicastLock.release(); } catch (Exception ignored) {}
      js("window.onLanStatus && window.onLanStatus('OFFLINE','');");
    }
  }

  private class ArenaServer extends WebSocketServer {
    ArenaServer() { super(new InetSocketAddress(8765)); }
    @Override public void onOpen(WebSocket conn, ClientHandshake handshake) {
      try { conn.send(new JSONObject().put("type", "welcome").put("players", getConnections().size()).toString()); } catch (Exception ignored) {}
      broadcast(new JSONObjectSafe("peer_count", getConnections().size()).value);
    }
    @Override public void onClose(WebSocket conn, int code, String reason, boolean remote) {
      broadcast(new JSONObjectSafe("peer_count", getConnections().size()).value);
    }
    @Override public void onMessage(WebSocket conn, String message) { broadcast(message); }
    @Override public void onError(WebSocket conn, Exception ex) { }
    @Override public void onStart() { }
    void broadcast(String message) { for (WebSocket c : getConnections()) if (c.isOpen()) c.send(message); broadcastToWeb(message); }
  }
  private static class JSONObjectSafe {
    final String value;
    JSONObjectSafe(String type, int count) { value = "{\"type\":\"" + type + "\",\"count\":" + count + "}"; }
  }
  @Override protected void onDestroy() { new LanBridge().stop(); super.onDestroy(); }
  @Override public void onBackPressed() { super.onBackPressed(); }
}
