import fs from "fs";
import path from "path";
import fetch from "node-fetch";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ⚠️ VOICE ID TESTÉ ET STABLE
const VOICE_ID = "s6w9aeDifUqNIV5QeIBE";
export async function generateElevenAudio(text) {
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": process.env.ELEVEN_API_KEY
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
  stability: 0.9,        // parle lentement
  similarity_boost: 0.95,// très naturel
  style: 0.3,            // calme
  use_speaker_boost: true
}
      })
    }
  );

  // 🔴 DEBUG ERREUR ELEVENLABS
  if (!response.ok) {
    const errText = await response.text();
    console.error("❌ ElevenLabs error:", errText);
    throw new Error("Erreur ElevenLabs");
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  const filePath = path.join(__dirname, "teddy_voice.mp3");
  fs.writeFileSync(filePath, buffer);

  return "/teddy_voice.mp3";
}
