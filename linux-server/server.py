#!/usr/bin/env python3
"""
Raid F2P Daily Decision Engine — Zero-Dependency Linux Mint Server
Runs on standard Python 3 (stdlib + sqlite3, no pip install required).
Listens on 0.0.0.0:8765 so laptop, phone, and tablet can connect over LAN or Tailscale.
Persists live state and resource trend history in SQLite (data/raid_engine.db)
while keeping data/db.json atomically synced for seamless backups & portability.
"""

import json
import mimetypes
import os
import shutil
import sqlite3
import sys
import threading
import time
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = PROJECT_ROOT / "public"
DATA_DIR = PROJECT_ROOT / "data"
DB_PATH = DATA_DIR / "db.json"
BACKUP_PATH = DATA_DIR / "db.backup.json"
SEED_PATH = DATA_DIR / "seed_db.json"
YAML_PATH = DATA_DIR / "active_events.yaml"
TOKEN_FILE = DATA_DIR / "linux_sync_token.local.txt"
SQLITE_PATH = DATA_DIR / "raid_engine.db"

HOST = os.environ.get("RAID_HOST", "0.0.0.0")
PORT = int(os.environ.get("RAID_PORT", "8765"))

DB_LOCK = threading.RLock()
SYNC_COND = threading.Condition()
FORCE_SYNC_SEQ = 0
COMPLETED_SYNC_SEQ = 0
LAST_AGENT_POLL_MONO = 0.0


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def utc_now_iso() -> str:
    return utc_now().isoformat().replace("+00:00", "Z")


def parse_iso_utc(value: str):
    if not value:
        return None
    try:
        s = value.strip()
        if s.endswith("Z"):
            s = s[:-1] + "+00:00"
        dt = datetime.fromisoformat(s)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except Exception:
        return None


def compute_sr_points(acc: dict) -> int:
    return (
        int(acc.get("shards_sacred") or 0) * 500
        + int(acc.get("shards_primal") or 0) * 200
        + int(acc.get("shards_void") or 0) * 120
        + int(acc.get("shards_ancient") or 0) * 20
        + int(acc.get("shards_mystery") or 0) * 1
    )


def get_sqlite_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(SQLITE_PATH), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    return conn


def init_sqlite():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with DB_LOCK:
        with get_sqlite_conn() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS kv_state (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL,
                    updated_utc TEXT NOT NULL
                )
            """)
            conn.execute("""
                CREATE TABLE IF NOT EXISTS resource_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    recorded_utc TEXT NOT NULL,
                    source TEXT NOT NULL,
                    account_level INTEGER,
                    energy_curr INTEGER,
                    energy_cap INTEGER,
                    gems INTEGER,
                    silver_m REAL,
                    shards_mystery INTEGER,
                    shards_ancient INTEGER,
                    shards_void INTEGER,
                    shards_primal INTEGER,
                    shards_sacred INTEGER,
                    sr_points INTEGER,
                    dt_gold_keys_today INTEGER,
                    dt_silver_keys_today INTEGER
                )
            """)
            conn.execute("""
                CREATE INDEX IF NOT EXISTS idx_resource_history_utc
                ON resource_history(recorded_utc)
            """)

            row = conn.execute("SELECT value FROM kv_state WHERE key = 'current_db'").fetchone()
            if row is None:
                if not DB_PATH.exists() and SEED_PATH.exists():
                    shutil.copy2(SEED_PATH, DB_PATH)
                if DB_PATH.exists():
                    db = json.loads(DB_PATH.read_text(encoding="utf-8"))
                    now_iso = utc_now_iso()
                    conn.execute(
                        "INSERT OR REPLACE INTO kv_state (key, value, updated_utc) VALUES ('current_db', ?, ?)",
                        (json.dumps(db), now_iso),
                    )
                    # Migrate legacy snapshot_history rows if history table is empty
                    hist_count = conn.execute("SELECT COUNT(*) FROM resource_history").fetchone()[0]
                    if hist_count == 0:
                        for h in db.get("snapshot_history") or []:
                            rec_utc = h.get("snapshot_utc") or now_iso
                            conn.execute(
                                """
                                INSERT INTO resource_history (
                                    recorded_utc, source, account_level, energy_curr, energy_cap,
                                    gems, silver_m, shards_mystery, shards_ancient, shards_void,
                                    shards_primal, shards_sacred, sr_points,
                                    dt_gold_keys_today, dt_silver_keys_today
                                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                                """,
                                (
                                    rec_utc,
                                    "Migrated History",
                                    None,
                                    None,
                                    None,
                                    h.get("gems"),
                                    h.get("silver_m"),
                                    None,
                                    h.get("shards_ancient"),
                                    h.get("shards_void"),
                                    None,
                                    h.get("shards_sacred"),
                                    h.get("sr_points"),
                                    None,
                                    None,
                                ),
                            )
                        # Record current live snapshot as latest baseline point
                        record_history_if_needed(conn, db, (db.get("meta") or {}).get("last_sync_source") or "Initial SQLite Migration", force=True)


def record_history_if_needed(conn: sqlite3.Connection, db: dict, source: str, force: bool = False):
    meta = db.get("meta") or {}
    if meta.get("is_seed_data"):
        return
    acc = db.get("account_snapshot") or {}
    now_iso = utc_now_iso()
    now_dt = parse_iso_utc(now_iso)

    cur_level = int(acc.get("account_level") or 0)
    cur_energy = int(acc.get("energy_curr") or 0)
    cur_cap = int(acc.get("energy_cap") or 130)
    cur_gems = int(acc.get("gems") or 0)
    cur_silver = round(float(acc.get("silver_m") or 0.0), 2)
    cur_myst = int(acc.get("shards_mystery") or 0)
    cur_anc = int(acc.get("shards_ancient") or 0)
    cur_void = int(acc.get("shards_void") or 0)
    cur_pri = int(acc.get("shards_primal") or 0)
    cur_sac = int(acc.get("shards_sacred") or 0)
    cur_sr = compute_sr_points(acc)
    if cur_level == 0 and cur_energy == 0 and cur_gems == 0 and cur_silver <= 0.001 and cur_sr == 0:
        return
    cur_dtg = int(acc.get("dt_gold_keys_today") if acc.get("dt_gold_keys_today") is not None else 10)
    cur_dts = int(acc.get("dt_silver_keys_today") if acc.get("dt_silver_keys_today") is not None else 10)

    should_insert = force
    if not should_insert:
        last = conn.execute(
            "SELECT * FROM resource_history ORDER BY recorded_utc DESC, id DESC LIMIT 1"
        ).fetchone()
        if last is None:
            should_insert = True
        else:
            last_dt = parse_iso_utc(last["recorded_utc"])
            age_min = ((now_dt - last_dt).total_seconds() / 60.0) if (now_dt and last_dt) else 999.0
            changed_core = (
                last["gems"] != cur_gems
                or round(float(last["silver_m"] or 0.0), 2) != cur_silver
                or last["shards_sacred"] != cur_sac
                or last["shards_void"] != cur_void
                or last["shards_ancient"] != cur_anc
                or last["shards_primal"] != cur_pri
                or last["account_level"] != cur_level
                or last["dt_gold_keys_today"] != cur_dtg
                or (last["energy_curr"] is None or abs(int(last["energy_curr"]) - cur_energy) >= 12)
            )
            if age_min >= 15.0 or changed_core:
                should_insert = True

    if should_insert:
        conn.execute(
            """
            INSERT INTO resource_history (
                recorded_utc, source, account_level, energy_curr, energy_cap,
                gems, silver_m, shards_mystery, shards_ancient, shards_void,
                shards_primal, shards_sacred, sr_points,
                dt_gold_keys_today, dt_silver_keys_today
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                now_iso, source, cur_level, cur_energy, cur_cap,
                cur_gems, cur_silver, cur_myst, cur_anc, cur_void,
                cur_pri, cur_sac, cur_sr, cur_dtg, cur_dts,
            ),
        )


def load_db() -> dict:
    init_sqlite()
    with DB_LOCK:
        with get_sqlite_conn() as conn:
            row = conn.execute("SELECT value FROM kv_state WHERE key = 'current_db'").fetchone()
            if row is not None:
                return json.loads(row["value"])
    if DB_PATH.exists():
        return json.loads(DB_PATH.read_text(encoding="utf-8"))
    if SEED_PATH.exists():
        return json.loads(SEED_PATH.read_text(encoding="utf-8"))
    return {}


def save_db_atomic(obj: dict, history_source: str = None, record_history: bool = True):
    init_sqlite()
    with DB_LOCK:
        now_iso = utc_now_iso()
        serialized = json.dumps(obj, indent=2)
        with get_sqlite_conn() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO kv_state (key, value, updated_utc) VALUES ('current_db', ?, ?)",
                (serialized, now_iso),
            )
            if record_history:
                src = history_source or (obj.get("meta") or {}).get("last_sync_source") or "Dashboard Save"
                record_history_if_needed(conn, obj, src, force=False)

        # Keep data/db.json & rolling backup synced for portability
        if DB_PATH.exists():
            shutil.copy2(DB_PATH, BACKUP_PATH)
        tmp = DB_PATH.with_suffix(".json.tmp")
        tmp.write_text(serialized, encoding="utf-8")
        tmp.replace(DB_PATH)


def query_history(range_key: str = "7d") -> dict:
    init_sqlite()
    now_dt = utc_now()
    cutoff_iso = None
    if range_key == "24h":
        cutoff_iso = (now_dt - timedelta(hours=24)).isoformat().replace("+00:00", "Z")
    elif range_key == "7d":
        cutoff_iso = (now_dt - timedelta(days=7)).isoformat().replace("+00:00", "Z")
    elif range_key == "30d":
        cutoff_iso = (now_dt - timedelta(days=30)).isoformat().replace("+00:00", "Z")

    with DB_LOCK:
        with get_sqlite_conn() as conn:
            if cutoff_iso:
                rows = conn.execute(
                    "SELECT * FROM resource_history WHERE recorded_utc >= ? ORDER BY recorded_utc ASC, id ASC",
                    (cutoff_iso,),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM resource_history ORDER BY recorded_utc ASC, id ASC"
                ).fetchall()
            total_rows = conn.execute("SELECT COUNT(*) FROM resource_history").fetchone()[0]

    items = [
        dict(r) for r in rows
        if not (
            (r["gems"] or 0) == 0
            and float(r["silver_m"] or 0.0) <= 0.001
            and (r["sr_points"] or 0) == 0
            and (r["energy_curr"] or 0) == 0
        )
    ]
    if not items:
        cur_db = load_db()
        acc = (cur_db or {}).get("account_snapshot") or {}
        if not ((cur_db or {}).get("meta") or {}).get("is_seed_data"):
            cur_sr = compute_sr_points(acc)
            cur_gems = int(acc.get("gems") or 0)
            cur_silver = round(float(acc.get("silver_m") or 0.0), 2)
            cur_energy = int(acc.get("energy_curr") or 0)
            if cur_gems > 0 or cur_silver > 0.001 or cur_sr > 0 or cur_energy > 0:
                items = [{
                    "recorded_utc": (cur_db.get("meta") or {}).get("last_updated_utc") or utc_now_iso(),
                    "source": (cur_db.get("meta") or {}).get("last_sync_source") or "Live Snapshot",
                    "account_level": int(acc.get("account_level") or 0),
                    "energy_curr": cur_energy,
                    "energy_cap": int(acc.get("energy_cap") or 130),
                    "gems": cur_gems,
                    "silver_m": cur_silver,
                    "shards_mystery": int(acc.get("shards_mystery") or 0),
                    "shards_ancient": int(acc.get("shards_ancient") or 0),
                    "shards_void": int(acc.get("shards_void") or 0),
                    "shards_primal": int(acc.get("shards_primal") or 0),
                    "shards_sacred": int(acc.get("shards_sacred") or 0),
                    "sr_points": cur_sr,
                    "dt_gold_keys_today": int(acc.get("dt_gold_keys_today") if acc.get("dt_gold_keys_today") is not None else 10),
                    "dt_silver_keys_today": int(acc.get("dt_silver_keys_today") if acc.get("dt_silver_keys_today") is not None else 10),
                }]
    # Compute summary deltas across returned window (excluding migrated seed rows if live rows exist in 24h)
    summary = {}
    if len(items) >= 2:
        first, last = items[0], items[-1]
        summary = {
            "gems_delta": (last["gems"] or 0) - (first["gems"] or 0),
            "silver_delta_m": round(float(last["silver_m"] or 0) - float(first["silver_m"] or 0), 2),
            "sr_delta": (last["sr_points"] or 0) - (first["sr_points"] or 0),
            "sacred_delta": (last["shards_sacred"] or 0) - (first["shards_sacred"] or 0),
            "void_delta": (last["shards_void"] or 0) - (first["shards_void"] or 0),
            "ancient_delta": (last["shards_ancient"] or 0) - (first["shards_ancient"] or 0),
            "first_utc": first["recorded_utc"],
            "last_utc": last["recorded_utc"],
        }
    return {
        "ok": True,
        "storage": "sqlite",
        "range": range_key,
        "count": len(items),
        "total_rows": total_rows,
        "summary": summary,
        "rows": items,
    }


def get_sync_token() -> str:
    env_tok = os.environ.get("RAID_SYNC_TOKEN", "").strip()
    if env_tok:
        return env_tok
    if TOKEN_FILE.exists():
        return TOKEN_FILE.read_text(encoding="utf-8").strip()
    return ""


class RaidHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        if args and "/api/sync/poll-command" in str(args[0]):
            return
        sys.stdout.write(f"[{utc_now_iso()}] {self.address_string()} - {fmt % args}\n")
        sys.stdout.flush()

    def _send_json(self, code: int, payload: dict):
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _send_bytes(self, code: int, data: bytes, content_type: str):
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _read_body(self) -> str:
        length = int(self.headers.get("Content-Length", "0") or "0")
        return self.rfile.read(length).decode("utf-8") if length > 0 else ""

    def _check_push_auth(self) -> bool:
        expected = get_sync_token()
        if not expected:
            return True
        auth = self.headers.get("Authorization", "")
        return auth == f"Bearer {expected}"

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        if path == "/api/health":
            init_sqlite()
            with DB_LOCK:
                with get_sqlite_conn() as conn:
                    hist_count = conn.execute("SELECT COUNT(*) FROM resource_history").fetchone()[0]
            self._send_json(200, {
                "status": "ok",
                "host_os": "linux",
                "storage": "sqlite+json",
                "sqlite_path": str(SQLITE_PATH),
                "history_rows": hist_count,
                "server_utc": utc_now_iso(),
                "db_path": str(DB_PATH),
                "push_auth_enabled": bool(get_sync_token()),
            })
            return

        if path == "/api/state":
            db = load_db()
            self._send_json(200, db)
            return

        if path == "/api/ai-snapshot":
            db = load_db()
            acc = db.get("account_snapshot") or {}
            prof = acc.get("progression_profile") or {}
            hh_url = prof.get("hh_shared_url") or "https://raidoptimiser.hellhades.com/shared/oMQEVnlfAI"
            roster = db.get("roster_champions") or []
            six = [c for c in roster if int(c.get("rank") or 0) >= 6]
            five = [c for c in roster if int(c.get("rank") or 0) == 5]
            assets = db.get("live_borgoth_assets") or {}
            sr_pts = compute_sr_points(acc)
            total_5_food = int(acc.get("chickens_5") or 0) + int(acc.get("food_5_ready") or 0)
            lines = [
                "# Raid: Shadow Legends — Live F2P Account Snapshot",
                f"- Account: {(db.get('meta') or {}).get('profile_name', 'ThanoryTheDad')} | Level: {acc.get('account_level')} | Updated: {(db.get('meta') or {}).get('last_updated_utc', '')}",
                f"- HellHades Shared Profile: {hh_url}",
                f"- Energy: {acc.get('energy_curr')}/{acc.get('energy_cap')} | Gems: {acc.get('gems')} | Silver: {acc.get('silver_m')}M",
                f"- Shards: {acc.get('shards_sacred',0)} Sacred | {acc.get('shards_primal',0)} Primal | {acc.get('shards_void',0)} Void | {acc.get('shards_ancient',0)} Ancient | {acc.get('shards_mystery',0)} Mystery (SR Bank: {sr_pts} pts)",
                f"- Mercy: Anc Leg {acc.get('mercy_anc_leg',0)}/200 | Void Leg {acc.get('mercy_void_leg',0)}/200 | Sac Leg {acc.get('mercy_sac_leg',0)}/12 | Pri Leg {acc.get('mercy_pri_leg',0)}/75 | Pri Myth {acc.get('mercy_pri_myth',0)}/200",
                f"- Food & Vault: Maxed 2*={acc.get('food_2_max',0)}, 3*={acc.get('food_3_max',0)}, 4*={acc.get('food_4_max',0)}, 5*Food={acc.get('food_5_ready',0)} | Chickens 5*/4*/3*={acc.get('chickens_5',0)}/{acc.get('chickens_4',0)}/{acc.get('chickens_3',0)} (Instant 6*: {total_5_food // 5}) | Brews={acc.get('brews_total',0)}",
                f"- Keys: CB={acc.get('cb_keys_remaining')} | Hydra={acc.get('hydra_keys_remaining')}/3 | Chimera={acc.get('chimera_keys_remaining')}/2 | DT Gold={acc.get('dt_gold_keys_today')}/10 | DT Silver={acc.get('dt_silver_keys_today')}/10",
                f"- Doom Tower: Normal {acc.get('dt_norm_floor')}/120 | Hard F{acc.get('dt_hard_floor')}/120 | Golden Elixir={assets.get('has_golden_elixir')} | Lifedrain={', '.join(assets.get('lifedrain_relics') or []) or 'None'} | Bloodshield={assets.get('bloodshield_pieces',0)}",
                f"- Minotaur 15 Queue: {', '.join(c['name'] for c in six if not c.get('masteries_done')) or 'Clear'}",
                "",
                f"## 6-Star Champions ({len(six)})",
                *[f"- {c['name']} ({c.get('rarity')} {c.get('affinity')}, Mast: {'Done' if c.get('masteries_done') else 'Mino'}, Booked: {c.get('booked_pct',0)}%) — {c.get('notes','')}" for c in six],
                "",
                f"## 5-Star Lvl 50 Champions ({len(five)})",
                *[f"- {c['name']} ({c.get('rarity')} {c.get('affinity')}) — {c.get('notes','')}" for c in five],
            ]
            self._send_bytes(200, ("\n".join(lines) + "\n").encode("utf-8"), "text/plain; charset=utf-8")
            return

        if path == "/api/history":
            range_key = (qs.get("range") or ["7d"])[0]
            if range_key not in ("24h", "7d", "30d", "all"):
                range_key = "7d"
            self._send_json(200, query_history(range_key))
            return

        if path == "/api/events-yaml":
            text = YAML_PATH.read_text(encoding="utf-8") if YAML_PATH.exists() else "events: []\n"
            self._send_bytes(200, text.encode("utf-8"), "text/yaml; charset=utf-8")
            return

        if path == "/api/accounts":
            db = load_db()
            prof_name = (db.get("meta") or {}).get("profile_name") or "Linux Mint Server"
            self._send_json(200, {
                "ok": True,
                "active_id": "default",
                "accounts": [{"id": "default", "name": prof_name, "active": True}],
            })
            return

        if path == "/api/sync/mcp-status":
            db = load_db()
            last_src = (db.get("meta") or {}).get("last_sync_source", "")
            last_upd = (db.get("meta") or {}).get("last_updated_utc", "")
            self._send_json(200, {
                "ok": True,
                "mode": "linux_remote_host",
                "storage": "sqlite+json",
                "direct_raid_configured": "Direct" in last_src or "Mirror" in last_src or "Push" in last_src,
                "last_sync_source": last_src,
                "last_updated_utc": last_upd,
            })
            return

        if path == "/api/sync/auto-poll":
            since = (qs.get("since") or [""])[0].strip()
            db = load_db()
            last_upd = (db.get("meta") or {}).get("last_updated_utc", "")
            changed = bool(since and last_upd and last_upd > since)
            self._send_json(200, {
                "ok": True,
                "mode": "linux_remote_host",
                "changed": changed,
                "last_updated_utc": last_upd,
                "watched_count": 1,
                "db": db if changed else None,
            })
            return

        if path == "/api/sync/detect":
            self._send_json(200, {"ok": True, "sources": []})
            return

        if path == "/api/sync/poll-command":
            global LAST_AGENT_POLL_MONO
            if not self._check_push_auth():
                self._send_json(401, {"ok": False, "error": "Unauthorized"})
                return
            with SYNC_COND:
                LAST_AGENT_POLL_MONO = time.monotonic()
                self._send_json(200, {
                    "ok": True,
                    "force_sync_id": FORCE_SYNC_SEQ,
                    "completed_sync_id": COMPLETED_SYNC_SEQ,
                })
            return

        if path in ("/api/download/push-to-linux.ps1", "/api/download/mcp-sync.ps1"):
            fname = path.split("/")[-1]
            script_file = PROJECT_ROOT / "scripts" / fname
            if not script_file.is_file():
                self._send_bytes(404, b"Not Found", "text/plain; charset=utf-8")
                return
            self._send_bytes(200, script_file.read_bytes(), "text/plain; charset=utf-8")
            return

        # Static frontend files from public/
        rel = "index.html" if path == "/" else path.lstrip("/")
        if ".." in rel:
            self._send_bytes(403, b"Forbidden", "text/plain; charset=utf-8")
            return

        target = (PUBLIC_DIR / rel).resolve()
        if not str(target).startswith(str(PUBLIC_DIR.resolve())) or not target.is_file():
            self._send_bytes(404, b"Not Found", "text/plain; charset=utf-8")
            return

        mime, _ = mimetypes.guess_type(str(target))
        if target.suffix in (".js", ".mjs"):
            mime = "application/javascript; charset=utf-8"
        elif target.suffix == ".css":
            mime = "text/css; charset=utf-8"
        elif target.suffix == ".html":
            mime = "text/html; charset=utf-8"
        self._send_bytes(200, target.read_bytes(), mime or "application/octet-stream")

    def do_POST(self):
        global FORCE_SYNC_SEQ, COMPLETED_SYNC_SEQ
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            if path == "/api/state":
                body = self._read_body()
                obj = json.loads(body)
                save_db_atomic(obj, history_source="UI Update", record_history=True)
                self._send_json(200, {"ok": True, "saved_utc": utc_now_iso()})
                return

            if path == "/api/reset-seed":
                if SEED_PATH.exists():
                    seed_obj = json.loads(SEED_PATH.read_text(encoding="utf-8"))
                    save_db_atomic(seed_obj, history_source="Reset Seed", record_history=False)
                    self._send_json(200, seed_obj)
                    return
                self._send_json(404, {"ok": False, "error": "seed_db.json not found"})
                return

            if path == "/api/events-yaml":
                body = self._read_body()
                YAML_PATH.write_text(body, encoding="utf-8")
                self._send_json(200, {"ok": True, "saved_utc": utc_now_iso()})
                return

            if path == "/api/sync/push":
                if not self._check_push_auth():
                    self._send_json(401, {"ok": False, "error": "Unauthorized push token"})
                    return
                payload = json.loads(self._read_body())
                db = load_db()

                # Merge live pushed fields while preserving Linux-side manual state (Secret Rooms, task checks, notes)
                pushed_db = payload.get("db") or payload
                if "account_snapshot" in pushed_db:
                    incoming_acc = pushed_db["account_snapshot"]
                    live_keys = [
                        "account_level", "energy_curr", "energy_cap", "silver_m", "gems",
                        "shards_ancient", "shards_void", "shards_sacred", "shards_primal",
                        "shards_mystery", "mysteries_synced_live", "remnant_fragments", "prism_crystals", "prism_jewels", "fragments_ready_count", "adv_quest_cumulative",
                        "mercy_anc_epic", "mercy_anc_leg", "mercy_void_epic", "mercy_void_leg",
                        "mercy_sac_leg", "mercy_pri_leg", "mercy_pri_myth",
                        "dt_gold_keys_today", "dt_silver_keys_today", "fw_keys_total", "fw_open_crypts",
                        "cb_keys_remaining", "cb_keys_float", "hydra_keys_remaining", "chimera_keys_remaining",
                        "auto_battle_tickets", "arena_tokens", "tta_tokens", "live_arena_tokens", "tta_gold_bars", "arena_medals_gold",
                        "iron_twins_keys", "cursed_city_keys", "distorted_energy", "abyss_keys", "account_power",
                        "magisteel", "corehammer", "mythical_dust", "alliance_coin",
                        "food_2_max", "food_3_max", "food_4_max", "food_5_ready", "food_synced_live",
                        "potions", "potions_synced_live",
                        "soulstone_mortal", "soulstone_immortal", "soulstone_eternal",
                        "soul_coins_mortal", "soul_coins_immortal", "soul_coins_eternal",
                        "essence_immortal", "essence_eternal",
                        "oil_lesser", "oil_greater", "oil_superior",
                        "extract_lesser", "extract_greater", "extract_superior",
                        "brews_total", "brews_magic", "brews_force", "brews_spirit", "brews_void", "xp_barrels", "brews_synced_live",
                        "chickens_2", "chickens_3", "chickens_4", "chickens_5", "feasts",
                        "books_rare", "books_epic", "books_leg", "books_myth", "tomes_synced_live",
                        "inbox_refills", "inbox_total_items", "inbox_expiring_soon", "inbox_synced_live",
                        "gear_backlog_12_15", "gear_backlog_synced_live",
                        "live_cvc_active", "live_cvc_is_pr",
                        "dt_synced_live", "dt_rotation", "dt_norm_floor", "dt_hard_floor", "dt_live_secret_rooms",
                        "portal_bank_synced_live", "portal_bank_live", "arena_tier",
                        "stage20_synced_live", "stage20_dungeons", "live_stage_progress",
                        "snapshot_utc",
                    ]
                    for k in live_keys:
                        if k in incoming_acc and incoming_acc[k] is not None:
                            # Only overwrite shards_mystery / potions if the push explicitly synced them live
                            if k == "shards_mystery" and not incoming_acc.get("mysteries_synced_live"):
                                continue
                            if k == "potions" and not incoming_acc.get("potions_synced_live"):
                                continue
                            db["account_snapshot"][k] = incoming_acc[k]
                    if incoming_acc.get("potions_synced_live"):
                        db["account_snapshot"].setdefault("manual_bank_verified", {})["potions"] = True
                    if incoming_acc.get("mysteries_synced_live"):
                        db["account_snapshot"].setdefault("manual_bank_verified", {})["mysteries"] = True
                    if incoming_acc.get("brews_synced_live"):
                        db["account_snapshot"].setdefault("manual_bank_verified", {})["brews_chickens"] = True
                        db["account_snapshot"].setdefault("manual_bank_verified", {})["vault"] = True
                    if incoming_acc.get("tomes_synced_live"):
                        db["account_snapshot"].setdefault("manual_bank_verified", {})["tomes"] = True
                    if incoming_acc.get("inbox_synced_live"):
                        db["account_snapshot"].setdefault("manual_bank_verified", {})["inbox"] = True
                    if incoming_acc.get("portal_bank_synced_live") and isinstance(incoming_acc.get("portal_bank_live"), dict):
                        pb = db["account_snapshot"].setdefault("portal_bank", {})
                        for pbk in ("leg_affinity", "leg_void", "epic_affinity", "epic_void"):
                            if pbk in incoming_acc["portal_bank_live"]:
                                pb[pbk] = incoming_acc["portal_bank_live"][pbk]
                    if incoming_acc.get("dt_synced_live") and isinstance(incoming_acc.get("dt_live_secret_rooms"), dict):
                        dt_sr = db["account_snapshot"].setdefault("doom_tower_secret_rooms", {})
                        live_sr = incoming_acc["dt_live_secret_rooms"]
                        if isinstance(live_sr.get("normal_cleared"), list):
                            dt_sr["normal_cleared"] = live_sr["normal_cleared"]
                        if isinstance(live_sr.get("hard_cleared"), list):
                            dt_sr["hard_cleared"] = live_sr["hard_cleared"]

                source_label = payload.get("source_label") or "Direct Raid Live Mirror"
                low_src = source_label.lower()
                is_full_push = ("all" in low_src) or ("manual sync" in low_src) or ("direct" in low_src) or ("mirror" in low_src)

                for top_key in (
                    "calendar_events", "live_quests", "live_clan_progress", "live_borgoth_assets",
                    "live_cc_fusions", "build_candidates", "mcp_schema_probe",
                    "live_fragment_bank", "live_village", "live_soul_merchant",
                    "live_arenas", "live_relics", "live_missions", "live_global_events", "live_endgame",
                    "live_market", "live_bazaar_purchases", "live_sparring_pit", "sparring_pit_candidates"
                ):
                    if top_key in pushed_db and pushed_db[top_key]:
                        db[top_key] = pushed_db[top_key]

                # Attach Last Fully Equipped Gear Cache (9/9, 8/8, 7/7, 6/6) per champion
                gear_cache = db.setdefault("champion_full_gear_cache", {})
                def _attach_gear_cache(ch_obj):
                    cid = str(ch_obj.get("champ_id") or "").strip()
                    cname = str(ch_obj.get("name") or "").strip().lower()
                    ckey = f"id:{cid}" if cid else cname
                    if ch_obj.get("is_fully_equipped") and isinstance(ch_obj.get("current_stats"), dict):
                        gear_cache[ckey] = dict(ch_obj["current_stats"])
                        ch_obj["last_full_stats"] = dict(ch_obj["current_stats"])
                    elif ckey in gear_cache:
                        ch_obj["last_full_stats"] = dict(gear_cache[ckey])
                    elif cname in gear_cache:
                        ch_obj["last_full_stats"] = dict(gear_cache[cname])
                for bc in db.get("build_candidates") or []:
                    if isinstance(bc, dict):
                        _attach_gear_cache(bc)

                # Sync optional strategy overrides from Windows if sent and present
                for strat_key in ("build_priority_overrides", "account_roadmap", "book_roi_queue", "locked_teams", "speed_locks", "mission_holds"):
                    if strat_key in pushed_db and pushed_db[strat_key] and not db.get(strat_key):
                        db[strat_key] = pushed_db[strat_key]

                # Refresh roster_champions on full Direct Raid push (or if empty),
                # always preserving user manual overrides (masteries_done / has_bloodshield).
                if pushed_db.get("roster_champions") and (is_full_push or not db.get("roster_champions")):
                    overrides = db.get("roster_overrides") or {}
                    merged_roster = []
                    for ch in pushed_db["roster_champions"]:
                        c = dict(ch)
                        ov = overrides.get(str(c.get("name", "")).strip().lower()) or overrides.get(str(c.get("champ_id", "")))
                        if ov:
                            if "masteries_done" in ov:
                                c["masteries_done"] = bool(ov["masteries_done"])
                                tags = [t for t in (c.get("role_tags") or []) if t != "minotaur_queue"]
                                if not c["masteries_done"] and int(c.get("rank") or 0) >= 6:
                                    tags.insert(0, "minotaur_queue")
                                c["role_tags"] = tags
                            if "has_bloodshield" in ov:
                                c["has_bloodshield"] = bool(ov["has_bloodshield"])
                        _attach_gear_cache(c)
                        merged_roster.append(c)
                    db["roster_champions"] = merged_roster

                settings = db.setdefault("settings", {})
                # Sync live Raid CvC Personal Rewards detection
                incoming_acc_cvc = pushed_db.get("account_snapshot") or {}
                if isinstance(incoming_acc_cvc.get("live_cvc_is_pr"), bool) and incoming_acc_cvc.get("live_cvc_active"):
                    is_pr_live = bool(incoming_acc_cvc["live_cvc_is_pr"])
                    settings["live_cvc_is_pr"] = is_pr_live
                    settings["live_cvc_detected_utc"] = utc_now_iso()
                    now_dt = utc_now()
                    for ev in db.get("calendar_events") or []:
                        cat = str(ev.get("category") or "").strip().upper()
                        if cat not in ("CVC_PR", "CVC_NONPR"):
                            continue
                        st = parse_iso_utc(ev.get("start_utc") or "")
                        en = parse_iso_utc(ev.get("end_utc") or "")
                        if st and en and st <= now_dt <= en:
                            ev["category"] = "CVC_PR" if is_pr_live else "CVC_NONPR"
                            ev["name"] = "Clan vs. Clan (Personal Rewards)" if is_pr_live else "Clan vs. Clan (No Personal Rewards)"
                            ev["priority_tag"] = "HOLD_BOOKS_GLYPHS_FORGE" if is_pr_live else "NATURAL_PLAY_ONLY"

                # Auto-increment Login Day # by +1 on each new UTC day with live Raid sync activity
                cur_login_day = int(settings.get("account_day") or 0)
                if cur_login_day > 0:
                    today_utc = utc_now().strftime("%Y-%m-%d")
                    last_day_utc = str(settings.get("account_day_last_utc") or "")
                    if not last_day_utc:
                        settings["account_day_last_utc"] = today_utc
                    elif today_utc > last_day_utc:
                        settings["account_day"] = cur_login_day + 1
                        settings["account_day_last_utc"] = today_utc

                if pushed_db.get("meta", {}).get("profile_name"):
                    db.setdefault("meta", {})["profile_name"] = pushed_db["meta"]["profile_name"]
                db.setdefault("meta", {})["is_seed_data"] = False
                db["meta"]["last_updated_utc"] = utc_now_iso()
                db["meta"]["last_sync_source"] = source_label

                save_db_atomic(db, history_source=source_label, record_history=True)

                req_force_id = int(payload.get("force_sync_id") or 0)
                if req_force_id > 0 or is_full_push:
                    with SYNC_COND:
                        COMPLETED_SYNC_SEQ = max(COMPLETED_SYNC_SEQ, req_force_id, FORCE_SYNC_SEQ if is_full_push else 0)
                        SYNC_COND.notify_all()

                self._send_json(200, {
                    "ok": True,
                    "synced_utc": db["meta"]["last_updated_utc"],
                    "profile": db["meta"].get("profile_name"),
                    "force_sync_id": FORCE_SYNC_SEQ,
                })
                return

            if path == "/api/sync/mcp":
                with SYNC_COND:
                    FORCE_SYNC_SEQ += 1
                    target_seq = FORCE_SYNC_SEQ
                    agent_seen = (LAST_AGENT_POLL_MONO > 0.0) and ((time.monotonic() - LAST_AGENT_POLL_MONO) <= 15.0)
                    deadline = time.monotonic() + (22.0 if agent_seen else 2.5)
                    while COMPLETED_SYNC_SEQ < target_seq:
                        remaining = deadline - time.monotonic()
                        if remaining <= 0:
                            break
                        SYNC_COND.wait(timeout=min(0.5, remaining))
                    live_done = COMPLETED_SYNC_SEQ >= target_seq

                db = load_db()
                if live_done:
                    note = "Full live Direct Raid sync complete!"
                elif not agent_seen:
                    note = "Waiting for a fresh mirror push from the Windows Desktop App (Sync tab → Advanced Mirror)."
                else:
                    note = "Windows mirror sync is still running in the background — check again in a few seconds."
                self._send_json(200, {
                    "ok": True,
                    "live_triggered": live_done,
                    "summary": [note],
                    "errors": [],
                    "db": db,
                })
                return

            self._send_json(404, {"ok": False, "error": f"Unknown endpoint: {path}"})
        except Exception as exc:
            self._send_json(500, {"ok": False, "error": str(exc)})


def main():
    init_sqlite()
    server = ThreadingHTTPServer((HOST, PORT), RaidHandler)
    print("============================================================")
    print("  Raid F2P Daily Decision Engine — Linux Mint Server (SQLite)")
    print(f"  Listening: http://{HOST}:{PORT}/")
    print(f"  SQLite DB: {SQLITE_PATH}")
    print(f"  JSON Sync: {DB_PATH}")
    print(f"  Push Auth: {'ENABLED' if get_sync_token() else 'OPEN (LAN/Tailscale)'}")
    print("============================================================")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down...")
        server.server_close()


if __name__ == "__main__":
    main()
