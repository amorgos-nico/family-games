import postgres from "npm:postgres@3.4.7";
import Anthropic from "npm:@anthropic-ai/sdk@1.25.0";
import { makeHandler } from "./handler.ts";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2 });
// The key is a secret of the server project. It is never in this code and never sent to a phone.
const key = Deno.env.get("ANTHROPIC_API_KEY");
Deno.serve(makeHandler(sql, key ? new Anthropic({ apiKey: key, timeout: 100_000, maxRetries: 1 }) : null));
