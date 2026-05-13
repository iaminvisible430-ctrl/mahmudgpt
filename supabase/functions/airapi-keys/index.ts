// AirAPI key management: list / create / revoke user keys
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function generateKey() {
  const random = crypto.getRandomValues(new Uint8Array(24));
  const body = Array.from(random).map(b => b.toString(16).padStart(2, "0")).join("");
  return `airk_live_${body}`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing Authorization" }, 401);

    const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: uErr } = await userClient.auth.getUser();
    if (uErr || !userData.user) return json({ error: "Unauthorized" }, 401);
    const userId = userData.user.id;

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const url = new URL(req.url);

    if (req.method === "GET") {
      const { data, error } = await admin
        .from("api_keys")
        .select("id,name,key_prefix,scopes,is_active,request_count,last_used_at,created_at,revoked_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) return json({ error: error.message }, 500);
      return json({ keys: data });
    }

    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const name = (body.name || "Default key").toString().slice(0, 64);
      const fullKey = generateKey();
      const keyHash = await sha256(fullKey);
      const keyPrefix = fullKey.slice(0, 16) + "..." + fullKey.slice(-4);

      const { data, error } = await admin
        .from("api_keys")
        .insert({ user_id: userId, name, key_prefix: keyPrefix, key_hash: keyHash })
        .select()
        .single();
      if (error) return json({ error: error.message }, 500);
      return json({ key: fullKey, record: data });
    }

    if (req.method === "DELETE") {
      const id = url.searchParams.get("id");
      if (!id) return json({ error: "id required" }, 400);
      const { error } = await admin.from("api_keys").delete().eq("id", id).eq("user_id", userId);
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    return json({ error: "Method not allowed" }, 405);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }

  function json(b: unknown, status = 200) {
    return new Response(JSON.stringify(b), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
