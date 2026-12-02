"""Tile screenshots into one image for review: python3 scripts/montage.py out.png a.png b.png ..."""
import sys
from PIL import Image

out, files = sys.argv[1], sys.argv[2:]
H = 520
imgs = []
for f in files:
    im = Image.open(f).convert("RGB")
    imgs.append(im.resize((int(im.width * H / im.height), H)))
sheet = Image.new("RGB", (sum(i.width for i in imgs) + 8 * (len(imgs) - 1), H), "#444")
x = 0
for im in imgs:
    sheet.paste(im, (x, 0))
    x += im.width + 8
sheet.save(out)
