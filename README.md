<div align="center">

<img src="assets/icon.png" width="96" alt="KM-Cord" />

# KM-Cord

**A KM Studio mod for Discord Phoenix.**

[![Discord](https://img.shields.io/badge/Discord-Join%20Server-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.gg/CVN2e4H54A)
[![GitHub](https://img.shields.io/badge/GitHub-KM%20Studio-181717?style=for-the-badge&logo=github)](https://github.com/Kamar-Musik-Studio)

</div>

---

## What is KM-Cord

KM-Cord is a mod for **Discord Phoenix**, the new native Discord desktop client.
It adds plugins and settings on top of the client, and the loader attaches at
runtime instead of replacing Discord's own files.

Based on [Equicord](https://github.com/Equicord/Equicord-2) (GPL-3.0).

## Status

In development. Updates are announced on our
[Discord server](https://discord.gg/CVN2e4H54A).

| Platform | State |
| --- | --- |
| Windows | Primary target |
| Linux / macOS | Not supported by KM Studio builds |

## Build

Requirements: Windows x64, Rust, Node 22.18+, pnpm and the Windows SDK.

```powershell
pnpm --dir plugins install --frozen-lockfile
pnpm --dir plugins run bundle
cargo build --release
```

Artifacts land in `target\release`:

- `kmcord.dll` - the loader
- `kmcord-inject.exe` - installer / launcher

## Install (development)

Close Discord Phoenix first, then:

```powershell
.\target\release\kmcord-inject.exe --install
```

Launch Discord normally afterwards. To remove it:

```powershell
.\target\release\kmcord-inject.exe --uninstall
```

## Links

- Discord: https://discord.gg/CVN2e4H54A
- GitHub: https://github.com/Kamar-Musik-Studio

## License

KM-Cord is a derivative of Equicord and stays under the GNU General Public
License v3.0 or later. See [LICENSE](LICENSE).
