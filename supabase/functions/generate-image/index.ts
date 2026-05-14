// Image generation with multi-provider fallback:
// 1) Lovable AI Gateway (Nano Banana Pro / 2 / classic)
// 2) Direct Google Gemini REST API (uses GEMINI_API_KEY) when credits run out
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { prompt } = await req.json();
    if (!prompt) return json({ error: "prompt required" }, 400);

    const enriched = `Generate a high-quality, detailed, professional image: ${prompt}. Stunning composition, lighting, and detail.`;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");

    // ---- 1) Lovable AI Gateway: try Nano Banana family ----
    if (LOVABLE_API_KEY) {
      const models = [
        "google/gemini-3-pro-image-preview",        // Nano Banana Pro
        "google/gemini-3.1-flash-image-preview",    // Nano Banana 2 (fast HQ)
        "google/gemini-2.5-flash-image",            // Nano Banana classic
      ];
      for (const model of models) {
        try {
          const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model,
              messages: [{ role: "user", content: enriched }],
              modalities: ["image", "text"],
            }),
          });
          if (r.ok) {
            const data = await r.json();
            const url = data?.choices?.[0]?.message?.images?.[0]?.image_url?.url;
            if (url) {
              console.log(`✓ Image via Lovable model: ${model}`);
              return json({ imageUrl: url, model });
            }
            console.warn(`Lovable ${model}: no image in response`);
            continue;
          }
          if (r.status === 402 || r.status === 429) {
            console.warn(`Lovable ${model} → ${r.status}, trying next / fallback`);
            continue;
          }
          console.warn(`Lovable ${model} → ${r.status}: ${await r.text()}`);
        } catch (e) {
          console.warn(`Lovable ${model} threw:`, (e as Error).message);
        }
      }
    }

    // ---- 2) Fallback: Google Gemini REST direct ----
    if (GEMINI_API_KEY) {
      const geminiModels = [
        "gemini-2.5-flash-image-preview",
        "gemini-2.5-flash-image",
        "gemini-2.0-flash-exp",
      ];
      for (const m of geminiModels) {
        try {
          const r = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${GEMINI_API_KEY}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: enriched }] }],
                generationConfig: { responseModalities: ["IMAGE", "TEXT"] },
              }),
            },
          );
          if (!r.ok) {
            console.warn(`Gemini ${m} → ${r.status}: ${await r.text()}`);
            continue;
          }
          const data = await r.json();
          const parts = data?.candidates?.[0]?.content?.parts ?? [];
          const imgPart = parts.find((p: any) => p.inlineData?.data || p.inline_data?.data);
          const inline = imgPart?.inlineData ?? imgPart?.inline_data;
          if (inline?.data) {
            const mime = inline.mimeType || inline.mime_type || "image/png";
            console.log(`✓ Image via Gemini direct: ${m}`);
            return json({ imageUrl: `data:${mime};base64,${inline.data}`, model: m });
          }
        } catch (e) {
          console.warn(`Gemini ${m} threw:`, (e as Error).message);
        }
      }
    }

    return json(
      {
        error:
          "Image generation temporarily unavailable. AI credits exhausted on all providers — please try again shortly.",
      },
      503,
    );
  } catch (e) {
    console.error("generate-image error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
