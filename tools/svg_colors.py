"""Bring an SVG drawn in its own colors to the shapes a set in color holds (decision record 46).

A set whose manifest says ``colors="kept"`` holds drawings that keep the colors their owners
draw them in: the icons of the services of AWS, Azure and Google Cloud, and the logos of
products in several colors. Their files, as their owners publish them, use what a drawing of
a set may not hold: style sheets, classes, gradients, groups with transforms, clipping, masks,
filters. :func:`normalize` rewrites one such file into the shapes the compiler reads:

*   every shape (``path``, ``rect``, ``circle``, ``ellipse``, ``line``, ``polyline``,
    ``polygon``) directly under ``svg``, in the order it is painted;
*   its paint written on it: ``fill`` and ``stroke`` as ``#RRGGBB`` or ``none``, with
    ``fill-opacity``, ``stroke-opacity``, ``stroke-width`` and ``fill-rule`` when they matter,
    the style sheet, the classes, the ``style`` attribute and the groups resolved;
*   the transforms of its groups and its own composed into one ``transform="matrix(...)"``;
*   a gradient drawn as one color, the mean of its stops, since a set draws one color a shape;
*   what the compiler does not draw left out: clipping, masks and filters, which cut or blur
    and never add a shape.

A file that holds text, an image, or a color this module does not know is refused with a
reason, and the importer leaves it out of the set.

>>> svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><style>.a{fill:#f90}'
...        '</style><g transform="translate(1 2)"><rect class="a" width="4" height="4"/></g></svg>')
>>> print(normalize(svg, "Box").text)
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><title>Box</title><rect width="4" height="4" fill="#FF9900" transform="matrix(1 0 0 1 1 2)"/></svg>
"""

from __future__ import annotations

import math
import re
import xml.etree.ElementTree as ElementTree
from dataclasses import dataclass

SVG = "http://www.w3.org/2000/svg"
XLINK = "http://www.w3.org/1999/xlink"
SHAPES = ("path", "rect", "circle", "ellipse", "line", "polyline", "polygon")
GEOMETRY = {
    "path": ("d",),
    "rect": ("x", "y", "width", "height", "rx", "ry"),
    "circle": ("cx", "cy", "r"),
    "ellipse": ("cx", "cy", "rx", "ry"),
    "line": ("x1", "y1", "x2", "y2"),
    "polyline": ("points",),
    "polygon": ("points",),
}
# Elements whose children are never painted where they stand.
UNPAINTED = ("defs", "clipPath", "mask", "filter", "linearGradient", "radialGradient", "pattern",
             "symbol", "marker", "style", "title", "desc", "metadata", "script")
# Elements that paint what a set cannot draw: the file is refused.
REFUSED = ("text", "image", "foreignObject", "switch", "video", "audio", "iframe", "textPath",
           "tspan")
PAINT = ("fill", "stroke", "fill-opacity", "stroke-opacity", "opacity", "stroke-width",
         "fill-rule", "display", "visibility", "stop-color", "stop-opacity", "color")
INHERITED = ("fill", "stroke", "fill-opacity", "stroke-opacity", "stroke-width", "fill-rule",
             "visibility", "color")

# The named colors of CSS.
NAMED = {
    "aliceblue": "F0F8FF", "antiquewhite": "FAEBD7", "aqua": "00FFFF", "aquamarine": "7FFFD4",
    "azure": "F0FFFF", "beige": "F5F5DC", "bisque": "FFE4C4", "black": "000000",
    "blanchedalmond": "FFEBCD", "blue": "0000FF", "blueviolet": "8A2BE2", "brown": "A52A2A",
    "burlywood": "DEB887", "cadetblue": "5F9EA0", "chartreuse": "7FFF00", "chocolate": "D2691E",
    "coral": "FF7F50", "cornflowerblue": "6495ED", "cornsilk": "FFF8DC", "crimson": "DC143C",
    "cyan": "00FFFF", "darkblue": "00008B", "darkcyan": "008B8B", "darkgoldenrod": "B8860B",
    "darkgray": "A9A9A9", "darkgreen": "006400", "darkgrey": "A9A9A9", "darkkhaki": "BDB76B",
    "darkmagenta": "8B008B", "darkolivegreen": "556B2F", "darkorange": "FF8C00",
    "darkorchid": "9932CC", "darkred": "8B0000", "darksalmon": "E9967A",
    "darkseagreen": "8FBC8F", "darkslateblue": "483D8B", "darkslategray": "2F4F4F",
    "darkslategrey": "2F4F4F", "darkturquoise": "00CED1", "darkviolet": "9400D3",
    "deeppink": "FF1493", "deepskyblue": "00BFFF", "dimgray": "696969", "dimgrey": "696969",
    "dodgerblue": "1E90FF", "firebrick": "B22222", "floralwhite": "FFFAF0",
    "forestgreen": "228B22", "fuchsia": "FF00FF", "gainsboro": "DCDCDC", "ghostwhite": "F8F8FF",
    "gold": "FFD700", "goldenrod": "DAA520", "gray": "808080", "green": "008000",
    "greenyellow": "ADFF2F", "grey": "808080", "honeydew": "F0FFF0", "hotpink": "FF69B4",
    "indianred": "CD5C5C", "indigo": "4B0082", "ivory": "FFFFF0", "khaki": "F0E68C",
    "lavender": "E6E6FA", "lavenderblush": "FFF0F5", "lawngreen": "7CFC00",
    "lemonchiffon": "FFFACD", "lightblue": "ADD8E6", "lightcoral": "F08080",
    "lightcyan": "E0FFFF", "lightgoldenrodyellow": "FAFAD2", "lightgray": "D3D3D3",
    "lightgreen": "90EE90", "lightgrey": "D3D3D3", "lightpink": "FFB6C1",
    "lightsalmon": "FFA07A", "lightseagreen": "20B2AA", "lightskyblue": "87CEFA",
    "lightslategray": "778899", "lightslategrey": "778899", "lightsteelblue": "B0C4DE",
    "lightyellow": "FFFFE0", "lime": "00FF00", "limegreen": "32CD32", "linen": "FAF0E6",
    "magenta": "FF00FF", "maroon": "800000", "mediumaquamarine": "66CDAA",
    "mediumblue": "0000CD", "mediumorchid": "BA55D3", "mediumpurple": "9370DB",
    "mediumseagreen": "3CB371", "mediumslateblue": "7B68EE", "mediumspringgreen": "00FA9A",
    "mediumturquoise": "48D1CC", "mediumvioletred": "C71585", "midnightblue": "191970",
    "mintcream": "F5FFFA", "mistyrose": "FFE4E1", "moccasin": "FFE4B5", "navajowhite": "FFDEAD",
    "navy": "000080", "oldlace": "FDF5E6", "olive": "808000", "olivedrab": "6B8E23",
    "orange": "FFA500", "orangered": "FF4500", "orchid": "DA70D6", "palegoldenrod": "EEE8AA",
    "palegreen": "98FB98", "paleturquoise": "AFEEEE", "palevioletred": "DB7093",
    "papayawhip": "FFEFD5", "peachpuff": "FFDAB9", "peru": "CD853F", "pink": "FFC0CB",
    "plum": "DDA0DD", "powderblue": "B0E0E6", "purple": "800080", "rebeccapurple": "663399",
    "red": "FF0000", "rosybrown": "BC8F8F", "royalblue": "4169E1", "saddlebrown": "8B4513",
    "salmon": "FA8072", "sandybrown": "F4A460", "seagreen": "2E8B57", "seashell": "FFF5EE",
    "sienna": "A0522D", "silver": "C0C0C0", "skyblue": "87CEEB", "slateblue": "6A5ACD",
    "slategray": "708090", "slategrey": "708090", "snow": "FFFAFA", "springgreen": "00FF7F",
    "steelblue": "4682B4", "tan": "D2B48C", "teal": "008080", "thistle": "D8BFD8",
    "tomato": "FF6347", "turquoise": "40E0D0", "violet": "EE82EE", "wheat": "F5DEB3",
    "white": "FFFFFF", "whitesmoke": "F5F5F5", "yellow": "FFFF00", "yellowgreen": "9ACD32",
}

NUMBER = re.compile(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")
Matrix = tuple[float, float, float, float, float, float]
IDENTITY: Matrix = (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)


class Refused(Exception):
    """A file this module cannot bring to the shapes of a set, with the reason."""


@dataclass
class Normalized:
    """A file rewritten: its text, the color it shows most, and how many shapes it holds."""

    text: str
    color: str
    shapes: int


def local(tag: str) -> str:
    """The name of an element without its namespace."""
    return tag.rsplit("}", 1)[-1]


def multiply(a: Matrix, b: Matrix) -> Matrix:
    """The matrix that applies ``b``, then ``a``."""
    return (
        a[0] * b[0] + a[2] * b[1],
        a[1] * b[0] + a[3] * b[1],
        a[0] * b[2] + a[2] * b[3],
        a[1] * b[2] + a[3] * b[3],
        a[0] * b[4] + a[2] * b[5] + a[4],
        a[1] * b[4] + a[3] * b[5] + a[5],
    )


def transform_of(text: str) -> Matrix:
    """The matrix of an SVG ``transform``.

    >>> transform_of("translate(10) scale(2)")
    (2.0, 0.0, 0.0, 2.0, 10.0, 0.0)
    """
    matrix = IDENTITY
    for name, arguments in re.findall(r"([a-zA-Z]+)\s*\(([^)]*)\)", text):
        values = [float(value) for value in NUMBER.findall(arguments)]
        if name == "matrix" and len(values) == 6:
            step: Matrix = tuple(values)  # type: ignore[assignment]
        elif name == "translate" and values:
            step = (1, 0, 0, 1, values[0], values[1] if len(values) > 1 else 0)
        elif name == "scale" and values:
            step = (values[0], 0, 0, values[1] if len(values) > 1 else values[0], 0, 0)
        elif name == "rotate" and values:
            angle = math.radians(values[0])
            cos, sin = math.cos(angle), math.sin(angle)
            step = (cos, sin, -sin, cos, 0, 0)
            if len(values) == 3:
                cx, cy = values[1], values[2]
                step = multiply(multiply((1, 0, 0, 1, cx, cy), step), (1, 0, 0, 1, -cx, -cy))
        elif name == "skewX" and values:
            step = (1, 0, math.tan(math.radians(values[0])), 1, 0, 0)
        elif name == "skewY" and values:
            step = (1, math.tan(math.radians(values[0])), 0, 1, 0, 0)
        else:
            raise Refused(f"the transform `{name}({arguments})` is not one of SVG")
        matrix = multiply(matrix, step)
    return matrix


def hex_of(value: str) -> str | None:
    """The color as ``RRGGBB``, or None for a value that is not a plain color.

    >>> hex_of("#f90"), hex_of("rgb(255, 0, 0)"), hex_of("Teal"), hex_of("url(#a)")
    ('FF9900', 'FF0000', '008080', None)
    """
    value = value.strip().lower()
    if value.startswith("#"):
        digits = value[1:]
        if re.fullmatch(r"[0-9a-f]{3}", digits):
            return "".join(c * 2 for c in digits).upper()
        if re.fullmatch(r"[0-9a-f]{6}", digits):
            return digits.upper()
        if re.fullmatch(r"[0-9a-f]{8}", digits):
            return digits[:6].upper()
        return None
    match = re.fullmatch(r"rgba?\(([^)]*)\)", value)
    if match:
        parts = [part.strip() for part in re.split(r"[,\s/]+", match.group(1)) if part.strip()]
        if len(parts) < 3:
            return None
        channels = []
        for part in parts[:3]:
            number = float(part.rstrip("%")) * (2.55 if part.endswith("%") else 1)
            channels.append(max(0, min(255, round(number))))
        return "".join(f"{channel:02X}" for channel in channels)
    return NAMED.get(value)


def style_rules(root: ElementTree.Element) -> list[tuple[str, dict[str, str]]]:
    """The rules of the file's style sheets, each a selector and its declarations."""
    rules = []
    for element in root.iter():
        if local(element.tag) != "style":
            continue
        text = re.sub(r"/\*.*?\*/", "", element.text or "", flags=re.S)
        for selectors, body in re.findall(r"([^{}]+)\{([^}]*)\}", text):
            declarations = declarations_of(body)
            for selector in selectors.split(","):
                rules.append((selector.strip(), declarations))
    return rules


def declarations_of(text: str) -> dict[str, str]:
    """The declarations of a ``style`` attribute or of a rule."""
    found = {}
    for part in text.split(";"):
        if ":" in part:
            name, value = part.split(":", 1)
            found[name.strip()] = value.strip().removesuffix("!important").strip()
    return found


def matches(selector: str, element: ElementTree.Element) -> bool:
    """True when a simple selector (``.class``, ``tag``, ``#id``, ``tag.class``) names the
    element; a selector of more parts names none."""
    if not re.fullmatch(r"[a-zA-Z]*(?:[.#][\w-]+)*", selector) or selector == "":
        return False
    tag = re.match(r"[a-zA-Z]*", selector).group(0)
    if tag and local(element.tag) != tag:
        return False
    classes = (element.get("class") or "").split()
    for kind, name in re.findall(r"([.#])([\w-]+)", selector):
        if kind == "." and name not in classes:
            return False
        if kind == "#" and element.get("id") != name:
            return False
    return True


class Painter:
    """Walks one file and writes its shapes, each with its paint and its matrix."""

    def __init__(self, root: ElementTree.Element) -> None:
        self.root = root
        self.rules = style_rules(root)
        self.by_id = {element.get("id"): element for element in root.iter() if element.get("id")}
        self.shapes: list[str] = []
        self.areas: dict[str, float] = {}
        # Two decimals in a frame of 64 or more, three in a smaller one: a hundredth of a
        # unit is far below a pixel at any size a story draws an icon.
        self.decimals = 3

    def own(self, element: ElementTree.Element) -> dict[str, str]:
        """The paint properties the element sets itself: its attributes, then the rules of
        the style sheets in their order, then its ``style``, the last winning."""
        found = {name: element.get(name) for name in PAINT if element.get(name) is not None}
        for selector, declarations in self.rules:
            if matches(selector, element):
                found.update({k: v for k, v in declarations.items() if k in PAINT})
        found.update({k: v for k, v in declarations_of(element.get("style") or "").items() if k in PAINT})
        return found

    def gradient_color(self, reference: str) -> tuple[str, float] | None:
        """The mean color of the stops of a gradient and their mean opacity, following its
        ``href`` to the gradient that holds the stops."""
        element = self.by_id.get(reference)
        seen = set()
        while element is not None and reference not in seen:
            seen.add(reference)
            stops = [child for child in element if local(child.tag) == "stop"]
            if stops:
                colors = []
                opacities = []
                for stop in stops:
                    paint = self.own(stop)
                    value = paint.get("stop-color", "#000000")
                    color = hex_of(value)
                    if color is None:
                        raise Refused(f"a stop of a gradient has the color `{value}`")
                    colors.append(color)
                    opacities.append(float(paint.get("stop-opacity", "1").rstrip("%") or 1))
                mean = [round(sum(int(c[i:i + 2], 16) for c in colors) / len(colors)) for i in (0, 2, 4)]
                return "".join(f"{channel:02X}" for channel in mean), sum(opacities) / len(opacities)
            href = element.get(f"{{{XLINK}}}href") or element.get("href") or ""
            reference = href.removeprefix("#")
            element = self.by_id.get(reference)
        return None

    def paint(self, value: str, inherited: dict[str, str]) -> tuple[str | None, float]:
        """A fill or a stroke as ``RRGGBB`` or None for none, and the opacity its gradient
        adds."""
        value = value.strip()
        variable = re.fullmatch(r"var\(\s*--[\w-]+\s*,\s*(.+)\)", value)
        if variable:
            value = variable.group(1).strip()
        if value in ("none", "transparent"):
            return None, 1.0
        if value == "currentColor":
            value = inherited.get("color", "#000000")
        if value.startswith("url("):
            reference = re.match(r"url\(\s*['\"]?#([^'\")\s]+)", value)
            found = self.gradient_color(reference.group(1)) if reference else None
            if found is None:
                fallback = value.split(")", 1)[1].strip() if ")" in value else ""
                if fallback:
                    return self.paint(fallback, inherited)
                return None, 1.0
            return found
        color = hex_of(value)
        if color is None:
            raise Refused(f"it paints with `{value}`, which is not a color this importer knows")
        return color, 1.0

    def walk(self, element: ElementTree.Element, inherited: dict[str, str], matrix: Matrix,
             opacity: float) -> None:
        name = local(element.tag)
        if name in REFUSED:
            raise Refused(f"it holds `<{name}>`, which a set does not draw")
        if name in UNPAINTED:
            return
        own = self.own(element)
        if own.get("display") == "none":
            return
        style = {**inherited, **{k: v for k, v in own.items() if k in INHERITED}}
        if "transform" in element.attrib:
            matrix = multiply(matrix, transform_of(element.get("transform")))
        opacity *= float(own.get("opacity", "1").rstrip("%") or 1)
        if name == "use":
            href = (element.get(f"{{{XLINK}}}href") or element.get("href") or "").removeprefix("#")
            target = self.by_id.get(href)
            if target is None:
                raise Refused(f"a `<use>` names `#{href}`, which the file does not hold")
            moved = multiply(matrix, (1, 0, 0, 1, float(element.get("x", 0)), float(element.get("y", 0))))
            self.walk_target(target, style, moved, opacity)
            return
        if name in ("svg", "g", "a"):
            if name == "svg" and element is not self.root:
                raise Refused("it nests an `<svg>`")
            for child in element:
                self.walk(child, style, matrix, opacity)
            return
        if name not in SHAPES:
            raise Refused(f"it holds `<{name}>`, which a set does not draw")
        if style.get("visibility") in ("hidden", "collapse"):
            return
        self.shape(element, name, style, matrix, opacity)

    def walk_target(self, target: ElementTree.Element, style: dict[str, str], matrix: Matrix,
                    opacity: float) -> None:
        """A shape or a group that a ``<use>`` paints, though it may sit in ``<defs>``."""
        name = local(target.tag)
        if name in ("symbol", "g"):
            own = self.own(target)
            inner = {**style, **{k: v for k, v in own.items() if k in INHERITED}}
            if "transform" in target.attrib:
                matrix = multiply(matrix, transform_of(target.get("transform")))
            for child in target:
                self.walk(child, inner, matrix, opacity)
        else:
            self.walk(target, style, matrix, opacity)

    def shape(self, element: ElementTree.Element, name: str, style: dict[str, str],
              matrix: Matrix, opacity: float) -> None:
        fill, fill_alpha = self.paint(style.get("fill", "#000000"), style)
        stroke, stroke_alpha = self.paint(style.get("stroke", "none"), style)
        fill_opacity = opacity * fill_alpha * float(style.get("fill-opacity", "1").rstrip("%") or 1)
        stroke_opacity = opacity * stroke_alpha * float(style.get("stroke-opacity", "1").rstrip("%") or 1)
        width = float(NUMBER.match(style.get("stroke-width", "1")).group(0)) if stroke else 0.0
        if fill_opacity <= 0.001:
            fill = None
        if stroke_opacity <= 0.001 or width <= 0:
            stroke = None
        if fill is None and stroke is None:
            return
        if name == "path" and not (element.get("d") or "").strip():
            return
        if name in ("polyline", "polygon") and not (element.get("points") or "").strip():
            return
        attributes = []
        for key in GEOMETRY[name]:
            value = element.get(key)
            if value is None:
                continue
            if key in ("d", "points"):
                value = " ".join(value.split())
                if not (key == "d" and re.search(r"[aA]", value)):
                    value = rounded(value, self.decimals)
            elif not NUMBER.fullmatch(value.strip()):
                raise Refused(f"the `{key}` of a `<{name}>` is `{value}`, not a number")
            attributes.append(f'{key}="{value}"')
        attributes.append(f'fill="#{fill}"' if fill else 'fill="none"')
        if fill and fill_opacity < 0.999:
            attributes.append(f'fill-opacity="{round(fill_opacity, 3):g}"')
        if fill and style.get("fill-rule") == "evenodd":
            attributes.append('fill-rule="evenodd"')
        if stroke:
            attributes.append(f'stroke="#{stroke}"')
            attributes.append(f'stroke-width="{round(width, 3):g}"')
            if stroke_opacity < 0.999:
                attributes.append(f'stroke-opacity="{round(stroke_opacity, 3):g}"')
        if matrix != IDENTITY:
            values = " ".join(f"{round(value, 5):g}" for value in matrix)
            attributes.append(f'transform="matrix({values})"')
        self.shapes.append(f"<{name} {' '.join(attributes)}/>")
        for color, weight in ((fill, fill_opacity), (stroke, stroke_opacity * 0.25)):
            if color:
                self.areas[color] = self.areas.get(color, 0.0) + weight * extent(element, name)


def rounded(text: str, decimals: int) -> str:
    """The numbers with a decimal point of path data or points rounded to ``decimals``, with no
    leading zero; whole numbers are left as written, since the flags of an arc are digits.

    >>> rounded("M1.23456 0.5L-0.10001 2", 2)
    'M1.23 .5L-.1 2'
    >>> rounded("l-17.165.000286v", 3), rounded("l-.00017.0117", 3)
    ('l-17.165 0v', 'l0 .012')
    """
    def one(match: re.Match[str]) -> str:
        value = f"{round(float(match.group(0)), decimals):.{decimals}f}".rstrip("0").rstrip(".")
        if value in ("-0", ""):
            value = "0"
        if value.startswith(("0.", "-0.")):
            value = value.replace("0.", ".", 1)
        # A number written right after another, as `1.5.25` is 1.5 and .25, is kept apart
        # from it: the one before may have rounded to a whole number.
        before = text[match.start() - 1] if match.start() > 0 else " "
        if (before.isdigit() or before == ".") and not value.startswith("-"):
            value = " " + value
        return value

    return re.sub(r"[-+]?(?:\d*\.\d+)(?:[eE][-+]?\d+)?", one, text)


def extent(element: ElementTree.Element, name: str) -> float:
    """A rough size of a shape, to find the color a drawing shows most: the area of its box,
    or the length of its path data."""
    try:
        if name == "rect":
            return float(element.get("width", 0)) * float(element.get("height", 0))
        if name == "circle":
            return math.pi * float(element.get("r", 0)) ** 2
        if name == "ellipse":
            return math.pi * float(element.get("rx", 0)) * float(element.get("ry", 0))
        numbers = [float(n) for n in NUMBER.findall(element.get("d") or element.get("points") or "")]
    except ValueError:
        return 1.0
    xs, ys = numbers[0::2], numbers[1::2]
    if not xs or not ys:
        return 1.0
    return max(1.0, (max(xs) - min(xs)) * (max(ys) - min(ys)))


def view_box_of(root: ElementTree.Element) -> str:
    """The ``viewBox`` of the file, or one made of its ``width`` and ``height``."""
    box = root.get("viewBox")
    if box:
        numbers = NUMBER.findall(box)
        if len(numbers) == 4 and float(numbers[2]) > 0 and float(numbers[3]) > 0:
            return " ".join(numbers)
    width, height = root.get("width"), root.get("height")
    if width and height and NUMBER.match(width) and NUMBER.match(height):
        return f"0 0 {NUMBER.match(width).group(0)} {NUMBER.match(height).group(0)}"
    raise Refused("it has no viewBox, and no width and height to make one")


def normalize(text: str, title: str) -> Normalized:
    """The file rewritten into the shapes of a set in color, titled ``title``.

    Raises:
        Refused: When the file holds what a set cannot draw, a document type, or no shape.
    """
    if "<!DOCTYPE" in text or "<!ENTITY" in text:
        raise Refused("it declares a document type or an entity")
    try:
        root = ElementTree.fromstring(text)
    except ElementTree.ParseError as error:
        raise Refused(f"it is not well-formed XML: {error}") from None
    if local(root.tag) != "svg":
        raise Refused("it is not an SVG")
    view_box = view_box_of(root)
    painter = Painter(root)
    size = max(float(number) for number in view_box.split()[2:])
    painter.decimals = 2 if size >= 64 else 3
    try:
        painter.walk(root, {"color": "#000000"}, IDENTITY, 1.0)
    except (ValueError, AttributeError, RecursionError) as error:
        raise Refused(f"a value cannot be read: {error}") from None
    if not painter.shapes:
        raise Refused("it paints no shape")
    escaped = title.replace("&", "&amp;").replace("<", "&lt;")
    body = "".join(painter.shapes)
    color = "#" + max(painter.areas.items(), key=lambda item: item[1])[0]
    return Normalized(
        text=f'<svg xmlns="{SVG}" viewBox="{view_box}"><title>{escaped}</title>{body}</svg>',
        color=color,
        shapes=len(painter.shapes),
    )
