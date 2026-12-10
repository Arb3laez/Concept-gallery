from docx import Document
from docx.shared import Emu
import zipfile, os, sys

path = r"C:\Users\DiegoArbeláez\Downloads\Catalogo_Concept_Gallery_frio.docx"
doc = Document(path)

print("=== SECTIONS ===")
for i, s in enumerate(doc.sections, 1):
    print(f"  {i}: {s.page_width.cm:.1f} x {s.page_height.cm:.1f} cm, margins L{s.left_margin.cm:.1f} R{s.right_margin.cm:.1f} T{s.top_margin.cm:.1f} B{s.bottom_margin.cm:.1f}")

print("\n=== PARAGRAPHS ===")
for i, p in enumerate(doc.paragraphs):
    text = p.text.strip()
    style = p.style.name if p.style else ""
    has_img = "graphicData" in p._p.xml or "pic:pic" in p._p.xml
    if text or has_img:
        tag = f"[{style}]"
        print(f"{i:3d} {tag:22s} {'<IMG> ' if has_img else ''}{text[:160]}")

print("\n=== TABLES ===", len(doc.tables))
for ti, t in enumerate(doc.tables, 1):
    print(f"  table {ti}: {len(t.rows)}x{len(t.columns)}")
    for r in t.rows[:6]:
        print("   |", " | ".join(c.text.strip()[:28] for c in r.cells))

print("\n=== INLINE SHAPES ===", len(doc.inline_shapes))
for s in doc.inline_shapes[:30]:
    print(f"  type={s.type} {s.width.cm:.1f}x{s.height.cm:.1f} cm")

with zipfile.ZipFile(path) as z:
    media = [n for n in z.namelist() if n.startswith("word/media/")]
    total = sum(z.getinfo(n).file_size for n in media)
    print(f"\n=== MEDIA === {len(media)} files, {total/1024/1024:.2f} MB")
    for n in media[:40]:
        print(f"  {z.getinfo(n).file_size/1024:8.1f} KB  {n}")

print("\n=== HEADERS/FOOTERS TEXT ===")
for i, s in enumerate(doc.sections, 1):
    for name, part in (("header", s.header), ("footer", s.footer)):
        txt = " ".join(p.text.strip() for p in part.paragraphs if p.text.strip())
        if txt:
            print(f"  s{i} {name}: {txt[:120]}")
