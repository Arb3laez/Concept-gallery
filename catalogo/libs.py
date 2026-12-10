import importlib.util as u

for m in ("pypdf", "fitz", "pdfplumber", "docx", "PIL"):
    print(m, bool(u.find_spec(m)))
