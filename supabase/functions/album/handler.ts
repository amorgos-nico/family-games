// The shared family album. Every request needs the family code; there are no public addresses for photos.
// deno-lint-ignore no-explicit-any
type Any = any;
const MAX_PHOTOS = 300, MAX_BASE64 = 400_000, BATCH = 10, MAX_FACE = 60_000;
const ROLES = ["family", "crown", "mischief", "dinner", "chaos", "race", "balloons"];
class Oops extends Error {}
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const isId = (x: unknown) => typeof x === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x);

export function makeAlbum(sql: Any) {
  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return json({ error: "Not found" }, 404);
    try {
      const raw = await req.text();
      if (raw.length > MAX_BASE64 + 1000) throw new Oops("That photo is too big.");
      let b: Any;
      try { b = JSON.parse(raw); } catch { throw new Oops("Unknown request."); }
      // The code must be long and random (see README): it is the only lock, and wrong tries do not block the family.
      const code = String(b?.code ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const [ok] = code.length < 16 ? [] : await sql`select 1 from settings where key = 'family_code' and value = ${await hash("family:" + code)}`;
      if (!ok) return json({ error: "That family link doesn't work any more. Ask for the new one.", code: true }, 403);
      switch (b.action) {
        case "list": return json({ ids: (await sql`select id from album_photos order by at, id`).map((r: Any) => r.id) });
        case "photos": {
          const ids = Array.isArray(b.ids) ? b.ids.filter(isId).slice(0, BATCH) : [];
          const rows = ids.length ? await sql`select id, translate(encode(data, 'base64'), E'\n', '') as data from album_photos where id in ${sql(ids)}` : [];
          return json({ photos: rows.map((r: Any) => ({ id: r.id, data: r.data })) });
        }
        case "add": {
          // "/9j/" is how every JPEG starts in base64.
          if (!isId(b.id) || typeof b.data !== "string" || b.data.length > MAX_BASE64 || b.data.length % 4 || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(b.data)) throw new Oops("I can't use that photo.");
          await sql.begin(async (q: Any) => {
            await q`select pg_advisory_xact_lock(8)`; // so that two phones cannot slip past the limit together
            const [{ n }] = await q`select count(*)::int as n from album_photos where id <> ${b.id}`;
            if (n >= MAX_PHOTOS) throw new Oops("The family album is full. Remove a few photos first.");
            await q`insert into album_photos (id, data) values (${b.id}, decode(${b.data}, 'base64')) on conflict (id) do nothing`;
          });
          return json({ ok: true });
        }
        // The drivers of the car park game: a name and a small face each. `v` marks which face it is.
        case "cast": return json({ cast: (await sql`select role, name, translate(encode(face, 'base64'), E'\n', '') as face, md5(face) as v from park_cast order by role`).map((r: Any) => ({ role: r.role, name: r.name, face: r.face, v: r.v })) });
        case "cast-save": {
          // Only what is sent changes, so one phone can set a name while another sets the face.
          const { role, name, face } = b;
          if (!ROLES.includes(role) || (name === undefined && face === undefined) || (name !== undefined && (typeof name !== "string" || name.length > 40)) || !(b.was == null || typeof b.was === "string")) throw new Oops("Unknown request.");
          if (face != null && (typeof face !== "string" || face.length > MAX_FACE || face.length % 4 || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(face))) throw new Oops("I can't use that photo.");
          await sql`insert into park_cast (role) values (${role}) on conflict (role) do nothing`;
          // An app that was opened before `was` existed cannot take a face away.
          if (face === undefined || (face === null && b.was === undefined)) { await sql`update park_cast set name = coalesce(${name ?? null}::text, name), at = now() where role = ${role}`; return json({ ok: true }); }
          // With `was` (the face the phone knew, null for none) someone else's newer photo is not replaced. Sending the same face twice is fine.
          const [row] = await sql`update park_cast set face = decode(${face}::text, 'base64'), name = coalesce(${name ?? null}::text, name), at = now() where role = ${role}
            and (${b.was === undefined}::boolean or md5(face) is not distinct from ${b.was ?? null}::text or face is not distinct from decode(${face}::text, 'base64')) returning md5(face) as v`;
          if (!row) return json({ error: "There is a newer photo already.", taken: true }, 409);
          return json({ ok: true, v: row.v });
        }
        case "remove":
          if (!isId(b.id)) throw new Oops("Unknown request.");
          await sql`delete from album_photos where id = ${b.id}`;
          return json({ ok: true });
      }
      throw new Oops("Unknown request.");
    } catch (e) {
      if (e instanceof Oops) return json({ error: e.message }, 400);
      console.error(e);
      return json({ error: "The family album isn't answering. Your photos are safe on this phone." }, 500);
    }
  };
}
