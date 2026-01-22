import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import teddyPrompt from "./teddyPrompt.js";
import { generateElevenAudio } from "./elevenlabs.js";

dotenv.config();

const app = express();
app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(__dirname));

// 🧠 MÉMOIRE
const MEMORY_FILE = path.join(__dirname, "memory.json");
let memory = {};

if (fs.existsSync(MEMORY_FILE)) {
  try {
    const raw = fs.readFileSync(MEMORY_FILE, "utf-8");
    memory = raw ? JSON.parse(raw) : {};
  } catch {
    memory = {};
  }
}

function saveMemory() {
  fs.writeFileSync(MEMORY_FILE, JSON.stringify(memory, null, 2));
}

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.post("/talk", async (req, res) => {
  try {
    const { text } = req.body;
    const sessionId = req.ip;

    if (!memory[sessionId]) {
      memory[sessionId] = {
        emotion: "neutre",
        history: []
      };
    }

    memory[sessionId].history.push({ role: "user", content: text });
    memory[sessionId].history = memory[sessionId].history.slice(-6);
    saveMemory();

    // 🧠 IA TEXTE
    const aiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: teddyPrompt },
          ...memory[sessionId].history
        ]
      })
    });

    const aiData = await aiRes.json();
    const teddyText = aiData.choices[0].message.content;

    memory[sessionId].history.push({
      role: "assistant",
      content: teddyText
    });
    saveMemory();

    // 🎅 ELEVENLABS TTS
    const audioPath = await generateElevenAudio(
      `${teddyText}`
    );

    res.json({
      text: teddyText,
      audio: audioPath
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

app.listen(3000, () => {
  console.log("🧸 Teddy avec ElevenLabs prêt sur http://localhost:3000");
});
