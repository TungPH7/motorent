"""Builds the self-hosted Google Sans Flex subsets of Motorent.

Usage (no local Python needed):
  docker run --rm -v "$PWD/packages/brand:/w" -w /w python:3.13-slim \
    sh -c "pip install -q fonttools brotli && python scripts/build-fonts.py [--og|--sign] <variable.ttf>"

Steps: read the axes (fvar); pin ROND=100 and every other axis except wght at its default,
keep wght 400-900; then subset twice to WOFF2 with the unicode-range Google Fonts uses
for its latin and vietnamese files.

With --og: one static TTF at wght=800 (the site's heavy weight) holding both subsets, for the
Open Graph images (next/og reads TTF, OTF or WOFF, not WOFF2).

With --sign: the two narrow and wide cuts of the prices page's petrol sign, which the subsets above
do not have (they pin wdth at 100): the digits of its flip leaves, wdth 62-80 at wght=800, and the
capitals of the shop's name, wdth=125 at wght=900.
"""

import sys
from io import BytesIO

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

LATIN = (
    "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,"
    "U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
)
VIETNAMESE = (
    "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,"
    "U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB"
)
SUBSETS = {"latin": LATIN, "vietnamese": VIETNAMESE}
WEIGHT_RANGE = (400, 900)
OG_WEIGHT = 800
ROUNDNESS = 100
SIGN_CUTS = {
    "sign-digits": ("U+002E,U+0030-0039", {"wght": 800, "wdth": (62, 80)}),
    "sign-capitals": ("U+0020,U+0026-0027,U+002D-002E,U+0030-0039,U+0041-005A", {"wght": 900, "wdth": 125}),
}


def parse_ranges(spec: str) -> list[int]:
    codepoints: list[int] = []
    for part in spec.split(","):
        part = part.strip().removeprefix("U+")
        if "-" in part:
            start, end = part.split("-")
            codepoints.extend(range(int(start, 16), int(end, 16) + 1))
        else:
            codepoints.append(int(part, 16))
    return codepoints


def pin_axes(font: TTFont, weight: object, width: object = None) -> TTFont:
    axes = {axis.axisTag: axis for axis in font["fvar"].axes}
    print("axes:", {tag: (a.minValue, a.defaultValue, a.maxValue) for tag, a in axes.items()})
    limits: dict[str, object] = {}
    for tag, axis in axes.items():
        if tag == "wght":
            limits[tag] = weight
        elif tag == "ROND":
            limits[tag] = ROUNDNESS
        elif tag == "wdth" and width is not None:
            limits[tag] = width
        else:
            limits[tag] = axis.defaultValue
    return instancer.instantiateVariableFont(font, limits)


def build_og(source: str) -> None:
    font = pin_axes(TTFont(source), OG_WEIGHT)
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.notdef_outline = True
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=parse_ranges(LATIN) + parse_ranges(VIETNAMESE))
    subsetter.subset(font)
    out = "fonts/google-sans-flex-og.ttf"
    font.save(out)
    print("wrote", out)


def build_sign(source: str) -> None:
    for name, (spec, cut) in SIGN_CUTS.items():
        # Saved and read again: the subsetter wants the tables as a file has them.
        cut_file = BytesIO()
        pin_axes(TTFont(source), cut["wght"], cut["wdth"]).save(cut_file)
        font = TTFont(cut_file)
        options = subset.Options()
        options.flavor = "woff2"
        # Digits and capitals set one by one or spaced: kerning is all they need.
        options.layout_features = ["kern"]
        options.notdef_outline = True
        subsetter = subset.Subsetter(options=options)
        subsetter.populate(unicodes=parse_ranges(spec))
        subsetter.subset(font)
        out = f"fonts/google-sans-flex-{name}.woff2"
        font.flavor = "woff2"
        font.save(out)
        print("wrote", out)


def main(source: str) -> None:
    pinned = pin_axes(TTFont(source), WEIGHT_RANGE)

    for name, spec in SUBSETS.items():
        options = subset.Options()
        options.flavor = "woff2"
        options.layout_features = ["*"]
        options.name_IDs = ["*"]
        options.notdef_outline = True
        subsetter = subset.Subsetter(options=options)
        subsetter.populate(unicodes=parse_ranges(spec))
        # Subset a fresh copy each time: the subsetter edits the font in place.
        pinned.save("/tmp/pinned.ttf")
        target = TTFont("/tmp/pinned.ttf")
        subsetter.subset(target)
        out = f"fonts/google-sans-flex-{name}.woff2"
        target.flavor = "woff2"
        target.save(out)
        print("wrote", out)


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--og":
        build_og(sys.argv[2])
    elif len(sys.argv) == 3 and sys.argv[1] == "--sign":
        build_sign(sys.argv[2])
    elif len(sys.argv) == 2:
        main(sys.argv[1])
    else:
        sys.exit("usage: build-fonts.py [--og|--sign] <variable.ttf>")
