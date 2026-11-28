import express from "express";
import dotenv from "dotenv";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

app.use(express.json());
app.use(express.static("public"));

app.post("/ask", upload.single("image"), async (req, res) => {
  try {
    const parts = [{ text: req.body.question || "Jelaskan soal ini." }];

    if (req.file) {
      parts.push({
        inlineData: {
          mimeType: req.file.mimetype,
          data: req.file.buffer.toString("base64")
        }
      });
    }

    let result;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        result = await ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents: parts
        });
        break;
      } catch (error) {
        if (error.status !== 503 || attempt === 3) throw error;
        await new Promise(resolve => setTimeout(resolve, attempt * 3000));
      }
    }

    res.json({ answer: result.text });
  } catch (error) {
    console.error(error);
    res.status(500).json({ answer: "Gagal memproses soal." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`KALLZ AI ANSWER aktif di port ${PORT}`);
});
