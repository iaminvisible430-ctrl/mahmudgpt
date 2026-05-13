// AirAPI public endpoint — authenticated by user-issued airk_live_* keys.
// Real signal: validates the key, increments usage, and proxies to Lovable AI.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-airapi-key, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function json(b: unknown, status = 200) {
  return new Response(JSON.stringify(b), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!LOVABLE_API_KEY) return json({ error: "Server misconfigured" }, 500);

  // Accept key via Authorization: Bearer airk_live_... or x-airapi-key header
  const authHeader = req.headers.get("authorization") || "";
  const headerKey = req.headers.get("x-airapi-key") || "";
  const rawKey = headerKey || authHeader.replace(/^Bearer\s+/i, "");
  if (!rawKey || !rawKey.startsWith("airk_")) {
    return json({ error: "Missing AirAPI key. Send Authorization: Bearer airk_live_..." }, 401);
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  const keyHash = await sha256(rawKey);
  const { data: keyRow, error: keyErr } = await admin
    .from("api_keys")
    .select("id,user_id,scopes,is_active,revoked_at")
    .eq("key_hash", keyHash)
    .maybeSingle();

  if (keyErr || !keyRow) return json({ error: "Invalid API key" }, 401);
  if (!keyRow.is_active || keyRow.revoked_at) return json({ error: "Key revoked" }, 401);

  let payload: any = {};
  try { payload = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

  const action = (payload.action || "chat").toString();
  const url = new URL(req.url);
  const path = url.pathname.split("/").pop() || "";
  const endpoint = path === "image" || action === "image" ? "image" : "chat";

  if (!keyRow.scopes?.includes(endpoint)) {
    return json({ error: `Key lacks scope: ${endpoint}` }, 403);
  }

  let upstreamStatus = 200;
  let responseBody: any;

  try {
    if (endpoint === "image") {
      const prompt = (payload.prompt || "").toString();
      if (!prompt) return json({ error: "prompt required" }, 400);
      const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: payload.model || "google/gemini-3-pro-image-preview",
          messages: [{ role: "user", content: prompt }],
          modalities: ["image", "text"],
        }),
      });
      upstreamStatus = r.status;
      const data = await r.json();
      const imageUrl = data?.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      responseBody = { imageUrl, raw: imageUrl ? undefined : data };
    } else {
      // chat
      const messages = Array.isArray(payload.messages) ? payload.messages : [];
      if (!messages.length) return json({ error: "messages[] required" }, 400);
      const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: payload.model || "google/gemini-3-flash-preview",
          messages,
          stream: false,
        }),
      });
      upstreamStatus = r.status;
      responseBody = await r.json();
    }
  } catch (e) {
    upstreamStatus = 500;
    responseBody = { error: (e as Error).message };
  }

  // Real signal: bump usage + log
  await admin.rpc; // noop placeholder
  await admin
    .from("api_keys")
    .update({
      request_count: (await admin.from("api_keys").select("request_count").eq("id", keyRow.id).single()).data?.request_count + 1 || 1,
      last_used_at: new Date().toISOString(),
    })
    .eq("id", keyRow.id);
  await admin.from("api_key_usage").insert({
    key_id: keyRow.id,
    endpoint,
    status: upstreamStatus,
  });

  return json(responseBody, upstreamStatus);
});
