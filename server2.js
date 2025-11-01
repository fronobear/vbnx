// server.js — Collection Server
import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const PORT = 3001;

// Read details.txt file
function readDetails(filePath) {
  try {
    const text = fs.readFileSync(filePath, "utf8");
    const lines = text.split("\n").map((line) => line.trim());
    const details = {};
    lines.forEach((line) => {
      if (line.includes(":")) {
        const [key, value] = line.split(":");
        details[key.trim()] = value.trim();
      }
    });
    return details;
  } catch {
    return {};
  }
}

// Scan collections folder
app.get("/collections", (req, res) => {
  const collectionsDir = path.join(__dirname, "uploads", "collections");

  if (!fs.existsSync(collectionsDir)) return res.json({ collections: [] });

  const collections = fs.readdirSync(collectionsDir)
    .map((colName) => {
      const colPath = path.join(collectionsDir, colName);
      if (!fs.lstatSync(colPath).isDirectory()) return null;

      const designs = fs.readdirSync(colPath)
        .map((designName) => {
          const designPath = path.join(colPath, designName);
          if (!fs.lstatSync(designPath).isDirectory()) return null;

          const files = fs.readdirSync(designPath);
          const images = files.filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f));
          const videos = files.filter(f => /\.(mp4|mov|mkv)$/i.test(f));
          const detailsFile = files.find(f => f.toLowerCase() === "details.txt");
          const details = detailsFile ? readDetails(path.join(designPath, detailsFile)) : {};

          return {
            name: designName,
            images: images.map(img => `/uploads/collections/${colName}/${designName}/${img}`),
            videos: videos.map(v => `/uploads/collections/${colName}/${designName}/${v}`),
            details
          };
        })
        .filter(Boolean);

      return {
        collectionName: colName,
        coverImage: designs[0]?.images?.[0] || null,
        totalDesigns: designs.length,
        designs
      };
    })
    .filter(Boolean);

  res.json({ collections });
});

app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
