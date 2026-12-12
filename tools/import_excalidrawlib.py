"""Import an Excalidraw library (``.excalidrawlib``) as a new asset set of ``libraries/assets/``.

Each item of the library becomes one SVG that ``tools/check_content.py`` accepts: shapes drawn
clean in ``currentColor``, scaled so the longer side of the drawing is 120 units. What an asset
cannot hold is dropped and reported, never copied: text, images, frames, links, colors and the
hand-drawn wobble. An item with nothing left to draw, or past a limit, is refused, and a file
that is broken or past a limit of the whole file is refused before anything is written
(design 24, decision record 30).

    uv run --with ruamel.yaml python tools/import_excalidrawlib.py <file> --set <folder> \\
        --license CC0-1.0 [--author <who>] [--source <where>] [--tag <word>]... \\
        [--license-file <the license's text>]

The conversion is pure: :func:`read_library` turns bytes into items, :func:`convert` turns one
item into the text of an SVG and its findings, and :func:`import_library` writes the folder.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import re
import shutil
import stat
import sys
import tempfile
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import check_content  # noqa: E402  (the rules an asset must meet live there)

ROOT = check_content.ROOT

# The limits of a file. Past one of them the file is broken or hostile, so it is refused whole:
# a partial import would hide that.
FILE_BYTES = 4 * 1024 * 1024
DEPTH = 32
ITEMS = 500
ELEMENTS_IN_FILE = 20_000
STRING_BYTES = 64 * 1024

# The limits of an item. Past one of them the item is refused and the others are kept.
ELEMENTS_IN_ITEM = 1_000
POINTS_IN_ELEMENT = 5_000
POINTS_IN_ITEM = 20_000
MAGNITUDE = 1e6

# The drawing: the longer side of the viewBox is SIDE units, with MARGIN units around the
# drawing, as the shapes of `libraries/assets/shapes` are drawn.
SIDE = 120
MARGIN = 2
STROKE = 2
TINT = 0.15
DASHED = "8 8"
DOTTED = "0 6"
LONGEST_ID = 48
LONGEST_TITLE = 120
HEAD = 15  # the longest side of an arrowhead, in units of the library, at most half its segment

DRAWN = ("rectangle", "ellipse", "diamond", "line", "arrow", "freedraw")
DROPPED = ("text", "image", "frame", "magicframe", "embeddable", "iframe")
HEADS = ("arrow", "bar", "triangle", "triangle_outline", "dot", "circle", "circle_outline",
         "diamond", "diamond_outline")
# Words of a name too common to find an asset by.
STOP_WORDS = {"and", "the", "of", "with", "for", "to", "in", "on", "an", "or", "item"}
RESERVED = {"con", "prn", "aux", "nul", *(f"com{n}" for n in range(1, 10)),
            *(f"lpt{n}" for n in range(1, 10))}
# Characters that hide or reorder text: controls, and the marks of direction.
HIDDEN = re.compile("[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]")


class Refusal(Exception):
    """A file that is not imported, with the reason, in words that finish "refused: "."""


@dataclass
class Item:
    """One item of a library: its name as written, and its elements."""

    name: str
    elements: list


@dataclass
class Converted:
    """What one item became: the SVG text, or the reason it was refused, and what changed."""

    svg: str | None
    refused: str | None
    findings: list[str] = field(default_factory=list)
    counts: dict[str, int] = field(default_factory=dict)
    view_box: str = ""


# Reading the file.

def _no_duplicates(pairs: list[tuple[str, object]]) -> dict:
    found: dict = {}
    for key, value in pairs:
        if key in found:
            raise Refusal(f"the key `{_shown(key)}` appears twice in one object")
        found[key] = value
    return found


def _no_constant(name: str) -> object:
    raise Refusal(f"it holds `{name}`, which is not a JSON number")


def _walk(value: object) -> None:
    """Refuse a value nested deeper than DEPTH or holding a string longer than STRING_BYTES."""
    stack = [(value, 1)]
    while stack:
        current, depth = stack.pop()
        if depth > DEPTH:
            raise Refusal(f"it is nested deeper than {DEPTH} levels")
        if isinstance(current, str):
            if len(current.encode("utf-8")) > STRING_BYTES:
                raise Refusal(f"it holds a string of more than {STRING_BYTES} bytes")
        elif isinstance(current, dict):
            for key, inner in current.items():
                stack.append((key, depth + 1))
                stack.append((inner, depth + 1))
        elif isinstance(current, list):
            stack.extend((inner, depth + 1) for inner in current)


def read_file(path: Path) -> bytes:
    """The bytes of a library file: a regular file, not a link, of at most FILE_BYTES."""
    try:
        status = path.lstat()
    except OSError as error:
        raise Refusal(f"it cannot be read: {error.strerror}") from error
    if stat.S_ISLNK(status.st_mode):
        raise Refusal("it is a symbolic link; give the file it points to")
    if not stat.S_ISREG(status.st_mode):
        raise Refusal("it is not a regular file")
    with path.open("rb") as file:
        data = file.read(FILE_BYTES + 1)
    if len(data) > FILE_BYTES:
        raise Refusal(f"it has more than the {FILE_BYTES} bytes a library may have")
    return data


def read_library(data: bytes) -> tuple[int, list[Item]]:
    """The version and the items of a library, or :class:`Refusal` for a file not imported.

    >>> version, items = read_library(b'{"type": "excalidrawlib", "version": 2, '
    ...     b'"libraryItems": [{"name": "Box", "elements": []}]}')
    >>> version, items[0].name
    (2, 'Box')
    """
    if len(data) > FILE_BYTES:
        raise Refusal(f"it has more than the {FILE_BYTES} bytes a library may have")
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as error:
        raise Refusal(f"it is not UTF-8 from byte {error.start} on") from error
    try:
        value = json.loads(text, object_pairs_hook=_no_duplicates, parse_constant=_no_constant)
    except RecursionError as error:
        raise Refusal(f"it is nested deeper than {DEPTH} levels") from error
    except json.JSONDecodeError as error:
        raise Refusal(f"it is not JSON: {error.msg} at line {error.lineno}, column {error.colno}") from error
    _walk(value)
    if not isinstance(value, dict) or value.get("type") != "excalidrawlib":
        raise Refusal('it is not an Excalidraw library: its `type` is not "excalidrawlib"')
    version = value.get("version")
    if version == 2:
        raw = value.get("libraryItems")
        if not isinstance(raw, list):
            raise Refusal("a library of version 2 has a list `libraryItems`")
        items = []
        for index, entry in enumerate(raw, 1):
            if not isinstance(entry, dict) or not isinstance(entry.get("elements"), list):
                raise Refusal(f"item {index} is not an object with a list `elements`")
            name = entry.get("name")
            items.append(Item(name if isinstance(name, str) else "", entry["elements"]))
    elif version == 1:
        raw = value.get("library")
        if not isinstance(raw, list) or not all(isinstance(entry, list) for entry in raw):
            raise Refusal("a library of version 1 has a list `library` of lists of elements")
        items = [Item("", entry) for entry in raw]
    else:
        raise Refusal(f"its `version` is {_shown(json.dumps(version))}; the versions read are 1 and 2")
    if len(items) > ITEMS:
        raise Refusal(f"it has {len(items)} items, more than the {ITEMS} a library may have")
    total = sum(len(item.elements) for item in items)
    if total > ELEMENTS_IN_FILE:
        raise Refusal(f"it has {total} elements, more than the {ELEMENTS_IN_FILE} a library may have")
    if not items:
        raise Refusal("it has no item")
    return version, items


# Names.

def _shown(text: str, longest: int = 40) -> str:
    """Text taken from the file, safe to print: hidden characters removed, cut short."""
    clean = HIDDEN.sub("", text).replace("`", "'")
    return clean if len(clean) <= longest else clean[: longest - 1] + "…"


def title_of(name: str, index: int) -> str:
    """The title of an item: its name without hidden characters, or ``Item <n>``."""
    title = " ".join(HIDDEN.sub(" ", name).split())
    if len(title) > LONGEST_TITLE:
        title = title[:LONGEST_TITLE].rsplit(" ", 1)[0] or title[:LONGEST_TITLE]
    return title or f"Item {index}"


def slug_of(name: str, index: int) -> str:
    """An identifier made from a name, folded to ASCII.

    >>> slug_of("Server rack (2U)", 1), slug_of("Café", 2), slug_of("", 3), slug_of("NUL", 4)
    ('server-rack-2u', 'cafe', 'item-3', 'nul-asset')
    """
    folded = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    words = re.findall(r"[a-z0-9]+", folded.lower())
    slug = "-".join(words)
    if len(slug) > LONGEST_ID:
        slug = slug[:LONGEST_ID].rsplit("-", 1)[0]
    if not slug:
        return f"item-{index}"
    if not slug[0].isalpha():
        slug = f"item-{slug}"[:LONGEST_ID].rstrip("-")
    if slug in RESERVED:
        slug = f"{slug}-asset"
    return slug


def tags_of(slug: str, extra: list[str]) -> list[str]:
    """The words a search finds an asset by: the words of its id, then the extra tags."""
    tags: list[str] = []
    for word in [*slug.split("-"), *extra]:
        fits = check_content.TAG.match(word) and len(word) > 1 and not word.isdigit()
        if fits and word not in STOP_WORDS and word not in tags:
            tags.append(word)
    return tags or ["drawing"]


# Geometry. Every shape becomes a path in the coordinates of the library, its rotation baked in,
# with the points that bound it; scaling and the move to the origin come once the item is known.

@dataclass
class Mark:
    """One path of an asset: its commands, the points that bound it and how it is painted."""

    commands: list[tuple]
    bounds: list[tuple[float, float]]
    fill: str = "none"  # none, solid (filled in currentColor) or tint (a pale fill under it)
    dash: str | None = None
    opacity: float = 1.0
    stroke: bool = True


def _rotate(point: tuple[float, float], center: tuple[float, float], angle: float) -> tuple[float, float]:
    if angle == 0:
        return point
    x, y = point[0] - center[0], point[1] - center[1]
    cos, sin = math.cos(angle), math.sin(angle)
    return center[0] + x * cos - y * sin, center[1] + x * sin + y * cos


def _number(element: dict, key: str, default: float | None = None) -> float:
    value = element.get(key, default)
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"its `{key}` is not a number")
    if not math.isfinite(value) or abs(value) > MAGNITUDE:
        raise ValueError(f"its `{key}` is {value!r}, beyond the {MAGNITUDE:g} a coordinate may reach")
    return float(value)


def _points(element: dict) -> list[tuple[float, float]]:
    raw = element.get("points")
    if not isinstance(raw, list) or not raw:
        raise ValueError("it has no list `points`")
    if len(raw) > POINTS_IN_ELEMENT:
        raise ValueError(f"it has {len(raw)} points, more than the {POINTS_IN_ELEMENT} an element may have")
    points = []
    for point in raw:
        if not isinstance(point, list) or len(point) < 2:
            raise ValueError("a point is not a pair of numbers")
        points.append((_number({"x": point[0]}, "x"), _number({"y": point[1]}, "y")))
    return points


def _rectangle(x: float, y: float, w: float, h: float, angle: float, rounded: bool) -> tuple[list, list]:
    center = (x + w / 2, y + h / 2)
    corners = [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]
    bounds = [_rotate(corner, center, angle) for corner in corners]
    radius = min(32.0, 0.25 * min(w, h)) if rounded else 0.0
    if radius <= 0:
        return [("M", bounds[0]), ("L", bounds[1]), ("L", bounds[2]), ("L", bounds[3]), ("Z",)], bounds
    r = radius
    path = [(x + r, y), (x + w - r, y), (x + w, y + r), (x + w, y + h - r), (x + w - r, y + h),
            (x + r, y + h), (x, y + h - r), (x, y + r)]
    p = [_rotate(point, center, angle) for point in path]
    commands = [("M", p[0]), ("L", p[1]), ("A", r, r, p[2]), ("L", p[3]), ("A", r, r, p[4]),
                ("L", p[5]), ("A", r, r, p[6]), ("L", p[7]), ("A", r, r, p[0]), ("Z",)]
    return commands, bounds


def _ellipse(x: float, y: float, w: float, h: float, angle: float) -> tuple[list, list]:
    a, b = w / 2, h / 2
    center = (x + a, y + b)
    left = _rotate((x, center[1]), center, angle)
    right = _rotate((x + w, center[1]), center, angle)
    half_x = math.sqrt((a * math.cos(angle)) ** 2 + (b * math.sin(angle)) ** 2)
    half_y = math.sqrt((a * math.sin(angle)) ** 2 + (b * math.cos(angle)) ** 2)
    bounds = [(center[0] - half_x, center[1] - half_y), (center[0] + half_x, center[1] + half_y)]
    degrees = math.degrees(angle)
    commands = [("M", left), ("E", a, b, degrees, right), ("E", a, b, degrees, left), ("Z",)]
    return commands, bounds


def _curve(points: list[tuple[float, float]], closed: bool) -> list[tuple]:
    """A smooth path through the points, as Excalidraw draws a rounded line (Catmull-Rom)."""
    commands: list[tuple] = [("M", points[0])]
    count = len(points)
    for index in range(count - 1):
        before = points[index - 1] if index > 0 else (points[-2] if closed else points[index])
        after = points[index + 2] if index + 2 < count else (points[1] if closed else points[index + 1])
        start, end = points[index], points[index + 1]
        first = (start[0] + (end[0] - before[0]) / 6, start[1] + (end[1] - before[1]) / 6)
        second = (end[0] - (after[0] - start[0]) / 6, end[1] - (after[1] - start[1]) / 6)
        commands.append(("C", first, second, end))
    if closed:
        commands.append(("Z",))
    return commands


def _simplify(points: list[tuple[float, float]], tolerance: float = 0.5) -> list[tuple[float, float]]:
    """The points of a hand-drawn line with those that change its course by less than the
    tolerance removed (Ramer, Douglas and Peucker), iteratively so a long line cannot recurse."""
    if len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        first, last = stack.pop()
        (x1, y1), (x2, y2) = points[first], points[last]
        length = math.hypot(x2 - x1, y2 - y1)
        farthest, distance = None, tolerance
        for index in range(first + 1, last):
            x, y = points[index]
            if length == 0:
                away = math.hypot(x - x1, y - y1)
            else:
                away = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / length
            if away > distance:
                farthest, distance = index, away
        if farthest is not None:
            keep[farthest] = True
            stack.extend([(first, farthest), (farthest, last)])
    return [point for point, kept in zip(points, keep) if kept]


def _head(kind: str, tip: tuple[float, float], back: tuple[float, float], segment: float) -> list[Mark]:
    """The marks of an arrowhead at ``tip``, pointing away from ``back``."""
    size = min(HEAD, segment / 2)
    if size <= 0:
        return []
    dx, dy = tip[0] - back[0], tip[1] - back[1]
    length = math.hypot(dx, dy) or 1.0
    ux, uy = dx / length, dy / length
    nx, ny = -uy, ux
    base = (tip[0] - ux * size, tip[1] - uy * size)
    side = size * 0.5
    left = (base[0] + nx * side, base[1] + ny * side)
    right = (base[0] - nx * side, base[1] - ny * side)
    if kind == "arrow":
        return [Mark([("M", left), ("L", tip), ("L", right)], [left, tip, right])]
    if kind == "bar":
        a = (tip[0] + nx * side, tip[1] + ny * side)
        b = (tip[0] - nx * side, tip[1] - ny * side)
        return [Mark([("M", a), ("L", b)], [a, b])]
    filled = "none" if kind.endswith("_outline") else "solid"
    if kind.startswith("triangle"):
        return [Mark([("M", tip), ("L", left), ("L", right), ("Z",)], [tip, left, right], fill=filled)]
    if kind.startswith("diamond"):
        middle = (tip[0] - ux * size / 2, tip[1] - uy * size / 2)
        top = (middle[0] + nx * side * 0.8, middle[1] + ny * side * 0.8)
        bottom = (middle[0] - nx * side * 0.8, middle[1] - ny * side * 0.8)
        return [Mark([("M", tip), ("L", top), ("L", base), ("L", bottom), ("Z",)],
                     [tip, top, base, bottom], fill=filled)]
    # dot, circle and circle_outline: a circle whose far side touches the tip.
    radius = size / 3
    center = (tip[0] - ux * radius, tip[1] - uy * radius)
    west = (center[0] - radius, center[1])
    east = (center[0] + radius, center[1])
    fill = "none" if kind == "circle_outline" else "solid"
    return [Mark([("M", west), ("E", radius, radius, 0.0, east), ("E", radius, radius, 0.0, west), ("Z",)],
                 [(center[0] - radius, center[1] - radius), (center[0] + radius, center[1] + radius)], fill=fill)]


def _marks_of(element: dict, report: list[str]) -> list[Mark]:
    """The marks of one drawn element. Raises ValueError for a value it cannot draw."""
    kind = element["type"]
    x, y = _number(element, "x"), _number(element, "y")
    angle = _number(element, "angle", 0)
    roundness = element.get("roundness")
    rounded = isinstance(roundness, dict) and roundness.get("type") in (1, 2, 3)
    if kind in ("rectangle", "ellipse", "diamond"):
        w, h = _number(element, "width", 0), _number(element, "height", 0)
        if kind == "rectangle":
            commands, bounds = _rectangle(x, y, w, h, angle, rounded)
        elif kind == "ellipse":
            commands, bounds = _ellipse(x, y, w, h, angle)
        else:
            center = (x + w / 2, y + h / 2)
            corners = [(x + w / 2, y), (x + w, y + h / 2), (x + w / 2, y + h), (x, y + h / 2)]
            bounds = [_rotate(corner, center, angle) for corner in corners]
            commands = [("M", bounds[0]), ("L", bounds[1]), ("L", bounds[2]), ("L", bounds[3]), ("Z",)]
        return [Mark(commands, bounds)]
    points = _points(element)
    absolute = [(x + px, y + py) for px, py in points]
    if angle:
        xs, ys = [p[0] for p in absolute], [p[1] for p in absolute]
        center = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)
        absolute = [_rotate(point, center, angle) for point in absolute]
    if kind == "freedraw":
        absolute = _simplify(absolute)
        if len(absolute) == 1:
            absolute = absolute * 2
        commands = [("M", absolute[0]), *(("L", point) for point in absolute[1:])]
        return [Mark(commands, absolute)]
    closed = len(absolute) > 2 and absolute[0] == absolute[-1]
    if rounded and len(absolute) > 2:
        commands = _curve(absolute[:-1] + [absolute[0]] if closed else absolute, closed)
    else:
        commands: list[tuple] = [("M", absolute[0]), *(("L", point) for point in absolute[1:])]
        if closed:
            commands.append(("Z",))
    marks = [Mark(commands, absolute)]
    if kind == "arrow" and len(absolute) >= 2:
        for end, tip, back in (("endArrowhead", absolute[-1], absolute[-2]),
                               ("startArrowhead", absolute[0], absolute[1])):
            head = element.get(end)
            if head is None:
                continue
            if head not in HEADS:
                report.append(f"the arrowhead `{_shown(str(head))}` is not drawn")
                continue
            segment = math.hypot(tip[0] - back[0], tip[1] - back[1])
            marks.extend(_head(head, tip, back, segment))
    return marks


def _format(value: float) -> str:
    """A coordinate with one decimal, no trailing zero and never ``-0``."""
    text = f"{round(value, 1):.1f}".rstrip("0").rstrip(".")
    return "0" if text in ("-0", "") else text


def _path_data(commands: list[tuple], move: tuple[float, float], scale: float) -> str:
    def point(p: tuple[float, float]) -> str:
        return f"{_format((p[0] - move[0]) * scale)} {_format((p[1] - move[1]) * scale)}"

    parts = []
    for command in commands:
        letter = command[0]
        if letter in ("M", "L"):
            parts.append(f"{letter}{point(command[1])}")
        elif letter == "C":
            parts.append(f"C{point(command[1])} {point(command[2])} {point(command[3])}")
        elif letter == "A":  # a quarter of a circle, turning the way the rectangle goes
            r = _format(command[1] * scale)
            parts.append(f"A{r} {r} 0 0 1 {point(command[3])}")
        elif letter == "E":  # half an ellipse
            rx, ry = _format(command[1] * scale), _format(command[2] * scale)
            parts.append(f"A{rx} {ry} {_format(command[3])} 1 1 {point(command[4])}")
        else:
            parts.append("Z")
    return "".join(parts)


def convert(item: Item) -> Converted:
    """The SVG of one item, or the reason it is refused, with what changed on the way.

    >>> box = {"type": "rectangle", "x": 10, "y": 20, "width": 100, "height": 50}
    >>> converted = convert(Item("Box", [box]))
    >>> converted.view_box, converted.refused
    ('0 0 120 62', None)
    """
    elements = item.elements
    if len(elements) > ELEMENTS_IN_ITEM:
        return Converted(None, f"it has {len(elements)} elements, more than the {ELEMENTS_IN_ITEM} an item may have")
    findings: list[str] = []
    counts: dict[str, int] = {}
    marks: list[Mark] = []
    colors: set[str] = set()
    widths: set[float] = set()
    rough = deleted = links = 0
    points = 0
    for number, element in enumerate(elements, 1):
        if not isinstance(element, dict) or not isinstance(element.get("type"), str):
            return Converted(None, f"element {number} is not an object with a `type`")
        kind = element["type"]
        counts[kind] = counts.get(kind, 0) + 1
        if element.get("isDeleted") is True:
            deleted += 1
            continue
        if isinstance(element.get("link"), str) and element["link"]:
            links += 1
        if kind == "text":
            text = element.get("text")
            words = text if isinstance(text, str) else ""
            findings.append(f'the text "{_shown(" ".join(words.split()))}" is dropped; an asset holds only shapes')
            continue
        if kind not in DRAWN:
            reason = "an asset loads no file" if kind == "image" else (
                "its elements are kept" if kind in ("frame", "magicframe") else "it is not a shape the importer draws")
            findings.append(f"the element `{_shown(kind)}` is dropped: {reason}")
            continue
        opacity = element.get("opacity", 100)
        if isinstance(opacity, (int, float)) and not isinstance(opacity, bool) and math.isfinite(opacity):
            opacity = max(0.0, min(100.0, float(opacity))) / 100
        else:
            opacity = 1.0
        opacity = round(opacity * 20) / 20
        if opacity == 0:
            findings.append(f"a `{kind}` with no opacity is dropped")
            continue
        raw_points = element.get("points")
        points += len(raw_points) if isinstance(raw_points, list) else 4
        if points > POINTS_IN_ITEM:
            return Converted(None, f"it has more than the {POINTS_IN_ITEM} points an item may have")
        try:
            report: list[str] = []
            element_marks = _marks_of(element, report)
        except ValueError as error:
            return Converted(None, f"element {number}, a `{_shown(kind)}`: {error}")
        findings.extend(report)
        stroke_color = element.get("strokeColor")
        background = element.get("backgroundColor")
        if isinstance(stroke_color, str):
            colors.add(stroke_color.lower())
        width = element.get("strokeWidth")
        if isinstance(width, (int, float)) and not isinstance(width, bool):
            widths.add(float(width))
        roughness = element.get("roughness")
        if isinstance(roughness, (int, float)) and roughness > 0:
            rough += 1
        style = element.get("strokeStyle")
        dash = DASHED if style == "dashed" else DOTTED if style == "dotted" else None
        filled = (isinstance(background, str) and background.lower() not in ("transparent", "")
                  and kind in ("rectangle", "ellipse", "diamond", "line", "arrow")
                  and (kind not in ("line", "arrow") or element_marks[0].commands[-1] == ("Z",)))
        main = element_marks[0]
        if filled:
            same = isinstance(stroke_color, str) and str(background).lower() == stroke_color.lower()
            if same and element.get("fillStyle", "solid") == "solid":
                main.fill = "solid"
            else:
                marks.append(Mark(main.commands, main.bounds, fill="tint", opacity=opacity, stroke=False))
                if element.get("fillStyle") not in (None, "solid"):
                    findings.append(f"the {element['fillStyle']} fill of a `{kind}` is drawn as a pale fill")
        for mark in element_marks:
            mark.opacity = opacity
            mark.dash = dash if mark is main else None
            marks.append(mark)
    if deleted:
        findings.append(f"{deleted} deleted element{'s are' if deleted > 1 else ' is'} left out")
    if links:
        findings.append(f"{links} link{'s are' if links > 1 else ' is'} dropped")
    if rough:
        findings.append("the hand-drawn strokes are drawn clean")
    if len(colors) > 1:
        findings.append(f"its {len(colors)} colors become one, the theme's; say in the story what they told apart")
    if len(widths) > 1:
        findings.append(f"its {len(widths)} widths of stroke become one, of {STROKE}")
    if not marks:
        return Converted(None, "nothing is left to draw", findings, counts)
    xs = [point[0] for mark in marks for point in mark.bounds]
    ys = [point[1] for mark in marks for point in mark.bounds]
    width, height = max(xs) - min(xs), max(ys) - min(ys)
    longest = max(width, height)
    if longest <= 0:
        return Converted(None, "its drawing has no size", findings, counts)
    scale = (SIDE - 2 * MARGIN) / longest
    move = (min(xs) - MARGIN / scale, min(ys) - MARGIN / scale)
    view_w = math.ceil(round(width * scale + 2 * MARGIN, 3))
    view_h = math.ceil(round(height * scale + 2 * MARGIN, 3))
    view_box = f"0 0 {view_w} {view_h}"
    lines = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box}" fill="none" '
        f'stroke="currentColor" stroke-width="{STROKE}" stroke-linecap="round" stroke-linejoin="round">'
    ]
    for mark in marks:
        attributes = [f'd="{_path_data(mark.commands, move, scale)}"']
        if mark.fill == "tint":
            attributes += ['fill="currentColor"', 'stroke="none"', f'opacity="{_format_opacity(TINT * mark.opacity)}"']
        else:
            if mark.fill == "solid":
                attributes.append('fill="currentColor"')
            if mark.dash:
                attributes.append(f'stroke-dasharray="{mark.dash}"')
            if mark.opacity < 1:
                attributes.append(f'opacity="{_format_opacity(mark.opacity)}"')
            attributes.append('vector-effect="non-scaling-stroke"')
        lines.append(f"  <path {' '.join(attributes)}/>")
    lines.append("</svg>")
    svg = "\n".join(lines) + "\n"
    size = len(svg.encode("utf-8"))
    if size > check_content.LARGEST:
        return Converted(None, f"its SVG has {size} bytes, more than the {check_content.LARGEST} an asset may have",
                         findings, counts)
    return Converted(svg, None, findings, counts, view_box)


def _format_opacity(value: float) -> str:
    return f"{value:.3f}".rstrip("0").rstrip(".")


# Writing the set.

@dataclass
class Options:
    """What the maintainer gives on the command line."""

    folder: str
    license: str
    author: str | None = None
    source: str | None = None
    attribution: str | None = None
    tags: list[str] = field(default_factory=list)
    strict: bool = False
    license_file: Path | None = None


@dataclass
class Result:
    """What an import did: the lines of its report, the JSON of its report, and success."""

    lines: list[str]
    report: dict
    written: bool


def _yaml_text(manifest: dict) -> str:
    from io import StringIO

    from ruamel.yaml import YAML
    from ruamel.yaml.comments import CommentedMap, CommentedSeq

    document = CommentedMap()
    for key in ("set", "version", "license"):
        document[key] = manifest[key]
    entries = CommentedSeq()
    for asset in manifest["assets"]:
        entry = CommentedMap()
        for key, value in asset.items():
            if key == "tags":
                tags = CommentedSeq(value)
                tags.fa.set_flow_style()
                entry[key] = tags
            else:
                entry[key] = value
        entries.append(entry)
    document["assets"] = entries
    writer = YAML()
    writer.width = 4096
    writer.indent(mapping=2, sequence=4, offset=2)
    stream = StringIO()
    writer.dump(document, stream)
    return stream.getvalue()


def _cell(text: str) -> str:
    """Text for a cell of a Markdown table: no markup, no break of the table."""
    escaped = text.replace("\\", "\\\\")
    for character in "|*_`[]<>#":
        escaped = escaped.replace(character, "\\" + character)
    return escaped


def _readme(options: Options, library_name: str, digest: str, rows: list[dict], refused: list[dict]) -> str:
    lines = [
        f"# lonely-chart/{options.folder}",
        "",
        f"Imported from the Excalidraw library `{_cell(library_name)}` by `tools/import_excalidrawlib.py`,",
        f"whose sha256 is `{digest}`.",
        "",
        "Each item is drawn clean in the theme's color, and what an asset cannot hold was dropped,",
        "as the table says. To change the drawings, import the library again into a new folder.",
        "",
        f"License: {options.license}." + (f" Source: {_cell(options.source)}." if options.source else "")
        + (f" Author: {_cell(options.author)}." if options.author else ""),
        "",
        "## What the import changed",
        "",
        "| Asset | Item | What changed |",
        "|---|---|---|",
    ]
    for row in rows:
        changed = "; ".join(row["findings"]) or "Nothing"
        changed = changed[0].upper() + changed[1:]
        lines.append(f"| `{row['id']}` | {_cell(row['name'] or row['title'])} | {_cell(changed)} |")
    if refused:
        lines += ["", "## Items not imported", "", "| Item | Why |", "|---|---|"]
        for row in refused:
            lines.append(f"| {row['index']}. {_cell(row['title'])} | {_cell(row['refused'])} |")
    lines += ["", "## Versions", "", "| Version | What changed |", "|---|---|",
              f"| 0.1.0 | Imported, {len(rows)} assets. |", ""]
    return "\n".join(lines)


def import_library(path: Path, root: Path, options: Options) -> Result:
    """Import the library at ``path`` as the set ``root/<folder>``. Nothing is written when the
    file is refused, when no item is imported, or, with ``strict``, when one item is refused."""
    name = path.name
    lines: list[str] = []
    allowed = check_content.allowed_licenses(ROOT / "deny.toml")
    problems = []
    if not check_content.IDENTIFIER.match(options.folder):
        problems.append(f"the set `{_shown(options.folder)}` is not lowercase words joined by `-`")
    if options.license not in allowed:
        problems.append(f"the license `{_shown(options.license)}` is not allowed (decision record 9)")
    elif options.license != "CC0-1.0" or options.source:
        if not options.source or not options.author:
            problems.append(f"an asset under {_shown(options.license)} comes from outside: give --source and --author")
    if options.license == "CC-BY-4.0" and not options.attribution:
        problems.append("an asset under CC-BY-4.0 needs --attribution, the text a story that uses it must show")
    if options.license in allowed and options.license not in check_content.NO_TEXT_LICENSES:
        if options.license_file is None or not options.license_file.is_file():
            problems.append(f"an asset under {_shown(options.license)} travels with the text of its license: "
                            "give --license-file, the library's license as its author wrote it")
    bad_tags = [tag for tag in options.tags if not check_content.TAG.match(tag)]
    if bad_tags:
        problems.append(f"the tag `{_shown(bad_tags[0])}` is not lowercase words joined by `-`")
    target = root / options.folder
    if os.path.lexists(target):
        problems.append(f"the folder `{_shown(options.folder)}` already exists; import into a new set")
    if problems:
        return Result([f"{name}: not imported: {problem}." for problem in problems], {}, False)
    try:
        data = read_file(path)
        version, items = read_library(data)
    except Refusal as refusal:
        return Result([f"{name}: refused: {refusal}."], {}, False)
    digest = hashlib.sha256(data).hexdigest()
    rows: list[dict] = []
    refused: list[dict] = []
    seen: set[str] = set()
    for index, item in enumerate(items, 1):
        converted = convert(item)
        title = title_of(item.name, index)
        shown = f'item {index} "{_shown(title)}"'
        if converted.refused is not None:
            refused.append({"index": index, "title": title, "refused": converted.refused,
                            "findings": converted.findings})
            lines.append(f"{name}: {shown}: refused: {converted.refused}.")
            continue
        slug = base = slug_of(item.name, index)
        suffix = 2
        while slug in seen:
            slug = f"{base}-{suffix}"
            suffix += 1
        if slug != base:
            converted.findings.append(f"its id is `{slug}`, since `{base}` was taken")
        seen.add(slug)
        rows.append({"index": index, "name": _shown(item.name, LONGEST_TITLE), "title": title, "id": slug,
                     "svg": converted.svg, "view_box": converted.view_box, "findings": converted.findings,
                     "counts": converted.counts})
        if converted.findings:
            lines.append(f"{name}: {shown} as `{slug}`: " + "; ".join(converted.findings) + ".")
    report = {
        "library": {"file": name, "sha256": digest, "version": version, "items": len(items),
                    "imported": len(rows), "refused": len(refused)},
        "items": [
            {"index": row["index"], "title": row["title"], "id": row["id"],
             "bytes": len(row["svg"].encode("utf-8")), "viewBox": row["view_box"],
             "elements": row["counts"], "findings": row["findings"]}
            for row in rows
        ] + [{"index": row["index"], "title": row["title"], "refused": row["refused"],
              "findings": row["findings"]} for row in refused],
    }
    summary = (f"Imported {len(rows)} of {len(items)} items into {_relative(target)}: "
               f"{len(refused)} refused, {sum(1 for row in rows if row['findings'])} changed.")
    if not rows or (options.strict and refused):
        why = "no item could be imported" if not rows else "--strict refuses a library with a refused item"
        return Result(lines + [f"{name}: nothing written: {why}."], report, False)
    assets = []
    for row in rows:
        asset = {"id": row["id"], "file": f"{row['id']}.svg", "title": row["title"],
                 "tags": tags_of(row["id"], options.tags),
                 "sha256": hashlib.sha256(row["svg"].encode("utf-8")).hexdigest()}
        if options.source:
            asset["source"] = options.source
        if options.author:
            asset["author"] = options.author
        if options.attribution:
            asset["attribution"] = options.attribution
        assets.append(asset)
    manifest = {"set": f"lonely-chart/{options.folder}", "version": "0.1.0", "license": options.license,
                "assets": assets}
    root.mkdir(parents=True, exist_ok=True)
    # The set is written into a hidden folder beside it, checked there under its own name, and
    # moved into place whole, so a failed import leaves nothing behind.
    holder = Path(tempfile.mkdtemp(prefix=".import-", dir=root))
    staging = holder / options.folder
    staging.mkdir()
    try:
        for row in rows:
            with (staging / f"{row['id']}.svg").open("x", encoding="utf-8", newline="\n") as file:
                file.write(row["svg"])
        with (staging / "manifest.yaml").open("x", encoding="utf-8", newline="\n") as file:
            file.write(_yaml_text(manifest))
        with (staging / "README.md").open("x", encoding="utf-8", newline="\n") as file:
            file.write(_readme(options, name, digest, rows, refused))
        if options.license_file is not None:
            with (staging / "LICENSE").open("x", encoding="utf-8", newline="\n") as file:
                file.write(options.license_file.read_text(encoding="utf-8"))
        checked = check_content.check_set(staging, allowed)
        if checked:
            raise RuntimeError("the imported set breaks a rule of the asset sets: " + "; ".join(checked))
        staging.rename(target)
    finally:
        shutil.rmtree(holder, ignore_errors=True)
    return Result(lines + [summary], report, True)


def _relative(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(ROOT))
    except ValueError:
        return str(path)


def reference_rows(manifest_path: Path) -> list[str]:
    """The heading and rows of ``docs/reference/assets.md`` for a set, to paste there."""
    from ruamel.yaml import YAML

    manifest = YAML(typ="safe", pure=True).load(manifest_path.read_text(encoding="utf-8"))
    rows = [f"### {manifest['set']} {manifest['version']}", "", "| Id | Title | Tags |", "|---|---|---|"]
    rows += [f"| `{asset['id']}` | {asset['title']} | {', '.join(asset['tags'])} |" for asset in manifest["assets"]]
    return rows


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").splitlines()[0])
    parser.add_argument("library", type=Path, help="the .excalidrawlib file")
    parser.add_argument("--set", dest="folder", required=True, help="the new folder under the root")
    parser.add_argument("--license", required=True, help="the SPDX license of the library")
    parser.add_argument("--author", help="who made the library; required unless it is the project's own")
    parser.add_argument("--source", help="where the library was taken from")
    parser.add_argument("--attribution", help="for CC-BY-4.0: the text a story must show")
    parser.add_argument("--tag", action="append", default=[], help="a word every asset is found by")
    parser.add_argument("--license-file", type=Path, help="the text of the library's license, for MIT, Apache 2.0 and the like")
    parser.add_argument("--root", type=Path, default=ROOT / "libraries" / "assets")
    parser.add_argument("--report", type=Path, help="write the report as JSON to this file")
    parser.add_argument("--strict", action="store_true", help="write nothing if one item is refused")
    arguments = parser.parse_args(argv)
    options = Options(arguments.folder, arguments.license, arguments.author, arguments.source,
                      arguments.attribution, arguments.tag, arguments.strict, arguments.license_file)
    result = import_library(arguments.library, arguments.root, options)
    for line in result.lines:
        print(line)
    if arguments.report and result.report:
        arguments.report.write_text(json.dumps(result.report, indent=2) + "\n", encoding="utf-8")
    if result.written:
        print("Add these rows to docs/reference/assets.md:")
        for row in reference_rows(arguments.root / options.folder / "manifest.yaml"):
            print(row)
    return 0 if result.written else 1


if __name__ == "__main__":
    sys.exit(main())
