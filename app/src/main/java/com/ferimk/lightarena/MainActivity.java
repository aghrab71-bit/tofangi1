package com.ferimk.lightarena;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.net.wifi.WifiManager;
import androidx.activity.ComponentActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.camera.core.CameraSelector;
import androidx.camera.core.Preview;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.view.PreviewView;
import com.google.common.util.concurrent.ListenableFuture;
import java.net.InetAddress;
import java.net.Inet4Address;
import java.net.NetworkInterface;
import java.net.InetSocketAddress;
import java.util.Collections;
import java.util.concurrent.ExecutionException;
import org.java_websocket.WebSocket;
import org.java_websocket.handshake.ClientHandshake;
import org.java_websocket.server.WebSocketServer;
import org.java_websocket.client.WebSocketClient;
import org.json.JSONObject;

public class MainActivity extends ComponentActivity {
  private static final int CAMERA_REQUEST = 410;
  private FrameLayout root;
  private PreviewView cameraPreview;
  private WebView web;
  private ProcessCameraProvider cameraProvider;
  private boolean frontCamera = false;
  private boolean cameraWanted = false;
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
    root = new FrameLayout(this);
    cameraPreview = new PreviewView(this);
    cameraPreview.setImplementationMode(PreviewView.ImplementationMode.COMPATIBLE);
    cameraPreview.setScaleType(PreviewView.ScaleType.FILL_CENTER);
    cameraPreview.setVisibility(View.GONE);
    root.addView(cameraPreview, new FrameLayout.LayoutParams(-1, -1));
    web = new WebView(this);
    web.setBackgroundColor(Color.TRANSPARENT);
    web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(true);
    web.addJavascriptInterface(new LanBridge(), "AndroidLan");
    web.addJavascriptInterface(new CameraBridge(), "AndroidCamera");
    web.setWebChromeClient(new WebChromeClient());
    root.addView(web, new FrameLayout.LayoutParams(-1, -1));
    setContentView(root);
    web.loadUrl("file:///android_asset/index.html");
  }

  private void js(String script) {
    runOnUiThread(() -> { if (web != null) web.evaluateJavascript(script, null); });
  }
  private void startCamera() {
    cameraWanted = true;
    runOnUiThread(() -> {
      cameraPreview.setVisibility(View.VISIBLE);
      if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
        ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.CAMERA}, CAMERA_REQUEST);
      } else bindCamera();
    });
  }
  private void bindCamera() {
    if (!cameraWanted) return;
    ListenableFuture<ProcessCameraProvider> future = ProcessCameraProvider.getInstance(this);
    future.addListener(() -> {
      try {
        cameraProvider = future.get();
        Preview preview = new Preview.Builder().build();
        preview.setSurfaceProvider(cameraPreview.getSurfaceProvider());
        CameraSelector selector = new CameraSelector.Builder().requireLensFacing(
          frontCamera ? CameraSelector.LENS_FACING_FRONT : CameraSelector.LENS_FACING_BACK).build();
        cameraProvider.unbindAll();
        cameraProvider.bindToLifecycle(this, selector, preview);
        js("window.onCameraStatus && window.onCameraStatus('READY','');");
      } catch (Exception e) {
        js("window.onCameraStatus && window.onCameraStatus('ERROR'," + JSONObject.quote(e.getMessage() == null ? "Camera unavailable" : e.getMessage()) + ");");
      }
    }, ContextCompat.getMainExecutor(this));
  }
  private void stopCamera() {
    cameraWanted = false;
    runOnUiThread(() -> {
      if (cameraProvider != null) cameraProvider.unbindAll();
      cameraPreview.setVisibility(View.GONE);
      js("window.onCameraStatus && window.onCameraStatus('OFF','');");
    });
  }
  @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
    super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    if (requestCode == CAMERA_REQUEST) {
      if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) bindCamera();
      else {
        cameraPreview.setVisibility(View.GONE);
        js("window.onCameraStatus && window.onCameraStatus('DENIED','Camera permission is required for AR mode');");
      }
    }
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

  private class CameraBridge {
    @JavascriptInterface public void start() { startCamera(); }
    @JavascriptInterface public void stop() { stopCamera(); }
    @JavascriptInterface public void switchCamera() {
      runOnUiThread(() -> { frontCamera = !frontCamera; if (cameraWanted && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) bindCamera(); });
    }
  }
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
    @Override public void onClose(WebSocket conn, int code, String reason, boolean remote) { broadcast(new JSONObjectSafe("peer_count", getConnections().size()).value); }
    @Override public void onMessage(WebSocket conn, String message) { broadcast(message); }
    @Override public void onError(WebSocket conn, Exception ex) { }
    @Override public void onStart() { }
    void broadcast(String message) { for (WebSocket c : getConnections()) if (c.isOpen()) c.send(message); broadcastToWeb(message); }
  }
  private static class JSONObjectSafe {
    final String value;
    JSONObjectSafe(String type, int count) { value = "{\"type\":\"" + type + "\",\"count\":" + count + "}"; }
  }
  @Override protected void onDestroy() { stopCamera(); new LanBridge().stop(); super.onDestroy(); }
  @Override public void onBackPressed() { super.onBackPressed(); }
}
