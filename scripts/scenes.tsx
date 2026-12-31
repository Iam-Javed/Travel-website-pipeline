// Draws public/scenes from scene-drawing.tsx. Run "npm run scenes" after changing it.
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { Drawing, SLUGS } from "./scene-drawing";
for (const slug of SLUGS) for (const w of [640, 1600])
  await sharp(Buffer.from(renderToStaticMarkup(<Drawing slug={slug} />)), { density: 220 }).resize(w).webp({ quality: 82 }).toFile(`public/scenes/${slug}-${w}.webp`);
