// The server part of the live games. It uses the same family code and the same tables as the puzzle writer.
// Photos and drawings are passed to Claude and not stored here.
import { guess, hunt, Oops, story, storyParts } from "./ai.ts";
// deno-lint-ignore no-explicit-any
type Any = any;
const DAY: Record<string, number> = { hunt: 60, guess: 200, story: 60 };
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const words = (x: unknown, n: number) => String(x ?? "").replace(/[<>\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const picture = (x: unknown) => { const s = String(x ?? ""); if (!/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(s)) throw new Oops("I can't open that picture."); return s; };

export function makeHandler(sql: Any, ai: Any) {
  const count = (kind: string) => sql.begin(async (q: Any) => {
    await q`select pg_advisory_xact_lock(7)`;
    const [{ n }] = await q`select count(*)::int as n from ai_calls where kind = ${kind} and at > now() - interval '1 day'`;
    if (n >= DAY[kind]) throw new Oops("Claude has played enough for today. More tomorrow!");
    await q`insert into ai_calls (kind) values (${kind})`;
  });
  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return json({ error: "Not found" }, 404);
    try {
      if (Number(req.headers.get("content-length") ?? 0) > 700_000) throw new Oops("That picture is too big.");
      const raw = await req.text();
      if (raw.length > 700_000) throw new Oops("That picture is too big.");
      let b: Any;
      try { b = JSON.parse(raw); } catch { throw new Oops("Unknown request."); }
      const [{ n }] = await sql`select count(*)::int as n from wrong_codes where at > now() - interval '1 hour'`;
      if (n >= 60) return json({ error: "Too many wrong codes. Please wait an hour." }, 429);
      const code = String(b?.code ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const [ok] = await sql`select 1 from settings where key = 'family_code' and value = ${await hash("family:" + code)}`;
      if (!ok) { await sql`insert into wrong_codes default values`; return json({ error: "That family code isn't right.", code: true }, 403); }
      if (!ai) throw new Oops("Claude isn't switched on yet.");
      if (b.action === "hunt") {
        const task = words(b.task, 120), photo = picture(b.photo); if (!task) throw new Oops("Unknown request.");
        await count("hunt"); return json(await hunt(ai, task, photo));
      }
      if (b.action === "guess") {
        const drawing = picture(b.photo), before = (Array.isArray(b.before) ? b.before : []).slice(-8).map((x: unknown) => words(x, 40)).filter(Boolean);
        await count("guess"); return json(await guess(ai, drawing, before));
      }
      if (b.action === "story") {
        if (!storyParts.includes(b.part) || ![0, 1, 2, 3].includes(b.kind)) throw new Oops("Unknown request.");
        const text = words(b.text, 9000); if (b.part !== "start" && !text) throw new Oops("Unknown request.");
        await count("story"); return json(await story(ai, b.kind, b.part, words(b.title, 60), text));
      }
      throw new Oops("Unknown request.");
    } catch (e) {
      if (e instanceof Oops) return json({ error: e.message }, 400);
      console.error(e);
      return json({ error: "Claude isn't answering right now. Please try again." }, 500);
    }
  };
}
