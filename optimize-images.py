"""Otimiza as imagens exibidas na página inicial.

Para cada imagem usada no site, gera um AVIF (formato mais leve, usado pelos
navegadores atuais) e um WebP otimizado (reserva para navegadores antigos).
As dimensões são reduzidas para o tamanho máximo necessário em telas retina.

Execute depois dos scripts prepare-*.py:

    python optimize-images.py
"""

from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent
public = root / "public"

AVIF_QUALITY = 60
WEBP_QUALITY = 82

# (origem, base de saída, maior lado permitido, é logotipo?)
jobs = [
    (public / "mobius-logo.png", public / "mobius-logo", (480, 480), True),
    *[
        (
            public / "landing" / f"{name}.webp",
            public / "landing" / name,
            (1280, 1280),
            False,
        )
        for name in (
            "destaque-amarela",
            "destaque-carbono",
            "destaque-v8",
            "destaque-fat-tire",
            "destaque-x100",
        )
    ],
    *[
        (
            public / "landing" / f"carrossel-{index}.webp",
            public / "landing" / f"carrossel-{index}",
            (840, 900),
            False,
        )
        for index in range(1, 6)
    ],
    *[
        (public / "v8" / f"{name}.webp", public / "v8" / name, (600, 600), False)
        for name in ("diagonal", "frente", "lateral", "traseira")
    ],
]


def optimize(source, stem, box, is_logo):
    with Image.open(source) as opened:
        has_alpha = "A" in opened.getbands()
        image = opened.convert("RGBA" if has_alpha else "RGB")

    if image.width > box[0] or image.height > box[1]:
        image.thumbnail(box, Image.Resampling.LANCZOS)

    webp_path = stem.with_suffix(".webp")
    avif_path = stem.with_suffix(".avif")

    if is_logo:
        # O logotipo tem poucas cores e bordas nítidas: WebP sem perdas e AVIF
        # com qualidade mais alta preservam o traço sem pesar no carregamento.
        image.save(webp_path, "WEBP", lossless=True, method=6)
        image.save(avif_path, "AVIF", quality=75, speed=4)
    else:
        image.save(webp_path, "WEBP", quality=WEBP_QUALITY, method=6)
        image.save(avif_path, "AVIF", quality=AVIF_QUALITY, speed=4)

    print(
        f"{avif_path.relative_to(public)}: {image.width}x{image.height} | "
        f"AVIF {avif_path.stat().st_size / 1024:.1f} KB | "
        f"WebP {webp_path.stat().st_size / 1024:.1f} KB",
        flush=True,
    )


for source, stem, box, is_logo in jobs:
    optimize(source, stem, box, is_logo)
