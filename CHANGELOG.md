# Changelog

All notable changes to Phone Mirror are documented here. Version numbers follow the releases on GitHub.

## 2026-12-23

Keeps the wireless debugging confirmation and the Phones list in sync.

### Fixed

- Wait for ADB to report the phone ready and refresh the Phones list before confirming a Wi-Fi connection. Report a failed disconnect as an error. ([PR #2](https://github.com/joelm3103/PhoneMirror-scrcpy-gui-/pull/2))

## 2026-11-30

Retrospective entry for file transfer in both directions over adb. ADR-1 records the decision in [`docs/DECISIONS.md`](docs/DECISIONS.md).

### Added

- **Files…** opens a Send / Get dialog with the following options. ([PR #1](https://github.com/Timoteee/PhoneMirror-scrcpy-gui-/pull/1))
  - Send files (multi-select), a folder with everything inside it, or drop files onto the dialog
  - Install `.apk` files with `adb install -r`
  - Send to `/sdcard/Download` by default, with the target checked before transfer
  - Browse one phone folder at a time with an editable location bar
  - Run transfers sequentially with live progress and Cancel
  - Keep existing PC files by adding a number to the name of each new copy
  - Calculate progress from bytes received, with folder copies and installs showing indeterminate progress
  - List folders with thousands of entries and show the first 500 rows with a count
  - Explain Android's scoped-storage restrictions in the dialog

## 1.1.0 — 2026-11-06

Linux x64 packages, alongside the Windows builds.

- Debian package (`PhoneMirror_<version>_amd64.deb`) and AppImage
- Bundles the official scrcpy 5.0.1 Linux build, including adb
- The Debian package installs udev rules so adb can open the phone over USB
- A phone that Linux cannot open is labeled as a USB permission problem

## 1.0.0 — 2026-11-06

First public release of Phone Mirror for 64-bit Windows.

- Lists phones from `adb devices -l` and refreshes every two seconds
- Starts one scrcpy window for the selected phone, or one window for every ready phone
- Connects over Wi-Fi, pairs with an Android 11+ pairing code, or switches a USB phone to Wi-Fi
- Picture, sound, window, input, and capture options, with Everyday, Low latency, High quality, and Recording presets
- Saves your own presets on this PC
- Shows the exact scrcpy argument list and a session log
- Explains common adb and scrcpy failures in plain language
- Light, dark, and system themes
- Bundles the official scrcpy 5.0.1 Windows build, including adb
- Portable exe and an NSIS installer
