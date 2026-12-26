// The front door of the games, the meal planner and the murder mystery: they open for whoever has the invitation link.
// The check uses the fingerprint in config.js and no server, so it also works when the server is asleep.
// It keeps passers-by out, no more: this code is public. Photos and Claude are guarded by the server itself.
// `invited` resolves once this phone is in. Pages start their work after that.
(() => {
  const PRINT = window.FAMILY_PRINT || "";
  const get = (k) => { try { return JSON.parse(localStorage.getItem("fg." + k)) ?? ""; } catch { return ""; } };
  const set = (k, v) => { try { localStorage.setItem("fg." + k, JSON.stringify(v)); } catch {} };
  // People paste whole messages, and some apps change a link on the way. So this gives every code that may be in the text:
  // what follows "family=" (or the whole text), or a row of words with dashes, each with less and less of its tail.
  function read(text) {
    let t = String(text ?? "").slice(0, 3000);
    for (let i = 0; i < 2; i++) t = t.replace(/(%[0-9a-f]{2})+/gi, (m) => { try { return decodeURIComponent(m); } catch { return m; } });
    t = t.toLowerCase().replace(/[\u2010-\u2015\u2212]/g, "-");
    const parts = [...t.matchAll(/family=([^&]*)/g)].map((m) => m[1]);
    if (!parts.length) parts.push(...(t.match(/[a-z0-9]+(?:-[a-z0-9]+){3,}/g) ?? []), t);
    return [...new Set(parts.slice(0, 5).flatMap((x) => { const c = x.replace(/[^a-z0-9]/g, "").slice(0, 90); return Array.from({ length: Math.max(0, c.length - 15) }, (_, i) => c.slice(0, c.length - i)); }))];
  }
  const fits = async (code) => !!code && [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("family:" + code)))].map((b) => b.toString(16).padStart(2, "0")).join("") === PRINT;
  const fromLink = () => location.hash.startsWith("#family=") ? read(location.hash) : [];
  let open, box;
  window.invited = new Promise((ok) => { open = ok; });
  if (!PRINT) return open("");

  function enter(code) {
    set("invite", code);
    if (get("code") !== code) set("code", code); // the same code opens the album and Claude
    box?.remove(); box = null;
    open(window.INVITE = code);
  }
  async function attempt(...codes) {
    for (const c of codes) if (await fits(c).catch(() => false)) { enter(c); return true; }
    return false;
  }
  function door(wrong) {
    const known = ["fg.me", "meals.v1", "trifle1"].some((k) => { try { return localStorage.getItem(k); } catch { return false; } });
    if (!box) {
      box = document.createElement("div"); box.id = "invite";
      box.innerHTML = `<style>
        #invite{position:fixed;inset:0;z-index:999;overflow:auto;display:grid;place-items:center;padding:24px 20px;background:#1c5b3f;color:#fff;font:600 19px/1.45 Nunito,system-ui,sans-serif}
        #invite form{width:100%;max-width:400px;display:grid;gap:16px;text-align:left}
        #invite svg{width:84px;height:84px}
        #invite h1{margin:0;font:700 34px/1.1 "Baloo 2",Nunito,system-ui,sans-serif;color:#fff}
        #invite p{margin:0;color:#fff}
        #invite label{display:grid;gap:8px;font-weight:800;color:#fff}
        #invite textarea{box-sizing:border-box;width:100%;padding:12px 16px;resize:none;overflow-wrap:anywhere;border:2px solid #fff;border-radius:16px;background:#fff;color:#1f2430;font:600 18px Nunito,system-ui,sans-serif}
        #invite button{min-height:56px;padding:0 16px;text-align:center;border:0;border-radius:16px;background:#f5b82e;color:#2a1c00;font:800 20px Nunito,system-ui,sans-serif;cursor:pointer}
        #invite :focus-visible{outline:3px solid #ffd34d;outline-offset:3px}
        #invite .no{padding:12px 16px;border-radius:14px;background:#fff;color:#8c1525}
        #invite .no:empty{display:none}
      </style><form><svg viewBox="0 0 84 84" aria-hidden="true"><rect x="6" y="18" width="72" height="52" rx="8" fill="#fff"/><path d="M8 24l34 26 34-26" fill="none" stroke="#1c5b3f" stroke-width="4" stroke-linejoin="round"/><path d="M42 62l-10-9.500a6 6 0 0 1 10-7 6 6 0 0 1 10 7z" fill="#c2452d"/></svg>
        <h1>You need an invitation</h1><p>This is just for the family. Tap the invitation link you were sent, or paste it here. You only do this once.</p>
        ${known ? "<p>Everything you already have on this phone is still here.</p>" : ""}
        <label>Invitation link<textarea id="invitation" rows="3" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false"></textarea></label>
        <p class="no" role="alert"></p><button>Come in</button></form>`;
      box.querySelector("form").onsubmit = async (e) => { e.preventDefault(); const text = box.querySelector("textarea").value.trim(); if (!await attempt(...read(text))) door(!text ? "Paste the invitation link first." : /family=/i.test(text) ? "This invitation doesn't work. Copy the whole link again, or ask for the new one." : /https?:|github/i.test(text) ? "This is the address of the games, but the invitation is missing. The right link ends with #family= and a row of words. Copy it from the message you were sent, or ask someone who is already in to tap More, then Invite someone." : "That isn't the invitation link. Copy the whole link from the message and try again."); };
      document.body.append(box);
    }
    if (wrong) box.querySelector(".no").textContent = wrong;
  }
  async function start() {
    if (await attempt(...fromLink(), get("invite"), get("code"))) return;
    door(location.hash.startsWith("#family=") ? "This invitation doesn't work any more. Ask for the new one." : "");
  }
  addEventListener("hashchange", () => { if (box && fromLink().length) start(); });
  start();
})();
