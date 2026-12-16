# Light Arena (Android prototype)

A small offline Android prototype inspired by the supplied Light Wars AR screenshots. It includes:
- A home screen with Armory, Squad, and Match flows
- Upgradeable fictional pulse blaster stats
- Squad selection with training bots
- A touch-friendly first-person-style arena, target tagging, score, timer, energy and reload

## Build the APK with GitHub Actions
1. Create a new GitHub repository.
2. Upload the **contents** of this folder to the repository (keep `.github/workflows/build-apk.yml`).
3. Open **Actions** and run **Build Android APK**, or push to `main` / `master`.
4. Open the successful workflow run, scroll to **Artifacts**, and download `LightArena-debug-apk`.
5. Extract the ZIP and install `app-debug.apk` on an Android phone. You may need to allow installation from your file manager/browser.

## Build locally
Requires JDK 17 and Gradle 8.9:

```bash
gradle assembleDebug
```

APK output: `app/build/outputs/apk/debug/app-debug.apk`.

## Current limitations
This is a playable starter prototype, not a full recreation of Light Wars AR. The arena is rendered in 2D with a first-person presentation. Camera-based AR, real nearby-device discovery, online multiplayer, accounts, voice chat, 3D assets, and production signing are not implemented. Those require additional development and testing. All weapons are fictional game props.
