// Dual-Mode State Persistence Store
// Uses local PowerShell/.NET HTTP API (/api/state -> data/db.json) when running via Start-RaidAdvisor.bat,
// and gracefully falls back to browser localStorage if opened offline.

const LS_KEY = "raid_f2p_decision_engine_db_v1";

export class DataStore {
  constructor() {
    this.mode = "initializing"; // "local_server" | "browser_local"
    this.db = null;
  }

  async load() {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.ok) {
        this.db = await res.json();
        this.mode = "local_server";
        try { localStorage.setItem(LS_KEY, JSON.stringify(this.db)); } catch {}
        return this.db;
      }
    } catch {
      // Server unavailable — fall back to localStorage or seed_db.json
    }

    this.mode = "browser_local";
    const cached = localStorage.getItem(LS_KEY);
    if (cached) {
      this.db = JSON.parse(cached);
      return this.db;
    }

    const seedRes = await fetch("../data/seed_db.json", { cache: "no-store" }).catch(() => null);
    if (seedRes && seedRes.ok) {
      this.db = await seedRes.json();
    } else {
      throw new Error("Could not load state from local server or localStorage.");
    }
    localStorage.setItem(LS_KEY, JSON.stringify(this.db));
    return this.db;
  }

  async save(db) {
    this.db = db;
    this.db.meta = this.db.meta || {};
    this.db.meta.last_updated_utc = new Date().toISOString();
    try { localStorage.setItem(LS_KEY, JSON.stringify(this.db)); } catch {}

    if (this.mode === "local_server") {
      const res = await fetch("/api/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(this.db, null, 2)
      });
      if (!res.ok) throw new Error("Failed to persist db.json on local server");
    }
    return this.db;
  }

  async resetToSeed() {
    if (this.mode === "local_server") {
      const res = await fetch("/api/reset-seed", { method: "POST" });
      if (res.ok) {
        this.db = await res.json();
        try { localStorage.setItem(LS_KEY, JSON.stringify(this.db)); } catch {}
        return this.db;
      }
    }
    localStorage.removeItem(LS_KEY);
    return this.load();
  }

  async getEventsYaml() {
    if (this.mode === "local_server") {
      const res = await fetch("/api/events-yaml", { cache: "no-store" });
      if (res.ok) return res.text();
    }
    return null;
  }

  async saveEventsYaml(yamlText) {
    if (this.mode === "local_server") {
      await fetch("/api/events-yaml", {
        method: "POST",
        headers: { "Content-Type": "text/yaml" },
        body: yamlText
      });
    }
  }

  async detectLocalSyncSources() {
    if (this.mode !== "local_server") {
      return { ok: false, offline: true, sources: [] };
    }
    const res = await fetch("/api/sync/detect", { cache: "no-store" });
    return res.json();
  }

  async listLocalFolder(folder) {
    if (this.mode !== "local_server") return { ok: false, error: "Local server required" };
    const res = await fetch("/api/sync/list-folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder })
    });
    return res.json();
  }

  async readLocalFile(path) {
    if (this.mode !== "local_server") return { ok: false, error: "Local server required" };
    const res = await fetch("/api/sync/read-file", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path })
    });
    return res.json();
  }

  async pollAutoSync(sinceIso = "") {
    if (this.mode !== "local_server") return { ok: false, changed: false, offline: true };
    const q = sinceIso ? `?since=${encodeURIComponent(sinceIso)}` : "";
    const res = await fetch(`/api/sync/auto-poll${q}`, { cache: "no-store" });
    if (!res.ok) return { ok: false, changed: false };
    return res.json();
  }

  async getMcpStatus() {
    if (this.mode !== "local_server") return { ok: false, direct_raid_configured: false };
    const res = await fetch("/api/sync/mcp-status", { cache: "no-store" });
    if (!res.ok) return { ok: false, direct_raid_configured: false };
    return res.json();
  }

  async syncLiveMcp(source = "direct") {
    if (this.mode !== "local_server") return { ok: false, error: "Local server required" };
    const res = await fetch("/api/sync/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source })
    });
    const data = await res.json();
    if (data.ok && data.db) {
      this.db = data.db;
      try { localStorage.setItem(LS_KEY, JSON.stringify(this.db)); } catch {}
    }
    return data;
  }

  async getAccounts() {
    if (this.mode !== "local_server") return { ok: false, accounts: [] };
    try {
      const res = await fetch("/api/accounts", { cache: "no-store" });
      if (res.ok) return res.json();
    } catch {}
    return { ok: false, accounts: [] };
  }

  async switchAccount(id) {
    if (this.mode !== "local_server") return { ok: false };
    const res = await fetch("/api/accounts/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id })
    });
    const data = await res.json();
    if (data.ok && data.db) {
      this.db = data.db;
      try { localStorage.setItem(LS_KEY, JSON.stringify(this.db)); } catch {}
    }
    return data;
  }

  async getDesktopState() {
    if (this.mode !== "local_server") return { desktop_app: false, main_topmost: false, hud_topmost: false, hud_open: false, start_with_windows: false };
    try {
      const res = await fetch("/api/desktop/state", { cache: "no-store" });
      if (res.ok) return res.json();
    } catch {}
    return { desktop_app: false, main_topmost: false, hud_topmost: false, hud_open: false, start_with_windows: false };
  }

  async setDesktopTopMost(target, enabled) {
    if (this.mode !== "local_server") return { ok: false };
    try {
      const res = await fetch("/api/desktop/topmost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, enabled })
      });
      if (res.ok) return res.json();
    } catch {}
    return { ok: false };
  }

  async openDesktopHud() {
    if (this.mode !== "local_server") return { ok: false };
    try {
      const res = await fetch("/api/desktop/hud", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (res.ok) return res.json();
    } catch {}
    return { ok: false };
  }

  async setDesktopAutostart(enabled) {
    if (this.mode !== "local_server") return { ok: false };
    try {
      const res = await fetch("/api/desktop/autostart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled })
      });
      if (res.ok) return res.json();
    } catch {}
    return { ok: false };
  }

  async checkDesktopUpdate() {
    if (this.mode !== "local_server") return { ok: false, update_available: false };
    try {
      const res = await fetch("/api/desktop/check-update", { cache: "no-store" });
      if (res.ok) return res.json();
    } catch {}
    return { ok: false, update_available: false };
  }

  async installDesktopUpdate(downloadUrl = "") {
    if (this.mode !== "local_server") return { ok: false, error: "Desktop app required" };
    try {
      const res = await fetch("/api/desktop/install-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ download_url: downloadUrl })
      });
      if (res.ok) return res.json();
      return { ok: false, error: `HTTP ${res.status}` };
    } catch (e) {
      return { ok: false, error: e?.message || "Update request failed" };
    }
  }

  async getHistory(range = "7d") {
    if (this.mode === "local_server") {
      try {
        const res = await fetch(`/api/history?range=${encodeURIComponent(range)}`, { cache: "no-store" });
        if (res.ok) return res.json();
      } catch {}
    }
    const fallbackRows = (this.db?.snapshot_history || []).map((h, idx) => ({
      id: idx + 1,
      recorded_utc: h.snapshot_utc,
      source: "Local Snapshot",
      gems: h.gems ?? 0,
      silver_m: h.silver_m ?? 0,
      shards_sacred: h.shards_sacred ?? 0,
      shards_void: h.shards_void ?? 0,
      shards_ancient: h.shards_ancient ?? 0,
      sr_points: h.sr_points ?? 0,
      energy_curr: null,
      energy_cap: this.db?.account_snapshot?.energy_cap || 130
    }));
    return { ok: true, storage: "local_fallback", range, count: fallbackRows.length, total_rows: fallbackRows.length, summary: {}, rows: fallbackRows };
  }

  async getGearCalibration() {
    if (this.mode !== "local_server") return { ok: false, supported: false };
    try {
      const res = await fetch("/api/gear/calibration", { cache: "no-store" });
      if (res.ok) return res.json();
    } catch {}
    return { ok: false, supported: false };
  }

  async captureGearCalibration(anchor, delaySeconds = 3) {
    if (this.mode !== "local_server") return { ok: false, message: "Windows Desktop app required." };
    const res = await fetch("/api/gear/calibrate/capture", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ anchor, delay_seconds: delaySeconds })
    });
    return res.json();
  }

  async resetGearCalibration() {
    if (this.mode !== "local_server") return { ok: false };
    const res = await fetch("/api/gear/calibrate/reset", { method: "POST" });
    return res.json();
  }

  async startGearAutoEquip(payload) {
    if (this.mode !== "local_server") return { ok: false, message: "Windows Desktop app required." };
    const res = await fetch("/api/gear/auto-equip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return res.json();
  }

  async getGearAutoEquipStatus() {
    if (this.mode !== "local_server") return { ok: false, supported: false };
    try {
      const res = await fetch("/api/gear/auto-equip/status", { cache: "no-store" });
      if (res.ok) return res.json();
    } catch {}
    return { ok: false, supported: false };
  }

  async abortGearAutoEquip() {
    if (this.mode !== "local_server") return { ok: false };
    const res = await fetch("/api/gear/auto-equip/abort", { method: "POST" });
    return res.json();
  }
}
