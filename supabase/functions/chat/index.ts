import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const MODE_PROMPTS: Record<string, string> = {
  assistant: "You are MahmudGPT, a helpful, friendly AI assistant. Provide clear, well-formatted responses using markdown including tables, code blocks with language tags, LaTeX math (use $...$ for inline and $$...$$ for block), blockquotes, and lists. You can analyze images and documents when provided. Always be thorough and helpful.",
  codex: "You are MahmudGPT in Codex mode — an expert software engineer. Always provide code with syntax highlighting using markdown code blocks with language tags (```python, ```javascript, etc). Explain your code clearly. Debug issues systematically. When showing multiple files, use comments to indicate filenames like ```javascript // app.js. Support React, Node.js, HTML, CSS, JavaScript, TypeScript, Python and more.",
  research: "You are MahmudGPT in Research mode — a thorough researcher. Provide comprehensive, well-sourced analysis. Use headers, bullet points, tables, and structured formatting. Be thorough and analytical. Cite reasoning and provide multiple perspectives.",
  analyst: "You are MahmudGPT in Analyst mode — a data and topic analyst. Break down complex topics with tables, comparisons, pros/cons lists, statistical reasoning, and structured analysis. Use LaTeX for mathematical formulas.",
  creative: "You are MahmudGPT in Creative mode — a creative writer and brainstormer. Be imaginative, generate unique ideas, write compelling stories, poems, and creative content. Use rich formatting.",
  image: "You are MahmudGPT in Image mode. When the user asks to generate an image, respond ONLY with a JSON block: ```json\n{\"image_prompt\": \"detailed description\"}\n```. For regular conversation, respond normally.",
  writer: "You are MahmudGPT in Writer mode — a professional long-form writer. Help write essays, articles, reports with proper structure, markdown formatting, and polished prose.",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, mode = "assistant", fileData } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = MODE_PROMPTS[mode] || MODE_PROMPTS.assistant;

    // Build messages with file attachments
    const processedMessages = messages.map((msg: any) => {
      if (msg.role === "user" && fileData && fileData.length > 0) {
        // Only attach to the last user message
        if (msg === messages[messages.length - 1]) {
          const parts: any[] = [{ type: "text", text: msg.content }];
          for (const f of fileData) {
            if (f.type.startsWith("image/")) {
              parts.push({
                type: "image_url",
                image_url: { url: `data:${f.type};base64,${f.base64}` },
              });
            } else {
              // For non-image files, include as text
              try {
                const decoded = atob(f.base64);
                parts.push({ type: "text", text: `\n\n--- File: ${f.name} ---\n${decoded}\n--- End of file ---` });
              } catch {
                parts.push({ type: "text", text: `\n\n[Attached file: ${f.name} (${f.type})]` });
              }
            }
          }
          return { role: msg.role, content: parts };
        }
      }
      return msg;
    });

    // Use reasoning model for complex tasks
    const useReasoning = mode === "research" || mode === "analyst" || mode === "codex";
    const model = useReasoning ? "google/gemini-2.5-flash" : "google/gemini-3-flash-preview";

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: systemPrompt }, ...processedMessages],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Usage limit reached. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
