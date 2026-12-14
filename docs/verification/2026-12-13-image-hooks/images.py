"""Draw the pictures of the language fixtures 137 and 138, the image hooks of design 30.

Every picture is drawn here, from shapes, by Pillow: none is a photograph or a screenshot of
a real product. Fixture 138's hostile files are written by hand around a real picture, as
the comments say.

    uv run --with pillow==11.3.0 python3 -I images.py <repository>
"""

import io
import struct
import sys
import zlib
from pathlib import Path

from PIL import Image, ImageDraw

INK = (31, 41, 55)
LINE = (156, 163, 175)
PAPER = (255, 255, 255)
ACCENT = (37, 99, 235)


def form(width: int, height: int, fields: int) -> Image.Image:
    """A form of `fields` labeled fields and a button, as a refund page might show one."""
    picture = Image.new("RGB", (width, height), PAPER)
    draw = ImageDraw.Draw(picture)
    draw.rectangle((0, 0, width - 1, 56), fill=(243, 244, 246))
    draw.rectangle((24, 20, 220, 36), fill=INK)
    for field in range(fields):
        top = 96 + field * 72
        draw.rectangle((40, top, 200, top + 10), fill=LINE)
        draw.rounded_rectangle((40, top + 20, width - 40, top + 52), radius=6, outline=LINE, width=2)
    top = 96 + fields * 72 + 8
    draw.rounded_rectangle((40, top, 220, top + 44), radius=8, fill=ACCENT)
    return picture


def receipt(width: int, height: int) -> Image.Image:
    """A receipt: a column of lines and a total."""
    picture = Image.new("RGB", (width, height), (249, 250, 251))
    draw = ImageDraw.Draw(picture)
    draw.rectangle((40, 30, width - 40, height - 30), fill=PAPER, outline=LINE, width=2)
    for line in range(6):
        top = 70 + line * 40
        draw.rectangle((70, top, 70 + 120 + (line * 37) % 90, top + 10), fill=LINE)
        draw.rectangle((width - 150, top, width - 70, top + 10), fill=LINE)
    draw.line((70, 330, width - 70, 330), fill=INK, width=3)
    draw.rectangle((width - 170, 350, width - 70, 366), fill=INK)
    return picture


def ledger(width: int, height: int) -> Image.Image:
    """A ledger: a grid of rows with a highlighted one."""
    picture = Image.new("RGB", (width, height), PAPER)
    draw = ImageDraw.Draw(picture)
    for row in range(8):
        top = 30 + row * 44
        if row == 3:
            draw.rectangle((20, top, width - 20, top + 44), fill=(219, 234, 254))
        draw.line((20, top, width - 20, top), fill=LINE, width=2)
        for column in range(4):
            left = 40 + column * (width - 80) // 4
            draw.rectangle((left, top + 16, left + 70, top + 26), fill=INK if row == 0 else LINE)
    return picture


def jpeg(picture: Image.Image, exif: bytes | None = None) -> bytes:
    out = io.BytesIO()
    if exif is None:
        picture.save(out, "JPEG", quality=85)
    else:
        picture.save(out, "JPEG", quality=85, exif=exif)
    return out.getvalue()


def png(picture: Image.Image, **options: object) -> bytes:
    out = io.BytesIO()
    picture.save(out, "PNG", **options)
    return out.getvalue()


def exif_with(orientation: int | None = None, gps: bool = False) -> bytes:
    exif = Image.Exif()
    if orientation is not None:
        exif[0x0112] = orientation
    if gps:
        # A made-up place in the sea off the coast, so the file carries where it was "taken".
        exif[0x8825] = {1: "N", 2: (0.0, 0.0, 1.0), 3: "E", 4: (0.0, 0.0, 1.0)}
    exif[0x0131] = "lonely-chart fixture"
    return exif.tobytes()


def chunk(kind: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


def main(repository: Path) -> None:
    valid = repository / "tests/fixtures/valid/137-hook-opens-an-image/screens"
    invalid = repository / "tests/fixtures/invalid/138-image-refused-or-cleaned/screens"
    valid.mkdir(parents=True, exist_ok=True)
    invalid.mkdir(parents=True, exist_ok=True)

    (valid / "refund-form.png").write_bytes(png(form(800, 520, 4)))
    (valid / "receipt.jpg").write_bytes(jpeg(receipt(560, 420)))
    out = io.BytesIO()
    ledger(720, 400).save(out, "WEBP", lossless=True)
    (valid / "ledger.webp").write_bytes(out.getvalue())

    # A drawing, which enters a story as an asset of a set.
    (invalid / "diagram.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>\n'
    )
    # An animated PNG of two frames.
    frames = [form(320, 200, 1), receipt(320, 200)]
    (invalid / "moving.png").write_bytes(png(frames[0], save_all=True, append_images=frames[1:], duration=500))
    # A JPEG saved turned: its EXIF orientation 6 asks a viewer to turn it a quarter.
    (invalid / "turned.jpg").write_bytes(jpeg(receipt(420, 560), exif_with(orientation=6)))
    # A JPEG under the name of a PNG.
    (invalid / "named.png").write_bytes(jpeg(receipt(280, 210)))
    # A PNG whose header declares 30,000 by 30,000 pixels, with a tiny body: written by hand,
    # never decoded, as a hostile file would be.
    huge = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 30000, 30000, 8, 2, 0, 0, 0))
    huge += chunk(b"IDAT", zlib.compress(b"\x00" * 64)) + chunk(b"IEND", b"")
    (invalid / "huge.png").write_bytes(huge)
    # A JPEG that carries where it was taken, and a PNG with a text chunk: both are cleaned.
    (invalid / "located.jpg").write_bytes(jpeg(form(400, 300, 2), exif_with(gps=True)))
    (invalid / "described.png").write_bytes(png(ledger(360, 200), pnginfo=described()))


def described():  # noqa: ANN201
    from PIL import PngImagePlugin

    info = PngImagePlugin.PngInfo()
    info.add_text("Author", "lonely-chart fixture")
    return info


if __name__ == "__main__":
    main(Path(sys.argv[1]))
