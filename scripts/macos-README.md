# KM-Cord for Discord Phoenix, Apple silicon test build

1. Quit Discord Phoenix.
2. In Terminal, from this folder:

   ```sh
   cd ~/Downloads/kmcord-macos-arm64
   xattr -dr com.apple.quarantine .
   ./kmcord-inject
   ```

The first run copies `/Applications/Discord Phoenix.app` to `~/Applications/KM-Cord Phoenix.app`, signs the copy ad hoc and starts it with KM-Cord loaded. Later runs reuse the copy and copy again after Discord Phoenix updates. Keep this folder where it is, the copy loads `libkmcord.dylib` from here.

Discord Phoenix somewhere else:

```sh
./kmcord-inject "/path/to/Discord Phoenix.app"
```

Closing Terminal closes Discord. After the first run you can also open KM-Cord Phoenix from `~/Applications` instead.

macOS may ask again for keychain, camera or microphone access for the copy. Allow it.

## Send back

- `~/.local/share/kmcord/kmcord.log`
- the Terminal output
- if it crashed, the newest `Discord*.ips` from `~/Library/Logs/DiagnosticReports`
