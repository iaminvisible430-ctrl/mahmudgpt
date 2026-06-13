// Live web search via Gemini's google_search grounding tool.
// Returns synthesized answer + cited sources. Streams SSE for chat use.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { query, stream = false } = await req.json();
    if (!query) {
      return new Response(JSON.stringify({ error: "query required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      return new Response(JSON.stringify({
        error: "Live search requires GEMINI_API_KEY",
      }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const today = new Date().toISOString().slice(0, 10);
    const sys = `You are AirNexus Live Search. Today is ${today}. Use Google Search to find the most recent, authoritative information. Synthesize a clear, well-formatted markdown answer with inline citations [1], [2], etc. At the end, list "Sources" with numbered links.`;

    const body = {
      contents: [{ role: "user", parts: [{ text: query }] }],
      systemInstruction: { parts: [{ text: sys }] },
      tools: [{ google_search: {} }],
    };

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!r.ok) {
      const txt = await r.text();
      return new Response(JSON.stringify({ error: `Search failed: ${r.status}`, detail: txt }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await r.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
    const grounding = data?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = grounding.map((g: any) => ({
      title: g.web?.title || g.web?.uri || "Source",
      url: g.web?.uri || "",
    })).filter((s: any) => s.url);

    if (stream) {
      // Fake-stream the synthesized answer for UI parity with chat
      const chunks = text.match(/[\s\S]{1,40}/g) || [text];
      const enc = new TextEncoder();
      const body = new ReadableStream({
        async start(c) {
          for (const ch of chunks) {
            c.enqueue(enc.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: ch } }] })}\n\n`));
            await new Promise(r => setTimeout(r, 15));
          }
          if (sources.length) {
            const src = "\n\n---\n**Sources**\n" + sources.map((s: any, i: number) => `${i + 1}. [${s.title}](${s.url})`).join("\n");
            c.enqueue(enc.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: src } }] })}\n\n`));
          }
          c.enqueue(enc.encode("data: [DONE]\n\n"));
          c.close();
        },
      });
      return new Response(body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
    }

    return new Response(JSON.stringify({ answer: text, sources }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
