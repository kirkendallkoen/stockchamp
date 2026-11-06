import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Permanently deletes the signed-in user's account and all their simulator data.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const json = (b: unknown, s = 200) =>
    new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data, error } = await userClient.auth.getClaims(auth.replace("Bearer ", ""));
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
  if (delErr) return json({ error: "Failed to delete account" }, 500);
  return json({ success: true });
});
