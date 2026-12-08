"""Prepare responsive WebP covers from the client-supplied category photos."""

from io import BytesIO
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageOps

PHOTOS = {
    "facials": ("3y9yxictr71sxe16ph8d3", 480),
    "hair": ("qx5yl8featn2x5anx1t47", 480),
    "wellness": ("oirh60tpnvfuf28tt3rfl", 600),
    "movement": ("jqqo65jt1uegqawwt2nr7", 600),
    "ayurveda": ("ha817bn6s8ykwqhsmqay1", 480),
    "body": ("2zdkgjkizn0xo84j6rn0g", 480),
}
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "images"
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else None

for slug, (attachment_id, small_width) in PHOTOS.items():
    raw = (SOURCE / slug).read_bytes() if SOURCE else subprocess.check_output([
        "curl", "-fLsS", "--max-time", "30", f"https://r2-pub.rork.com/attachments/{attachment_id}.png",
    ])
    with Image.open(BytesIO(raw)) as original:
        photo = ImageOps.exif_transpose(original).convert("RGB")
    small = photo.resize((small_width, round(photo.height * small_width / photo.width)), Image.Resampling.LANCZOS)
    for suffix, image in (("", photo), ("-sm", small)):
        image.save(OUTPUT / f"category-{slug}-client-v1{suffix}.webp", "WEBP", quality=86, method=6)
