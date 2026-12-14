"""Write a document at the limit of hooks: an overview canvas of 64 boxes, each with a hook,
32 opening a view beside and 32 diving into one, and a story of 64 scenes that opens each
hook in turn and closes it, rising back after each dive."""

import pathlib

HOOKS = 64
lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">',
    '  <document id="many-hooks" title="Sixty-four hooks" language="en"/>',
    "  <model>",
    "    <entities>",
]
for i in range(HOOKS):
    lines.append(f'      <entity id="box-{i}" title="Box {i}"/>')
    lines.append(f'      <entity id="inside-{i}" title="Inside {i}"/>')
lines += ["    </entities>", "  </model>", "  <views>", '    <canvas id="overview" size="1920, 1080">', "      <appearances>"]
for i in range(HOOKS):
    x, y = 40 + (i % 8) * 232, 40 + (i // 8) * 128
    lines.append(f'        <appearance entity="box-{i}" shape="rectangle" at="{x}, {y}" size="200, 96"/>')
lines += ["      </appearances>", "      <hooks>"]
for i in range(HOOKS):
    kind = "view" if i % 2 == 0 else "dive"
    caption = f' caption="Inside box {i}"' if kind == "view" else ""
    lines.append(f'        <hook on="box-{i}" {kind}="detail-{i}"{caption}/>')
lines += ["      </hooks>", "    </canvas>"]
for i in range(HOOKS):
    lines += [
        f'    <canvas id="detail-{i}" size="1920, 1080">',
        "      <appearances>",
        f'        <appearance entity="inside-{i}" shape="rectangle" at="560, 340" size="800, 400"/>',
        "      </appearances>",
        "    </canvas>",
    ]
lines += ["  </views>", "  <stories>", '    <story id="main" audience="anyone">', "      <objectives>",
          '        <objective id="see-them"><statement>See what each box holds.</statement></objective>',
          "      </objectives>", "      <scenes>"]
for i in range(HOOKS):
    view = ' view="overview"' if i == 0 else ""
    reveal = f'<reveal target="box-{i}"/>'
    inside = f'<reveal target="inside-{i}"/>' if i % 2 else ""
    lines.append(f'        <scene id="scene-{i}"{view} covers="see-them"><actions>{reveal}<open hook="box-{i}"/>{inside}<close/></actions></scene>')
lines += ["      </scenes>", "    </story>", "  </stories>", "</lcl>", ""]
pathlib.Path("many-hooks.lcl.xml").write_text("\n".join(lines))
