# Light Arena 0.3.1 - Camera + Local LAN Prototype

Android prototype with a live CameraX preview and a basic local Wi-Fi / hotspot multiplayer transport.

## Build APK with GitHub Actions

1. Upload the contents of this folder to the root of your GitHub repository (replace the previous project files).
2. Open **Actions** and choose **Build Android APK**.
3. Choose **Run workflow**.
4. When the run succeeds, download **LightArena-debug-apk** from the Artifacts section.

The workflow pins Java 17 and Gradle 8.9 for Android Gradle Plugin 8.7.3, prints full Gradle stack traces on failure, and uploads the debug APK on success.

## Camera

The app requests Android camera permission when a match starts. The match screen uses a CameraX `PreviewView` behind a transparent WebView overlay. Use the **CAM** button to switch between rear and front cameras.

## Local multiplayer

Connect all phones to the same Wi-Fi network or one phone's hotspot. One phone selects **Create Local Room** and shares the displayed LAN IP. Other phones enter that IP and press **Join**. The prototype uses a WebSocket server on TCP port 8765.

## Important prototype limits

This project is not yet a full ARCore game. Targets are currently simple screen-space training graphics over the live camera preview; world tracking, plane detection, world-anchored 3D objects, robust player synchronization and hit validation are still future work. The LAN transport is a prototype and should be tested on the target phones and network.

## Build configuration fix in 0.3.1

The LAN WebSocket server now overrides the library's public `broadcast(String)` method with public visibility and delegates socket delivery to `super.broadcast`, then forwards the same message to the WebView. The AndroidX Core dependency and Java 17 compile options are explicitly declared. GitHub Actions dependencies are updated.
