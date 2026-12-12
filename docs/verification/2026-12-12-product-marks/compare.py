"""Compare the coverage of two PNG images of the same size, by their alpha channels.

Usage: uv run --with pillow python compare.py <official.png> <ours.png>
"""
import sys

from PIL import Image, ImageChops

official, ours = (Image.open(path).convert("RGBA").getchannel("A") for path in sys.argv[1:3])
if official.size != ours.size:
    raise SystemExit(f"the sizes differ: {official.size} and {ours.size}")
histogram = ImageChops.difference(official, ours).histogram()
total = sum(histogram)
print(f"size: {official.size[0]} by {official.size[1]} pixels")
print(f"mean difference of alpha: {sum(i * c for i, c in enumerate(histogram)) / total:.3f} of 255")
print(f"pixels that differ by more than a quarter: {100 * sum(histogram[64:]) / total:.3f}%")
