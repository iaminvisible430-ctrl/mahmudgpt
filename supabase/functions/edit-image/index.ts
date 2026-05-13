// Edit an existing image with Gemini 3 Pro Image (Nano Banana 2 fallback)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { prompt, imageUrl } = await req.json();
    if (!prompt || !imageUrl) {
      return json({ error: "prompt and imageUrl required" }, 400);
    }
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) return json({ error: "LOVABLE_API_KEY not configured" }, 500);

    const models = [
      "google/gemini-3-pro-image-preview",
      "google/gemini-3.1-flash-image-preview",
      "google/gemini-2.5-flash-image",
    ];

    let lastErr = "All image models failed";
    for (const model of models) {
      const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [{
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: imageUrl } },
            ],
          }],
          modalities: ["image", "text"],
        }),
      });

      if (r.ok) {
        const data = await r.json();
        const out = data?.choices?.[0]?.message?.images?.[0]?.image_url?.url;
        if (out) return json({ imageUrl: out, model });
        lastErr = "No image returned";
        continue;
      }
      if (r.status === 429) return json({ error: "Rate limited" }, 429);
      if (r.status === 402) return json({ error: "AI credits exhausted" }, 402);
      lastErr = `${model} → ${r.status}`;
    }
    return json({ error: lastErr }, 502);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }

  function json(b: unknown, status = 200) {
    return new Response(JSON.stringify(b), {
      status, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
