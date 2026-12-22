# Guanwu · 观物

Guanwu is a Chinese-language Android app for practicing visual analysis. Study a print, compare two interiors, or use a stage set to explore how lighting directs attention.

[Download the APK](https://github.com/zolicat/guanwu/releases/latest) · [中文](README.md) · [Weekly archive](https://github.com/zolicat/guanwu-weekly)

## What you can do

- Explore six lessons on interior, film and editorial lighting. Save one setup and compare it with another as you adjust the direction, softness, fill, color temperature and accent light. The illustrations show visual relationships and do not measure illuminance.

- Explore interiors, architecture, film sets, stages, exhibitions and installations from public feeds. Browse photo sequences, compare two projects and organize references with tags and notes.
- Study 20 open-access artworks, 18 lessons, 14 design styles and 10 designer profiles offline. Experiment with composition guides, color sampling, grayscale and furniture layouts.
- Browse dated weekly selections with a short reading prompt and exercise. The cutoff is Sunday at 18:00 Beijing time. Publication and opt-in notifications can be delayed. The historical selection is not continuous.

## Installation and privacy

Install the signed APK on Android 8.0 or later with a recent Android System WebView. No account is required. Favorites, notes and exercises stay on the device and are removed on uninstall. Online discovery and scheduled refresh contact the publishers, their image hosts and the GitHub archive. Text-based categories are approximate.

Optional AI analysis requires your own Alibaba Cloud Model Studio key for Beijing. Only after confirmation does the app send a compressed image and the prompt to Qwen3-VL-Plus. Service charges may apply. Local color and composition tools work without a key.

## Build

Set `JAVA_HOME` to JDK 21 and `ANDROID_HOME` to an Android SDK with Platform 36 and Build Tools 35.0.0. Install Node.js 22 or newer, Bash, zip and shasum.

```sh
node --test tests/*.test.mjs
bash build.sh
```

The default output is `out/Guanwu-unsigned.apk`. Sign it with your own key before installing. The official release key is not distributed. See [the Chinese guide](GUIDE.md) for browser and emulator tests.

Original code and original teaching materials are available under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) and [artwork credits](SOURCES.md) for the separate terms that apply to other material.
