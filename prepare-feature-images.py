from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent
source = root.parent / "DESIGNER" / "IMAGENS D CARROCEL" / "IMAGENSSEMFUNDO_corrigidas"
output = root / "public" / "landing"
output.mkdir(parents=True, exist_ok=True)

images = [
    ("final_bicicleta_amarela_offroad.png", "destaque-amarela.webp"),
    ("final_carbono2.png", "destaque-carbono.webp"),
    ("sport-v8-pro-max-6a4ea13623531.png", "destaque-v8.webp"),
    ("Bicicleta elétrica fat-tire isolada.png", "destaque-fat-tire.webp"),
    ("final_x100_profissional_fundo_urbano.png", "destaque-x100.webp"),
]

for filename, destination in images:
    image = Image.open(source / filename).convert("RGBA")
    if filename.startswith("sport-v8"):
        # The source contains a baked-in light gray checkerboard.
        pixels = np.array(image)
        rgb = pixels[:, :, :3].astype(np.float32)
        low = rgb.min(axis=2)
        chroma = rgb.max(axis=2) - low
        background = np.clip((low - 170) / 25, 0, 1) * np.clip((20 - chroma) / 12, 0, 1)
        pixels[:, :, 3] = np.rint(255 * (1 - background)).astype(np.uint8)
        image = Image.fromarray(pixels, "RGBA")
    bounds = image.getbbox()
    if bounds:
        image = image.crop(bounds)
    image.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
    image.save(output / destination, "WEBP", quality=94, method=6)
