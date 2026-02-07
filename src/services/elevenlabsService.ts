
// Add or modify existing elevenlabsService.ts

interface VoiceOption {
  id: string;
  name: string;
  gender: "male" | "female" | "neutral";
  description?: string;
}

export const voiceOptions: VoiceOption[] = [
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah", gender: "female", description: "Professional female voice" },
  { id: "XB0fDUnXU5powFXDhCwa", name: "Charlotte", gender: "female", description: "Pretty girl voice with warm tone" },
  { id: "Xb7hH8MSUJpSbSDYk0k2", name: "Alice", gender: "female", description: "Young female voice" },
  { id: "N2lVS1w4EtoT3dr4eOWO", name: "River", gender: "female", description: "Soft female voice" },
  { id: "pFZP5JQG7iQjIQuC4Bku", name: "Lily", gender: "female", description: "Sweet female voice" },
  { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie", gender: "male" },
  { id: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam", gender: "male" },
];

export const defaultVoiceId = "XB0fDUnXU5powFXDhCwa"; // Charlotte as default (pretty girl voice)

export const getVoiceNameForLanguage = (language: any) => {
  // Use the default voice (Charlotte) unless specified otherwise
  return "Charlotte (Pretty Voice)";
};

export const convertTextToSpeech = async (text: string, language: any) => {
  console.log("Converting text to speech:", text);
  
  try {
    // This is a simplified version - in a real application, this would
    // make an API call to ElevenLabs with your API key
    const response = await fetch("https://api.elevenlabs.io/v1/text-to-speech/" + defaultVoiceId, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // "xi-api-key": "YOUR_API_KEY" // In production, use environment variables
      },
      body: JSON.stringify({
        text,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.8
        }
      })
    });
    
    // For demo purposes, we'll return a sample audio blob
    // In production, this would return response.blob()
    return new Blob(["audio"], { type: "audio/mpeg" });
  } catch (error) {
    console.error("Error in text-to-speech conversion:", error);
    throw error;
  }
};
