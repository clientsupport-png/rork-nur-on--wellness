"""Download Pexels stock photos and prepare the two Popular Services card sizes."""

from io import BytesIO
from pathlib import Path
import subprocess

from PIL import Image, ImageOps

# Source pages: https://www.pexels.com/photo/<id>/. License: https://www.pexels.com/license/.
PHOTOS = {
    "iv-drips": (28318746, (0.58, 0.45)),
    "body-contouring": (7772646, (0.57, 0.47)),
    "fillers": (34220538, (0.50, 0.40)),
    "cocoon-plunge": (14815629, (0.37, 0.50)),
    "prenatal-postnatal": (3984356, (0.50, 0.45)),
    "microneedling": (29648626, (0.63, 0.46)),
    "bodyspace-treadmill": (31012865, (0.57, 0.48)),
    "hydrafacial": (7446665, (0.61, 0.48)),
}
OUTPUT = Path(__file__).resolve().parents[1] / "public" / "images"

for slug, (photo_id, center) in PHOTOS.items():
    url = f"https://images.pexels.com/photos/{photo_id}/pexels-photo-{photo_id}.jpeg?auto=compress&w=1600"
    raw = subprocess.check_output(["curl", "-fLsS", "--retry", "2", "--max-time", "30", url])
    with Image.open(BytesIO(raw)) as original:
        photo = ImageOps.exif_transpose(original).convert("RGB")
    for suffix, size in (("", (800, 1280)), ("-sm", (400, 640))):
        card = ImageOps.fit(photo, size, Image.Resampling.LANCZOS, centering=center)
        card.save(OUTPUT / f"service-{slug}-stock-v1{suffix}.webp", "WEBP", quality=84, method=6)
