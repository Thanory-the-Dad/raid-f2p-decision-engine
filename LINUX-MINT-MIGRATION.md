# Running the 24/7 Linux Mint Server & Windows Mirroring

This guide covers running the **Raid F2P Daily Decision Engine** 24/7 on your Linux Mint box (for second-monitor, phone, and tablet access) and mirroring live Raid `12.00.0+` data straight from your Windows gaming laptop.

> **New (Recommended) Windows → Linux Sync — Zero Third-Party Tools Needed!**
> You no longer need Gestal or RSLTools to feed your Linux Mint dashboard. Simply run either:
> - **All-in-one standalone app (Windows UI + Linux mirror):**
>   ```powershell
>   .\RaidF2PDecisionEngine.exe --linux-push http://<MINT_IP>:8765/api/sync/push --token <YOUR_TOKEN>
>   ```
> - **Headless CLI-only pusher (Linux UI only):**
>   ```powershell
>   .\Raid.F2P.LiveSync.exe --push http://<MINT_IP>:8765/api/sync/push --token <YOUR_TOKEN>
>   ```
> *(You can also put `linux_push_url` and `linux_push_token` into `%LOCALAPPDATA%\RaidF2PDecisionEngine\sync_config.json` once so double-clicking `RaidF2PDecisionEngine.exe` mirrors automatically every time!)*

---

## Part 1: Move Google Antigravity to Linux Mint

You have **two clean options** (both official):

### Option A — Remote SSH from Your Laptop *(Recommended — Best for a Headless/Server Box)*
Keep Antigravity open on your laptop (or any machine) and connect directly to Linux Mint over SSH. All files, terminals, and background agents execute on Linux Mint — and keep running even if your laptop sleeps:
1. Ensure OpenSSH server is running on Linux Mint:
   ```bash
   sudo apt update && sudo apt install -y openssh-server
   sudo systemctl enable --now ssh
   ```
2. In **Antigravity App** on Windows, click **Connect to SSH Host…** and enter `youruser@<linux-mint-ip>`.
3. Open your `~/raid-f2p-decision-engine` folder on the Linux Mint host.

### Option B — Install Antigravity Natively on Linux Mint (`.deb`)
If you work directly on the Linux Mint desktop:
1. Download the Linux `.deb` package (`x64` or `arm64`) from **https://antigravity.google**.
2. Install it via terminal:
   ```bash
   sudo apt install ./Antigravity.deb
   ```
3. Launch **Antigravity** from your Mint menu (or run `antigravity-app`) and sign in with the same Google account.

---

## Part 2: Move & Start the Raid F2P Decision Engine on Linux Mint

### 1. Copy the Project Folder to Linux Mint
From PowerShell on your Windows laptop (replace `user` and `192.168.1.50` with your Mint username/IP):

```powershell
scp -r "C:\Users\Justin\.gemini\antigravity\scratch\raid-f2p-decision-engine" user@192.168.1.50:~/
```

*(Or copy via USB / Git. Keeping `data/db.json` preserves your live synced `ThanoryTheDad` profile and Secret Rooms progress! Remove `data/mcp_secrets.local.json` on Linux if copied, since that file belongs only on the Windows laptop.)*

### 2. Install & Start the 24/7 Server on Linux Mint (Zero `pip` Installs!)
On your Linux Mint box:

```bash
cd ~/raid-f2p-decision-engine
bash linux-server/install-mint.sh
```

This creates and starts the `raid-f2p-engine` systemd service on port **`8765`** (`0.0.0.0:8765`) and prints:
- Your **Dashboard URL** (`http://<MINT_IP>:8765/`)
- Your **Sidekick HUD URL** (`http://<MINT_IP>:8765/?hud=1`)
- Your **Push Sync Token** (stored in `data/linux_sync_token.local.txt`)

*(If Linux Mint's UFW firewall is enabled, allow port 8765 on LAN/Tailscale: `sudo ufw allow 8765/tcp`.)*

---

## Part 3: Connect Your Windows Gaming Laptop & Phone

1. On your Windows laptop, open `data/mcp_secrets.local.json` and add the two Linux fields:
   ```json
   {
     "rsltools_url": "http://127.0.0.1:4621/mcp",
     "rsltools_token": "<your-rsltools-token>",
     "gestal_exe": "C:\\Users\\Justin\\AppData\\Local\\Programs\\Gestal\\current\\resources\\engine\\Gestal.Engine.Host.exe",
     "linux_server_url": "http://<MINT_IP>:8765",
     "linux_sync_token": "<token-printed-by-install-mint.sh>"
   }
   ```
2. Run **`Start-Linux-PushAgent.bat`** on your Windows laptop (zero-GUI background pusher: sends live RSLTools data every 60s + Gestal Headless shards/mercy/roster every 15 min straight to Linux Mint!).
3. Run **`Start-Overlay-Linux.bat`** on your Windows laptop for the **Always-On-Top `Alt+R` Overlay** pointed directly at your Linux Mint server!
4. On your **phone or tablet** (same Wi-Fi or over **Tailscale**), open `http://<MINT_IP>:8765/?hud=1` — your live synced account, energy regen, quests, and Secret Rooms are always ready!
