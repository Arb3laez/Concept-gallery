import zipfile, io
from PIL import Image

path = r"C:\Users\DiegoArbeláez\Downloads\Catalogo_Concept_Gallery_frio.docx"
rows = []
with zipfile.ZipFile(path) as z:
    for n in z.namelist():
        if not n.startswith("word/media/"):
            continue
        data = z.read(n)
        size_kb = len(data) / 1024
        try:
            im = Image.open(io.BytesIO(data))
            w, h = im.size
            rows.append((n.split("/")[-1], w, h, size_kb, im.format))
        except Exception:
            rows.append((n.split("/")[-1], 0, 0, size_kb, "video/other"))

print(f"media files: {len(rows)}")
photos = [r for r in rows if r[1]]
print(f"imagenes: {len(photos)}; no-imagen: {len(rows)-len(photos)}")

print("\n=== RESOLUCION (menor lado) ===")
small = sorted(photos, key=lambda r: min(r[1], r[2]))
for r in small[:10]:
    print(f"  {min(r[1],r[2]):5d}px lado menor | {r[1]}x{r[2]} | {r[3]:7.1f} KB | {r[0]}")
print("  ...")
for r in small[-5:]:
    print(f"  {min(r[1],r[2]):5d}px lado menor | {r[1]}x{r[2]} | {r[3]:7.1f} KB | {r[0]}")

import statistics
print("\n=== ESTADISTICAS ===")
print(f"  ancho mediano: {statistics.median([r[1] for r in photos]):.0f}px")
print(f"  peso mediano: {statistics.median([r[3] for r in photos]):.0f} KB")
print(f"  total media: {sum(r[3] for r in rows)/1024:.1f} MB")
print(f"  por debajo de 1080px lado menor: {sum(1 for r in photos if min(r[1],r[2]) < 1080)}")

orient = {"vertical": sum(1 for r in photos if r[2] > r[1]), "horizontal": sum(1 for r in photos if r[1] > r[2]), "cuadrada": sum(1 for r in photos if r[1] == r[2])}
print(f"  orientacion: {orient}")

print("\n=== TODAS ===")
for r in photos:
    print(f"  {r[1]:5d}x{r[2]:5d} {r[3]:7.1f} KB {r[4]:5s} {r[0]}")
for r in rows:
    if not r[1]:
        print(f"  video/otro {r[3]:7.1f} KB {r[0]}")
