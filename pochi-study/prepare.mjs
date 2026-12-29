import sharp from "sharp";
for (const n of ["day", "night"]) {
  await sharp(n + ".png")
    .webp({ quality: 92, effort: 6 })
    .toFile("../pochi-extension/sprites/" + n + ".webp");
}
