import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const rawText: string = typeof body.text === "string" ? body.text : "";
    const voiceId: string = typeof body.voiceId === "string" && body.voiceId.length > 8
      ? body.voiceId
      : "JBFqnCBsd6RMkjVDRZzb";
    // Strip markdown/code/emoji-heavy noise that ElevenLabs rejects, then clamp length
    const text = rawText
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/[*_`#>~]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 2500);

    if (!text) {
      return new Response(JSON.stringify({ error: "Empty text" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ELEVENLABS_API_KEY = Deno.env.get("ELEVENLABS_API_KEY");
    if (!ELEVENLABS_API_KEY) {
      return new Response(JSON.stringify({ error: "TTS not configured" }), {
        status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const tryModel = async (model_id: string) =>
      fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": ELEVENLABS_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          text, model_id,
          voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.3, speed: 1.0 },
        }),
      });

    let response = await tryModel("eleven_multilingual_v2");
    if (!response.ok) {
      const t = await response.text();
      console.error("ElevenLabs primary error:", response.status, t);
      // Fallback to turbo model (cheaper / more permissive)
      response = await tryModel("eleven_turbo_v2_5");
    }

    if (!response.ok) {
      const t = await response.text();
      console.error("ElevenLabs fallback error:", response.status, t);
      return new Response(JSON.stringify({ error: "TTS provider error", status: response.status, detail: t.slice(0, 300) }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "audio/mpeg", "Transfer-Encoding": "chunked" },
    });
  } catch (e) {
    console.error("tts error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
