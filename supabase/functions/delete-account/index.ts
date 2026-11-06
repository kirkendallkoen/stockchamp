import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Permanently deletes the signed-in user's account and all their simulator data.
Deno.serve(async (req) => {
  try {
    return await handle(req);
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: "Unexpected error" }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});

async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const json = (b: unknown, s = 200) =>
    new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data, error } = await userClient.auth.getClaims(auth.replace("Bearer ", "")).catch((e) => ({ data: null, error: e }));
  const userId = data?.claims?.sub;
  if (error || !userId) return json({ error: "Unauthorized" }, 401);

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  for (const table of ["options", "holdings", "transactions", "watchlist", "achievements", "profiles"]) {
    const { error: e } = await admin.from(table).delete().eq("user_id", userId);
    if (e) return json({ error: `Failed to delete ${table}` }, 500);
  }
  const { data: files } = await admin.storage.from("avatars").list(userId);
  if (files?.length) await admin.storage.from("avatars").remove(files.map((f) => `${userId}/${f.name}`));

  const { error: delErr } = await admin.auth.admin.deleteUser(userId);
  // Already-deleted accounts (stale sign-ins) count as success so the app can sign out cleanly.
  if (delErr && delErr.status !== 404 && !/not.?found/i.test(delErr.message)) return json({ error: "Failed to delete account" }, 500);
  return json({ success: true });
}
