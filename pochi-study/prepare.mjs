import sharp from "sharp";

// Both views share one illustration sheet. Keep a one-pixel inset at the seam.
const sheet = "study-panels.png";
const { width, height } = await sharp(sheet).metadata();
if (height % 2 || Math.abs(width / (height / 2) - 900 / 320) > 0.01)
  throw new Error("Expected two equal 900:320 study panels");
for (const [i, theme] of ["day", "night"].entries()) {
  await sharp(sheet)
    .extract({ left: 0, top: i * (height / 2 + 1), width, height: height / 2 - 1 })
    .webp({ quality: 95, smartSubsample: true, effort: 6 })
    .toFile("../pochi-extension/sprites/" + theme + ".webp");
}
