const MODELS = { fast: "gemini-3.5-flash-lite", smart: "gemini-3.8-flash" };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: "The Gemini key isn’t set up for this deployment yet." });
  const { messages, mode } = req.body || {};
  if (!Array.isArray(messages) || !messages.length || JSON.stringify(messages).length > 30000)
    return res.status(400).json({ error: "This chat is empty or too long. Start a new chat." });
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELS[mode] || MODELS.smart}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You are Air Nexus, a clear, warm and capable assistant made by AIRCIMPco." }] },
        contents: messages.map(m => ({ role: m.role === "ai" ? "model" : "user", parts: [{ text: String(m.text) }] })),
      }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data.error?.message || "Gemini rejected the request." });
    const text = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || "").join("");
    return res.status(200).json({ text: text || "No answer came back. Try rephrasing." });
  } catch {
    return res.status(502).json({ error: "Couldn’t reach Gemini. Try again." });
  }
}
