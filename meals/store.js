// The only file that knows where data lives. Today: this phone. For a shared plan later,
// give load() and save() a server behind them; every record already has its own id or date.
const KEY = "meals.v1";
const Store = {
  ok: true,
  blank: () => ({ v: 1, role: "", me: "", people: 0, avoid: [], words: "", quick: 0, plan: {}, own: [], wishes: [], bought: {}, extras: [], pantry: {}, skip: [] }),
  load() { try { return { ...this.blank(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return this.blank(); } },
  save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); this.ok = true; } catch { this.ok = false; } },
  watch(fn) { addEventListener("storage", e => { if (e.key === KEY) fn(); }); }
};
