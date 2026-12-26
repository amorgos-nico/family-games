// The shared family album. A phone keeps its own copy of every photo, so the games also work without a connection.
// A photo in the browser's store has `share` (its id in the album) once it is shared, and `todo` until it is sent.
// Who, where and when stay on the phone where they were typed.
const ALBUM = window.ALBUM_URL || "";
const inAlbum = () => !!(ALBUM && store.get("code", ""));
const readFamily = (t) => { t = String(t ?? "").trim(); const c = (/#family=([^&\s]+)/.exec(t)?.[1] ?? t).toLowerCase().replace(/[^a-z0-9]/g, ""); return c.length >= 16 && c.length <= 80 ? c : ""; };

async function album(action, body = {}) {
  const code = store.get("code", "");
  let res;
  try { res = await fetch(ALBUM, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, code, ...body }) }); }
  catch { throw new Error("I can't reach the family album. Your photos are safe on this phone."); }
  const d = await res.json().catch(() => ({}));
  if (d.code === true && store.get("code", "") === code) store.set("code", "");
  if (!res.ok) throw Object.assign(new Error(d.error || "The family album isn't answering. Your photos are safe on this phone."), { taken: d.taken === true });
  return d;
}

let syncing = null, again = false, syncedAt = 0;
const gone = new Set(); // removed while a sync was running: do not fetch or send these again
function syncAlbum() {
  if (!inAlbum()) return Promise.resolve();
  if (syncing) { again = true; return syncing; }
  return syncing = (async () => { do { again = false; await syncOnce(); } while (again); })().finally(() => { syncing = null; });
}
async function syncOnce() {
  syncedAt = Date.now();
  let problem;
  const local = () => photoDb("readonly", (s) => s.getAll());
  const changed = () => { photoMap = null; dispatchEvent(new Event("album")); };
  for (const p of (await local()).filter((p) => p.share && p.todo)) {
    if (gone.has(p.share)) continue;
    try {
      await album("add", { id: p.share, data: p.data.split(",")[1] });
      if (gone.has(p.share)) await album("remove", { id: p.share });
      await photoDb("readwrite", (s) => { const r = s.get(p.id); r.onsuccess = () => r.result && s.put({ ...r.result, todo: false }); return r; });
    } catch (e) { problem = e; break; }
  }
  if (problem && !inAlbum()) throw problem;
  const { ids } = await album("list"), there = new Set(ids), here = await local(), have = new Set(here.map((p) => p.share));
  const old = here.filter((p) => p.share && !p.todo && !there.has(p.share));
  for (const p of old) await photoDb("readwrite", (s) => s.delete(p.id));
  if (old.length) changed();
  const need = ids.filter((id) => !have.has(id));
  for (let i = 0; i < need.length; i += 10) {
    const { photos } = await album("photos", { ids: need.slice(i, i + 10) });
    for (const p of photos) if (!gone.has(p.id)) await photoDb("readwrite", (s) => s.add({ data: "data:image/jpeg;base64," + p.data, share: p.id, todo: false }));
    changed();
  }
  if (problem) throw problem;
}
async function unshare(p) {
  gone.add(p.share);
  try { await album("remove", { id: p.share }); } catch (e) { gone.delete(p.share); throw e; }
}
async function joinAlbum(code, done) {
  const before = store.get("code", "");
  store.set("code", code);
  let say = "You're in the family album.";
  try { await syncAlbum(); } catch (e) { say = e.message; }
  if (!inAlbum() && before !== code) store.set("code", before); // a wrong link does not undo a good one
  done?.(); toast(say);
}
// An app on the home screen opens with the same link every time, so a link is only used once.
function joinByLink(code, done) {
  if (!code || (code === store.get("linked", "") && inAlbum())) return syncAlbum().catch(() => {});
  store.set("linked", code);
  return code === store.get("code", "") ? syncAlbum().catch(() => {}) : joinAlbum(code, done);
}
function askToJoin(done) {
  ask(`<h2>Family album</h2><p>Paste the family link you were sent. You only do this once.</p><input type="text" id="famlink" aria-label="Family link" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false"><button class="btn" value="yes">Join</button><button class="btn light" value="no">Cancel</button>`, (d) => {
    const c = readFamily($("#famlink", d).value);
    if (!c) return toast("That isn't a family link.");
    joinAlbum(c, done);
  });
}
// An app on the home screen can stay open for days, so look again when it comes back.
document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - syncedAt > 300_000) syncAlbum().catch(() => {}); });
