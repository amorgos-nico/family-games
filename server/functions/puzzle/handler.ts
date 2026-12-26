// The only server part of the game: it keeps the AI key and asks Claude for a puzzle or a nudge.
import { explain, Oops, writeEntries } from "./ai.ts";
// deno-lint-ignore no-explicit-any
type Any = any;
const DAY = { puzzle: 20, explain: 80 };
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

export function makeHandler(sql: Any, ai: Any) {
  // Counted before the call to Claude, under a lock, so parallel requests cannot slip past the limit.
  const count = (kind: "puzzle" | "explain") => sql.begin(async (q: Any) => {
    await q`select pg_advisory_xact_lock(7)`;
    const [{ n }] = await q`select count(*)::int as n from ai_calls where kind = ${kind} and at > now() - interval '1 day'`;
    if (n >= DAY[kind]) throw new Oops(kind === "puzzle" ? "That's enough new puzzles for today. Try a ready-made theme." : "No more help today. Try 'Show a letter'.");
    await q`insert into ai_calls (kind) values (${kind})`;
  });
  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return json({ error: "Not found" }, 404);
    try {
      const raw = await req.text();
      if (raw.length > 4000) throw new Oops("That is too long.");
      let b: Any;
      try { b = JSON.parse(raw); } catch { throw new Oops("Unknown request."); }
      const [{ n }] = await sql`select count(*)::int as n from wrong_codes where at > now() - interval '1 hour'`;
      if (n >= 60) return json({ error: "Too many wrong codes. Please wait an hour." }, 429);
      const code = String(b?.code ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const [ok] = await sql`select 1 from settings where key = 'family_code' and value = ${await hash("family:" + code)}`;
      if (!ok) { await sql`insert into wrong_codes default values`; return json({ error: "That family code isn't right.", code: true }, 403); }
      if (b.action === "check") return json({ ok: true });
      if (b.action === "fetch") {
        const [row] = /^[0-9a-f-]{36}$/.test(String(b.id)) ? await sql`select id, title, entries from puzzles where id = ${b.id}` : [];
        if (!row) throw new Oops("That puzzle is gone.");
        return json(row);
      }
      if (!ai) throw new Oops("The puzzle writer isn't switched on yet. Try a ready-made theme.");
      if (b.action === "puzzle") {
        const topic = String(b.topic ?? "").replace(/[<>\n]/g, " ").trim().slice(0, 80);
        if (!topic) throw new Oops("Type a topic first.");
        await count("puzzle");
        const { title, entries } = await writeEntries(ai, topic);
        const [row] = await sql`insert into puzzles (title, entries) values (${title}, ${sql.json(entries)}) returning id, title, entries`;
        return json(row);
      }
      if (b.action === "explain") {
        const word = String(b.word ?? "").toUpperCase(), clean = (x: unknown) => String(x ?? "").replace(/[<>\n]/g, " ").slice(0, 140);
        if (!/^[A-Z]{3,11}$/.test(word)) throw new Oops("Unknown request.");
        await count("explain");
        return json({ text: await explain(ai, word, clean(b.clue), clean(b.hint)) });
      }
      throw new Oops("Unknown request.");
    } catch (e) {
      if (e instanceof Oops) return json({ error: e.message }, 400);
      console.error(e);
      return json({ error: "The puzzle writer isn't answering. Try a ready-made theme." }, 500);
    }
  };
}
