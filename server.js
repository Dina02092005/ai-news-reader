// server.js
import express from "express";
import axios from "axios";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import OpenAI from "openai";

dotenv.config(); // Load .env variables
console.log("✅ dotenv loaded:", process.env.OPENAI_API_KEY ? "Yes" : "No");

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Initialize OpenAI client
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Serve frontend files
app.use(express.static(path.join(__dirname, "public")));

// News route with category support
app.get("/news", async (req, res) => {
  try {
    const category = req.query.category || "general";

    // Fetch top headlines from GNews
    const url = `https://gnews.io/api/v4/top-headlines?category=${category}&lang=en&country=in&apikey=${process.env.GNEWS_API_KEY}`;
    const { data } = await axios.get(url);

    if (!data.articles || data.articles.length === 0) {
      return res.status(404).json({ message: "No articles found for this category." });
    }

    // Summarize articles with OpenAI
    const summaries = await Promise.all(
      data.articles.slice(0, 5).map(async (article) => {
        try {
          const prompt = `Summarize this news in 2 short sentences:\n\nTitle: ${article.title}\nDescription: ${article.description || ""}`;
          const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [{ role: "user", content: prompt }],
          });

          return {
            title: article.title,
            summary: response.choices[0].message.content,
            url: article.url,
          };
        } catch (err) {
          // Fallback: use description if OpenAI fails
          return {
            title: article.title,
            summary: article.description || "Summary not available.",
            url: article.url,
          };
        }
      })
    );

    res.json(summaries);
  } catch (error) {
    console.error("❌ Error fetching news:", error.message);
    res.status(500).send("Error fetching news");
  }
});

// Simple test route
app.get("/", (req, res) => {
  res.send("Hello, Dinakar! Server is running 🚀");
});

// Start server
app.listen(3000, () => console.log("🚀 Server running on http://localhost:3000"));
