const express = require("express");
const multer = require("multer");
const axios = require("axios");
const fs = require("fs");
const cors = require("cors");
require("dotenv").config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const app = express();
app.use(cors());
app.use(express.static("public"));

const FormData = require("form-data");
const upload = multer({ dest: "uploads/" });

async function identifyCivicIssue(imagePath) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const imageData = fs.readFileSync(imagePath);

    const prompt = `Analyze this image and identify if it shows one of the following civic issues:
    - STREETLIGHT (broken, flickering, or damaged street lights)
    - POTHOLE (holes or damage in the road surface)
    - GARBAGE (overflowing bins, litter, or illegal dumping)
    - WATER (water leakage, burst pipes, or flooding)
    
    If it accurately fits one of these, return ONLY the category name in uppercase. 
    If it doesn't clearly fit any of these, return 'OTHER'.`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: imageData.toString("base64"),
          mimeType: "image/jpeg" // Multer handles various, but we'll assume jpeg for simplicity or detect mime
        }
      }
    ]);

    const response = await result.response;
    const text = response.text().trim().toUpperCase();

    const validCategories = ["STREETLIGHT", "POTHOLE", "GARBAGE", "WATER"];
    return validCategories.includes(text) ? text : "OTHER";
  } catch (error) {
    console.error("Gemini identification error:", error);
    return "OTHER";
  }
}

app.post("/check-image", upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No image file provided" });
  }

  try {
    const form = new FormData();
    form.append("media", fs.createReadStream(req.file.path));
    form.append("models", "genai");
    form.append("api_user", "58406095");
    form.append("api_secret", "pPLtxiBpgXrcF7rU7tR2pYqVRd4mb6tu");

    const response = await axios.post(
      "https://api.sightengine.com/1.0/check.json",
      form,
      {
        headers: form.getHeaders(),
      }
    );

    const confidence = response.data.type?.ai_generated || response.data.genai?.confidence || 0;

    // Identify category if not AI generated and Gemini key is configured
    let identifiedCategory = "OTHER";
    if (confidence < 0.5 && process.env.GEMINI_API_KEY) {
      identifiedCategory = await identifyCivicIssue(req.file.path);
    }

    // Now safe to delete the file
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.json({
      ai_probability: (confidence * 100).toFixed(2),
      identified_category: identifiedCategory,
      full_response: response.data
    });
  } catch (error) {
    console.error("Error checking image:", error.response ? error.response.data : error.message);
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: "Image detection failed" });
  }
});

app.listen(3000, () =>
  console.log("Server running at http://localhost:3000")
);
