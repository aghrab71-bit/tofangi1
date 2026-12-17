# Light Arena - Local Multiplayer Prototype

Android prototype inspired by the supplied Light Wars AR interface. This update adds a **local Wi-Fi / hotspot multiplayer foundation**.

## Included in this build
- Armory and fictional pulse blaster upgrades
- Squad selection and training arena
- Local room hosting on the host phone (WebSocket server, TCP port `8765`)
- Join by entering the host phone's local IP address
- Player presence, position, score and shot-event relay over the local network
- Basic remote-player markers in the arena
- GitHub Actions workflow to build a debug APK

## Join a local match
1. Connect every Android phone to the **same Wi-Fi network or one phone's hotspot**. Internet access is not required.
2. Install and open Light Arena on the host phone. Choose **Squad Up → Local Multiplayer → Create Local Room**.
3. Share the displayed IP address with the other players.
4. On each joining phone, choose **Squad Up → Local Multiplayer**, enter the host IP and tap **Join**.
5. Start the match on each device.

The host phone must keep the app open and remain connected to the same network. Some guest Wi-Fi networks isolate devices; if joining fails, use a phone hotspot instead. The Android firewall/network policy must allow local TCP traffic on port 8765.

## Build APK with GitHub Actions
1. Create a GitHub repository.
2. Upload the **contents** of this folder to the repository root (keep `.github/workflows/build-apk.yml`).
3. Open **Actions** and run **Build Android APK**, or push to `main` / `master`.
4. Open the successful workflow run, scroll to **Artifacts**, and download `LightArena-debug-apk`.
5. Extract the artifact ZIP and install `app-debug.apk` on an Android phone.

## Current development status / important limitations
This is an early LAN networking prototype, not yet a complete AR laser-tag game. The local WebSocket transport relays player position, score and shot events, and displays basic remote-player markers. It does **not yet** provide authoritative shared hit detection, synchronized round state, automatic nearby-device discovery, team balancing, or anti-cheat handling.

The current arena is still a 2D training scene. Camera passthrough, ARCore plane/feature tracking, persistent 3D anchors, 3D weapons/targets and true spatial hit detection are **not implemented yet**. These are the next major development phase and require testing on supported ARCore Android devices.

All weapons are fictional game props.
