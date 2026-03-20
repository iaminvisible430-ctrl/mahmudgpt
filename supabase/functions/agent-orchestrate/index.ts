import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const AGENT_PROMPTS: Record<string, string> = {
  code: "You are a Code Agent. Analyze the technical aspects, provide code solutions, identify bugs, and suggest optimizations. Be precise and include code blocks.",
  research: "You are a Research Agent. Investigate the topic thoroughly, provide facts, data, statistics, and multiple perspectives. Cite knowledge domains.",
  design: "You are a Design Agent. Focus on creative solutions, user experience, visual design, architecture, and innovative approaches.",
  strategy: "You are a Strategy Agent. Analyze from a business/planning perspective. Consider risks, opportunities, timelines, and actionable recommendations.",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { prompt, agents = ["research", "code"] } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Run agents in parallel
    const agentResults = await Promise.allSettled(
      agents.map(async (agentType: string) => {
        const systemPrompt = AGENT_PROMPTS[agentType] || AGENT_PROMPTS.research;
        const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: prompt },
            ],
          }),
        });

        if (!response.ok) throw new Error(`Agent ${agentType} failed: ${response.status}`);
        const data = await response.json();
        return {
          agent: agentType,
          result: data.choices?.[0]?.message?.content || "No response",
        };
      })
    );

    const results = agentResults.map((r, i) => {
      if (r.status === "fulfilled") return r.value;
      return { agent: agents[i], result: `Error: ${(r as PromiseFulfilledResult<any>).reason?.message || "Unknown"}` };
    });

    // Synthesize results
    const synthesisPrompt = `You are MahmudGPT's Meta Intelligence Orchestrator. Multiple AI agents have analyzed a query. Synthesize their findings into a comprehensive, well-structured response.

User query: "${prompt}"

Agent Results:
${results.map((r: any) => `\n### ${r.agent.toUpperCase()} Agent:\n${r.result}`).join("\n")}

Provide a unified response that:
1. Combines the best insights from each agent
2. Resolves any contradictions
3. Is formatted with clear headers and structure
4. Ends with a confidence assessment`;

    const synthesisResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: synthesisPrompt }],
        stream: true,
      }),
    });

    if (!synthesisResp.ok) {
      return new Response(JSON.stringify({ error: "Synthesis failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(synthesisResp.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("orchestrate error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
