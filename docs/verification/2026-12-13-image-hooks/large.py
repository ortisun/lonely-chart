"""Write a document at the limit of the bytes of pictures: a canvas of 8 boxes, each with a
hook that shows a PNG of 4,096 by 512 pixels whose image data has 2,000,000 bytes, so the
plan's pictures hold 16,000,456 bytes of the 16,777,216 allowed, and a story that opens each.

Run: python3 -I large.py <folder>; the checker reads the header and the chunks, never the
pixels, so the image data is zeros."""

import pathlib
import struct
import sys
import zlib

COUNT = 8


def png(width: int, height: int, filler: int) -> bytes:
    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    header = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", bytes(filler)) + chunk(b"IEND", b"")


folder = pathlib.Path(sys.argv[1])
(folder / "shots").mkdir(parents=True, exist_ok=True)
lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">',
    '  <document id="many-pictures" title="Eight large pictures" language="en"/>',
    "  <model>",
    "    <entities>",
]
lines += [f'      <entity id="box-{i}" title="Box {i}"/>' for i in range(COUNT)]
lines += ["    </entities>", "  </model>", "  <views>", '    <canvas id="overview" size="1920, 1080">', "      <appearances>"]
lines += [f'        <appearance entity="box-{i}" shape="rectangle" at="{80 + i * 220}, 480" size="200, 96"/>' for i in range(COUNT)]
lines += ["      </appearances>", "      <hooks>"]
for i in range(COUNT):
    (folder / "shots" / f"shot-{i}.png").write_bytes(png(4096, 512, 2_000_000))
    lines.append(f'        <hook on="box-{i}" image="shots/shot-{i}.png" caption="Screen {i}"/>')
lines += ["      </hooks>", "    </canvas>", "  </views>", "  <stories>", '    <story id="main" audience="anyone">',
          "      <objectives>",
          '        <objective id="see-them"><statement>See each screen.</statement></objective>',
          "      </objectives>", "      <scenes>"]
for i in range(COUNT):
    view = ' view="overview"' if i == 0 else ""
    reveal = '<reveal target="' + " ".join(f"box-{j}" for j in range(COUNT)) + '"/>' if i == 0 else ""
    lines.append(f'        <scene id="screen-{i}"{view} covers="see-them"><actions>{reveal}<open hook="box-{i}"/></actions></scene>')
lines += ["      </scenes>", "    </story>", "  </stories>", "</lcl>", ""]
(folder / "document.lcl.xml").write_text("\n".join(lines), encoding="utf-8")
