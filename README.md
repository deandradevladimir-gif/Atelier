<div align="center">
  <img src="src-tauri/icons/128x128@2x.png" alt="Atelier Logo" width="140"/>
  <h1>Atelier</h1>
  <p><strong>A Linux game library manager with cloud backups, save sync and peer-to-peer remote play.</strong></p>

![Status](https://img.shields.io/badge/status-in%20development-orange)
![Rust](https://img.shields.io/badge/Rust-000000?logo=rust&logoColor=white)
![Tauri](https://img.shields.io/badge/Tauri-24C8DB?logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/license-GPL--3.0-blue)

</div>

---

## Overview

**Atelier** is a desktop app for Linux that keeps your whole game library in one place, whether the games are native, run through Wine/Proton, or need an emulator. Games are packed into compressed images stored in **your own cloud drive**, mounted on demand instead of extracted, and your saves follow you between machines. It also lets you play remotely with friends over a private peer-to-peer network.

No central servers and no accounts with a third party: the storage is yours, and credentials are kept in the system keyring.

## Screenshots

![Library: recent games carousel and platforms](docs/screenshots/library.webp)

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/profile.webp" alt="Player profile" /><br/><sub><b>Profile</b>: level, achievements, play time and friends</sub></td>
    <td width="50%"><img src="docs/screenshots/multiplayer.webp" alt="Online multiplayer" /><br/><sub><b>Multiplayer</b>: host or join a private P2P network</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/settings.webp" alt="Settings" /><br/><sub><b>Settings</b>: themes, storage, network and integrations</sub></td>
    <td width="50%"></td>
  </tr>
</table>

## Features

| Area | What it does |
|---|---|
| **Library** | One library for native Linux, Windows (Lutris/Wine) and emulated games. Imports sideloaded games from Heroic and pulls covers and metadata from SteamGridDB and the Steam API. |
| **Compressed game images** | Packs each game, including its Wine prefix, into a single SquashFS image. Games are mounted with `squashfuse` + `fuse-overlayfs` and run directly from the image, so nothing has to be extracted and the original stays untouched. |
| **Bring-your-own cloud** | Uses your own Google Drive (through `rclone`) to store and sync the catalog. Downloads and uploads can be paused, resumed and cancelled, with a live speed chart. |
| **Cloud saves** | Uploads and restores saves per game and detects conflicts between devices, letting you choose which version to keep. |
| **Mods** | Packs, uploads and toggles mods per game. |
| **Emulators** | Downloads emulators as AppImages, configures them and keeps per-game profiles and gamepad mappings. |
| **Remote play** | Built on Sunshine (host) and Moonlight (client), with display and audio management for the host. |
| **P2P network** | Creates a private mesh VPN with EasyTier, generates credentials and lets friends join to play together. |
| **Social** | Friend codes, friend requests, blocking and Steam-style achievements. |
| **Interface** | React + Tailwind UI with a live theme editor, available in English, Spanish and Portuguese. |
| **Security** | API credentials are entered by the user and stored in the Linux keyring, never in plain text. No telemetry. |

## Architecture

```mermaid
flowchart LR
    UI["React 19 + TypeScript<br/>Tailwind · Framer Motion"] -- "Tauri IPC (commands)" --> CORE["Rust core<br/>Tauri · Tokio"]

    CORE --> CLOUD[["rclone<br/>Google Drive"]]
    CORE --> FS[["squashfuse · fuse-overlayfs<br/>mksquashfs"]]
    CORE --> RUN[["Lutris / Wine<br/>Emulators (AppImage)"]]
    CORE --> NET[["EasyTier<br/>P2P mesh VPN"]]
    CORE --> STREAM[["Sunshine · Moonlight"]]
    CORE --> KEY[("System keyring")]
    CORE --> API{{"SteamGridDB · Steam Web API"}}
```

The frontend never touches the system directly: every action goes through typed Tauri commands handled by the Rust core, which orchestrates the external tools as async child processes (Tokio), tracks their progress and reports it back to the UI.

## Roadmap

- [x] Library, metadata and launching (Lutris, emulators, Heroic import)
- [x] SquashFS packaging and on-demand mounting
- [x] Google Drive sync with resumable transfers
- [x] Cloud saves with conflict resolution
- [x] P2P network and remote play
- [x] Theme editor and translations (EN / ES / PT)
- [x] Prebuilt `.deb` / `.rpm` packages in GitHub Releases
- [ ] 🚧 Nextcloud (WebDAV) as an alternative cloud provider — experimental
- [ ] Split the Rust core into modules and add unit tests
- [ ] Continuous integration (build, `clippy`, type checking)

## Getting started

### Download

Get the latest `.deb` or `.rpm` from [Releases](https://github.com/deandradevladimir-gif/Atelier/releases/latest):

```bash
sudo apt install ./Atelier_*_amd64.deb      # Debian / Ubuntu
sudo dnf install ./Atelier-*.x86_64.rpm     # Fedora / openSUSE
```

### Requirements

Atelier targets Linux. It relies on these tools at runtime:

```bash
# Debian / Ubuntu
sudo apt install lutris squashfs-tools squashfuse fuse-overlayfs rclone flatpak libsecret-tools
```

### Build from source

Requires [Rust](https://rustup.rs), Node.js 20+ and the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for Linux.

```bash
git clone https://github.com/deandradevladimir-gif/Atelier.git
cd Atelier
npm install
npm run tauri dev      # development
npm run tauri build    # .deb / .rpm packages in src-tauri/target/release/bundle
```

On Arch Linux the included `PKGBUILD` can be used with `makepkg -si`.

### First launch

1. Follow the setup wizard.
2. Enter your own **Google Drive API credentials** (Client ID and Secret), so the traffic and the data stay yours.
3. Optionally add a **SteamGridDB API key** to fetch covers and backgrounds automatically.

## Project structure

```
Atelier/
├── src/                 # React frontend
│   ├── components/      # Library, game details, transfers, multiplayer, settings…
│   └── locales/         # en / es / pt translations
├── src-tauri/
│   └── src/
│       ├── lib.rs       # Tauri commands: library, cloud, mounting, emulators, network
│       ├── social.rs    # Friends, requests and blocking
│       └── watcher.rs   # Achievement watcher
└── PKGBUILD             # Arch Linux package
```

## Author

**Vladimir De Andrade** · [GitHub](https://github.com/deandradevladimir-gif)

## License

Licensed under the [GNU General Public License v3.0 or later](LICENSE).

Atelier is meant for games you own. It manages and backs up your own copies; it does not provide or distribute any games.
