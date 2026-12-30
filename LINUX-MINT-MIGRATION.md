# Optional Local Network Mirror (Linux Mint)

The Raid F2P Daily Decision Engine runs **100% standalone on Windows** with no second machine required.

If you ever want an optional 24/7 read/view mirror on a local Linux Mint machine on your home Wi-Fi:

1. Clone this repository on Linux Mint and start the lightweight Python + SQLite server:
   ```bash
   cd ~/raid-f2p-decision-engine
   python3 linux-server/server.py
   ```
   *(Or install it as a background user service with `bash linux-server/install-mint.sh`.)*
2. In the Windows Desktop App, open **Sync → Advanced: Mobile / Linux Network Mirror (Optional)**, enter your Linux Mint LAN URL (e.g. `http://192.168.0.12:8765`) and token (`data/linux_sync_token.local.txt`), and click **Save & Mirror Now**.
