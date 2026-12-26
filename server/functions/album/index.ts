import postgres from "npm:postgres@3.4.7";
import { makeAlbum } from "./handler.ts";

Deno.serve(makeAlbum(postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2 })));
