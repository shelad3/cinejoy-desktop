# Cinejoy Desktop

[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-red.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/shelad3/cinejoy-desktop?display_name=tag)](https://github.com/shelad3/cinejoy-desktop/releases/latest)

A lightweight, custom desktop app for [cinejoy.pk](https://cinejoy.pk), built with Electron. Windows builds use Inno Setup; Linux builds ship as AppImage and `.deb`.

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

Get the latest release from [GitHub Releases](https://github.com/shelad3/cinejoy-desktop/releases/latest).

### Linux

- **AppImage** - portable, no installation required:

  ```bash
  chmod +x cinejoy-desktop-*.AppImage
  ./cinejoy-desktop-*.AppImage
  ```

- **Debian / Ubuntu (.deb)**:

  ```bash
  sudo apt install ./cinejoy-desktop-*.deb
  ```

The Linux build uses the freedesktop autostart directory for the "launch at startup" setting. ABDM handoff works the same way as on Windows when AB Download Manager is listening on `127.0.0.1:15151`.

## Development

Requires Node.js 22.12 or newer (Electron 41 requires it).

```bash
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

## Build Linux Packages

Requires Node.js 22.12+ and the usual Electron build tooling on Linux.

```bash
npm run package:linux
```

Output:

- `dist/cinejoy-desktop-<version>-<arch>.AppImage`
- `dist/cinejoy-desktop-<version>-<arch>.deb`

For an unpacked build (useful for quick testing):

```bash
npm run pack:linux
```

## Auto-update

The app checks GitHub Releases on startup and notifies when a newer version is available. On Linux it links to the latest AppImage/.deb release assets. The repository used for update checks is read from `package.json` and can be overridden with `CINEJOY_UPDATE_REPO=owner/repo`.

## License

[PolyForm Noncommercial 1.0.0](LICENSE) - free to use and modify, **not for resale or commercial use**.
