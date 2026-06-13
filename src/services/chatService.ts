import { cleanTextForSpeech } from "@/utils/textCleaner";

export type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!SUPABASE_URL) console.error("VITE_SUPABASE_URL is not configured. Backend APIs will fail.");
if (!SUPABASE_KEY) console.error("VITE_SUPABASE_PUBLISHABLE_KEY is not configured. Backend APIs will fail.");

const CHAT_URL = `${SUPABASE_URL}/functions/v1/chat`;

export async function streamChat({
  messages,
  mode,
  onDelta,
  onThinking,
  onDone,
  onError,
  fileData,
}: {
  messages: ChatMessage[];
  mode?: string;
  onDelta: (text: string) => void;
  onThinking?: (text: string) => void;
  onDone: () => void;
  onError?: (error: string) => void;
  fileData?: { name: string; type: string; base64: string }[];
}) {
  const resp = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    Authorization: `Bearer ${SUPABASE_KEY}`,
    },
    body: JSON.stringify({ messages, mode, fileData }),
  });

  if (!resp.ok) {
    const errorData = await resp.json().catch(() => ({ error: "Request failed" }));
    const errorMsg = errorData.error || `Error ${resp.status}`;
    onError?.(errorMsg);
    throw new Error(errorMsg);
  }

  if (!resp.body) throw new Error("No response body");

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done: readerDone, value } = await reader.read();
    if (readerDone) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIdx: number;
    while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, newlineIdx);
      buffer = buffer.slice(newlineIdx + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":") || line.trim() === "") continue;
      if (!line.startsWith("data: ")) continue;

      const json = line.slice(6).trim();
      if (json === "[DONE]") { onDone(); return; }

      try {
        const parsed = JSON.parse(json);
        const delta = parsed.choices?.[0]?.delta;
        if (delta?.reasoning_content && onThinking) {
          onThinking(delta.reasoning_content);
        }
        const content = delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch {
        buffer = line + "\n" + buffer;
        break;
      }
    }
  }

  // Process remaining buffer
  if (buffer.trim()) {
    for (let raw of buffer.split("\n")) {
      if (!raw) continue;
      if (raw.endsWith("\r")) raw = raw.slice(0, -1);
      if (!raw.startsWith("data: ")) continue;
      const json = raw.slice(6).trim();
      if (json === "[DONE]") continue;
      try {
        const parsed = JSON.parse(json);
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch { /* ignore */ }
    }
  }

  onDone();
}

export async function liveSearch(query: string): Promise<{ answer: string; sources: { title: string; url: string }[] }> {
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/web-search`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${SUPABASE_KEY}` },
    body: JSON.stringify({ query }),
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: "Search failed" }));
    throw new Error(err.error || "Search failed");
  }
  return resp.json();
}

export async function generateImage(prompt: string): Promise<string> {
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/generate-image`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SUPABASE_KEY}`,
    },
    body: JSON.stringify({ prompt }),
  });

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: "Image generation failed" }));
    throw new Error(err.error || "Image generation failed");
  }

  const data = await resp.json();
  return data.imageUrl;
}

export async function generateMusic(prompt: string, duration?: number, type: "music" | "sfx" = "music"): Promise<Blob> {
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/generate-music`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SUPABASE_KEY}`,
    },
    body: JSON.stringify({ prompt, duration, type }),
  });

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: "Music generation failed" }));
    throw new Error(err.error || "Music generation failed");
  }

  return resp.blob();
}

export async function speakWithElevenLabs(text: string, voiceId: string): Promise<void> {
  const cleanedText = cleanTextForSpeech(text);
  if (!cleanedText.trim()) return;

  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/elevenlabs-tts`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
      body: JSON.stringify({ text: cleanedText.slice(0, 4000), voiceId }),
    }
  );

  if (!response.ok) {
    const errData = await response.json().catch(() => ({ error: "TTS failed" }));
    throw new Error(errData.error || `TTS failed: ${response.status}`);
  }

  const audioBlob = await response.blob();
  const audioUrl = URL.createObjectURL(audioBlob);
  const audio = new Audio(audioUrl);
  await audio.play();
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1]); // Remove data:...;base64, prefix
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
