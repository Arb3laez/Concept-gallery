import zipfile, re, os, json, io
from lxml import etree
from PIL import Image

SRC = r"C:\Users\DiegoArbeláez\Downloads\Catalogo_Concept_Gallery_frio.docx"
OUT = r"C:\Users\DiegoArbeláez\Proyectos\comcept-gallery\public\catalog"
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"

# CAPSULA/NN; el lookahead evita tragarse digitos del nombre de archivo
REF = re.compile(r"^(?:TRANS(?:-VIDA|-404)?|AMOR|VIDA|PAZ|404|CLIMAX)/(?:\d{2}|VIDEO)")

with zipfile.ZipFile(SRC) as z:
    doc = etree.fromstring(z.read("word/document.xml"))
    rels = etree.fromstring(z.read("word/_rels/document.xml.rels"))
    rel_map = {r.get("Id"): r.get("Target") for r in rels if r.get("Type", "").endswith("/image")}
    media = {n: z.read(n) for n in z.namelist() if n.startswith("word/media/")}

def images_in(el):
    return [b.get(R + "embed") for b in el.iter(A + "blip") if b.get(R + "embed")]

def text_of(el):
    return "".join(t.text or "" for t in el.iter(W + "t")).strip()

def media_key(rid):
    target = rel_map.get(rid, "")
    return "word/" + target.lstrip("/") if target else ""

def in_cell(el):
    return any(a.tag == W + "tc" for a in el.iterancestors())

records = []

for tc in doc.iter(W + "tc"):
    rids, txt = images_in(tc), text_of(tc)
    m = REF.match(txt) if txt else None
    if rids and m:
        for rid in rids:
            records.append({"ref": m.group(0), "media": media_key(rid)})

pending = []
for p in doc.iter(W + "p"):
    if in_cell(p):
        continue
    rids, txt = images_in(p), text_of(p)
    if rids:
        if txt and REF.match(txt):
            for rid in rids:
                records.append({"ref": REF.match(txt).group(0), "media": media_key(rid)})
            pending = []
        else:
            pending.extend(rids)
    elif txt:
        m = REF.match(txt)
        if m and pending:
            for rid in pending:
                records.append({"ref": m.group(0), "media": media_key(rid)})
        pending = []

valid = [r for r in records if r["media"] in media]
print(f"records={len(records)} validos={len(valid)} media={len(media)}")

seen = set()
os.makedirs(OUT, exist_ok=True)
manifest = []
slug = lambda ref: ref.replace("/", "-").lower()

for r in valid:
    if r["media"] in seen:
        continue
    seen.add(r["media"])
    data = media[r["media"]]
    ext = os.path.splitext(r["media"])[1].lower() or ".jpg"
    name = f"{slug(r['ref'])}{ext}"
    with open(os.path.join(OUT, name), "wb") as f:
        f.write(data)
    im = Image.open(io.BytesIO(data))
    manifest.append({"ref": r["ref"], "file": f"/catalog/{name}", "w": im.size[0], "h": im.size[1], "bytes": len(data)})

brand = [n for n in media if n not in seen]
for i, n in enumerate(brand, 1):
    data = media[n]
    ext = os.path.splitext(n)[1].lower() or ".png"
    name = f"brand-{i}{ext}"
    with open(os.path.join(OUT, name), "wb") as f:
        f.write(data)
    im = Image.open(io.BytesIO(data))
    manifest.append({"ref": f"BRAND{i}", "file": f"/catalog/{name}", "w": im.size[0], "h": im.size[1], "bytes": len(data)})

manifest.sort(key=lambda m: m["ref"])
with open(r"C:\Users\DiegoArbeláez\Proyectos\comcept-gallery\catalogo\manifest.json", "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)

print(f"exportados {len(manifest)} (fotos {len(manifest)-len(brand)}, marca {len(brand)})")
for m in manifest:
    print(f"  {m['ref']:14s} {m['w']}x{m['h']:<5} {m['file']}")
