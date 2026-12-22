#!/usr/bin/env python3
"""Phone versions of the every-bridge maps: public/maps/<key>-s.webp, 900 px wide, for every
<key>.webp there. A phone shows the map 340 to 400 px wide; the full picture is 1,770 px.
Run after render_ink_maps.py and build_types.py:  python3 scripts/small_maps.py"""
import glob
import os

from PIL import Image

W = 900
big = small = n = 0
for f in sorted(glob.glob("public/maps/*.webp")):
    if f.endswith("-s.webp"):
        continue
    img = Image.open(f).convert("RGBA")
    if img.width <= W:
        out = img
    else:
        # premultiplied, or the edges of dots on nothing turn grey
        out = img.convert("RGBa").resize((W, round(img.height * W / img.width)), Image.LANCZOS).convert("RGBA")
    to = f[:-5] + "-s.webp"
    if f.endswith("-poor.webp"):  # one red, five steps of see-through: small without loss
        a = out.getchannel("A").point(lambda v: round(v / 63.75) * 63.75)
        out = Image.merge("RGBA", [a.point(lambda v, c=c: c if v else 0) for c in (198, 40, 40)] + [a])
        out.save(to, "WEBP", lossless=True, quality=100, method=6)
    else:
        out.save(to, "WEBP", quality=70, alpha_quality=80, method=6)
    big += os.path.getsize(f)
    small += os.path.getsize(to)
    n += 1
print(n, "maps", round(big / 1e6, 1), "MB ->", round(small / 1e6, 1), "MB")
