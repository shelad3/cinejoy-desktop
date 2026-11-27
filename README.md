# Cinejoy Desktop

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-red.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/shelad3/cinejoy-desktop?display_name=tag)](https://github.com/shelad3/cinejoy-desktop/releases/latest)

A lightweight, custom Windows desktop app for [cinejoy.pk](https://cinejoy.pk), built with Electron and packaged with Inno Setup.

> **License note:** Free to use, modify, and share for noncommercial purposes. **Not for resale or commercial use.** See [LICENSE](LICENSE).

## Features

- **Focused desktop wrapper** - cinejoy.pk in a clean native window.
- **Native download manager** - progress/speed, pause/resume/cancel/retry, open/show file.
- **AB Download Manager handoff** - optional integration; if AB DM is running locally, downloads can be sent to it, otherwise native download is used.
- **Ad/tracker blocking** - toggleable Ghostery-based blocking.
- **Mini player** - always-on-top mini window (`Ctrl+M`).
- **Privacy controls** - clear browsing data, clear-on-exit option, persistent session.
- **Quality of life** - settings, custom UA, ask-save-location, startup toggle, keyboard shortcuts.

## Download

Get the latest installer from [GitHub Releases](https://github.com/shelad3/cinejoy-desktop/releases/latest).

## Development

```powershell
npm install
npm start
```

## Build Windows Installer

Requires [Inno Setup 6+](https://jrsoftware.org/isdl.php) (`ISCC.exe` on PATH or default install path).

```powershell
npm run package:win
npm run build:installer
```

Output: `installer/Cinejoy-Setup.exe`

## Auto-update

The app checks GitHub Releases on startup and notifies when a newer version is available. It opens the latest release page for download.

## License

[PolyForm Noncommercial 1.0.0](LICENSE) - free to use and modify, **not for resale or commercial use**.
