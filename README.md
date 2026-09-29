<div align="center">
  <img src="src-tauri/icons/128x128@2x.png" alt="Atelier Logo" width="150"/>
  <h1>Atelier</h1>
  <p><strong>Preserving Art, Narratives, Visions, and Stories.</strong></p>
  <p><i>The ultimate decentralized, DRM-free local game preservation and P2P remote-play vault for Linux.</i></p>
</div>

---

## Overview

**Atelier** (codenamed *Atelier*) is an ambitious project designed for gamers and archivists who want to take full control of their game libraries. It transcends traditional game launchers by offering a decentralized, cloud-backed, and P2P-powered ecosystem.

Tired of DRM restrictions and losing access to your games? Atelier allows you to package your games (including their Wine/Proton prefixes) into ultra-compressed `.sqfs` modules, upload them to your personal Google Drive, and share them directly with your friends via a secure, zero-config P2P network.

## Key Features

* **DRM-Free Game Preservation:** Package any local Linux or Windows game (via Wine) into a portable, single-file SquashFS module (`.sqfs`).
* **Decentralized Cloud Sync (Bring Your Own Drive):** Uses your personal Google Drive as a backend to store and synchronize your game catalog. No central servers, no monthly fees.
* **P2P Multiplayer & Remote Play:** Built-in integration with EasyTier. Create your own Virtual Private Network from scratch, generate random credentials, and invite friends to share your screen and controls with ultra-low latency.
* **Seamless Emulation:** Native integration for consoles (PS1, PS2, PS3, PS4, Switch, Wii, Wii U, 3DS, etc.). Atelier automatically fetches the required emulators (AppImages) and configures them for you.
* **Premium Aesthetic (Dynamic Theming):** A stunning, fully customizable React/Tailwind frontend. Change accent colors, backgrounds, and button styles on the fly with the built-in Theme Editor.
* **Multilingual:** Fully translated into English, Spanish (Español), and Portuguese (Português).
* **Zero Telemetry & Secure:** Credentials are never stored in plain text (uses the native Linux `keyring`). No analytics, no tracking.

## Technology Stack

* **Frontend:** React 19, TypeScript, Tailwind CSS, Framer Motion, Vite.
* **Backend:** Rust (Tauri), Tokio.
* **Storage & Sync:** `rclone`, Google Drive API.
* **Packaging:** `mksquashfs`, `squashfuse`, `fuse-overlayfs`.
* **Networking:** `easytier-core` (P2P Mesh VPN).
* **Metadata:** SteamGridDB API, Steam Web API.

## Getting Started

### Prerequisites
Atelier is built natively for Linux. You will need the following system dependencies (usually handled automatically by the `.deb` or `makepkg` installer):
```bash
sudo apt install lutris squashfs-tools squashfuse rclone flatpak libsecret-tools fuse-overlayfs
```

### Installation

**Arch Linux (AUR)**
```bash
makepkg -sif
```

**Debian / Ubuntu**
Download the latest `.deb` from the distribution source and run:
```bash
sudo dpkg -i Atelier_*.deb
sudo apt --fix-broken install
```

### Initial Setup
1. Launch Atelier.
2. Follow the on-screen **Setup Wizard**.
3. You will be prompted to provide your own **Google Drive API Credentials** (Client ID and Secret). *This ensures you own your traffic and data.*
4. (Optional) Provide a **SteamGridDB API Key** to automatically fetch beautiful covers and backgrounds for your games.

## License

All rights reserved. This software is provided as closed-source proprietary software. 

*Disclaimer: Atelier does not condone piracy. This tool is designed strictly for local preservation and sharing of legally obtained, DRM-free software and personal backups.*

---
<div align="center">
  <i>Built for the Linux Gaming Community.</i>
</div>
