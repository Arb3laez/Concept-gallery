from PIL import Image
import numpy as np

SRC = r"C:\Users\DiegoArbeláez\Proyectos\comcept-gallery\public\products\paz-frente.jpg"
im = Image.open(SRC).convert("RGB")
a = np.asarray(im).astype(np.int16)
h, w, _ = a.shape
r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
# camiseta amarilla: R y G altos, B menor
mask = (r > 170) & (g > 140) & (r - b > 25) & (g - b > 20)
ys, xs = np.where(mask)
print("tamaño", w, h)
print("camiseta x", xs.min(), xs.max(), f"({100*(xs.max()-xs.min()+1)/w:.1f}%)")
print("camiseta y", ys.min(), ys.max(), f"({100*ys.min()/h:.1f}% - {100*ys.max()/h:.1f}%)")

# cómo se ve con object-fit: cover en caja 4:5 de ancho 929
W = 929
box_h = W * 5 / 4
scale = max(W / w, box_h / h)
dw, dh = w * scale, h * scale
crop_y = (dh - box_h) / 2
offset_x = (W - dw) / 2
top = ys.min() * scale - crop_y
bottom = ys.max() * scale - crop_y
print("4:5: escala", round(scale, 3), "alto dibujado", round(dh), "recorte vertical total", round(dh - box_h))
print("  camiseta en caja: y", round(top), "-", round(bottom), "de", round(box_h))
print("  en pantalla (header 74 + top 74):", round(74 + top), "-", round(74 + bottom))
