import json, os
from PIL import Image, ImageDraw, ImageFont

MANIFEST = r"C:\Users\DiegoArbeláez\Proyectos\comcept-gallery\catalogo\manifest.json"
ROOT = r"C:\Users\DiegoArbeláez\Proyectos\comcept-gallery\public"
OUT = r"C:\Users\DiegoArbeláez\Proyectos\comcept-gallery\catalogo\contact-sheet.jpg"

items = json.load(open(MANIFEST, encoding="utf-8"))
photos = [m for m in items if not m["ref"].startswith("BRAND")]
photos.sort(key=lambda m: (m["ref"].split("/")[0], m["ref"]))

# normalizar nombre corrupto
for p in photos:
    if p["ref"] == "VIDA/0398":
        p["ref"] = "VIDA/03"

COLS, CELL = 6, 300
rows = (len(photos) + COLS - 1) // COLS
sheet = Image.new("RGB", (COLS * CELL, rows * (CELL + 26)), "white")
draw = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype("arial.ttf", 16)
except Exception:
    font = ImageFont.load_default()

for i, p in enumerate(photos):
    img = Image.open(os.path.join(ROOT, p["file"].lstrip("/"))).convert("RGB")
    img.thumbnail((CELL - 10, CELL - 10))
    x = (i % COLS) * CELL + (CELL - img.width) // 2
    y = (i // COLS) * (CELL + 26) + 4
    sheet.paste(img, (x, y))
    draw.text(((i % COLS) * CELL + 8, (i // COLS) * (CELL + 26) + CELL - 2), p["ref"], fill="black", font=font)

sheet.save(OUT, quality=88)
print("saved", OUT, sheet.size, os.path.getsize(OUT) // 1024, "KB")
