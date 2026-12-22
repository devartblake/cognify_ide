#!/usr/bin/env python3
# ---------------------------------------------------------------------------------------------
#  Copyright (c) Cognify IDE contributors. All rights reserved.
#  Licensed under the MIT License. See License.txt in the project root for license information.
# ---------------------------------------------------------------------------------------------
"""Build the Cognify product icon font (Sprint 7, S7-05).

Usage (from the repository root, requires fontTools):

    python3 extensions/theme-cognify/icons/generate_icons.py

Outputs, beside this script: cognify-icons.woff, cognify-product-icon-theme.json and preview.svg.

The icons are drawn here on a 16 by 16 grid (y down) as strokes with round ends: lines,
polylines, circles and rounded rectangles. Every stroke becomes a filled outline, so the font
needs no stroke support. Icons that this theme doesn't define fall back to codicons.
"""

import json
import math
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

HERE = Path(__file__).resolve().parent
GRID = 16
UNITS_PER_EM = 1024
SCALE = UNITS_PER_EM / GRID
STROKE = 1.3
ARC_STEPS = 12


def capsule(a, b, width=STROKE):
    """A line from a to b with round ends, as one clockwise outline."""
    (x1, y1), (x2, y2) = a, b
    angle = math.atan2(y2 - y1, x2 - x1)
    radius = width / 2
    points = []
    for i in range(ARC_STEPS + 1):
        t = angle + math.pi / 2 + math.pi * i / ARC_STEPS
        points.append((x1 + radius * math.cos(t), y1 + radius * math.sin(t)))
    for i in range(ARC_STEPS + 1):
        t = angle - math.pi / 2 + math.pi * i / ARC_STEPS
        points.append((x2 + radius * math.cos(t), y2 + radius * math.sin(t)))
    return [points]


def polyline(points, closed=False, width=STROKE):
    """Connected lines with round joins."""
    pairs = list(zip(points, points[1:])) + ([(points[-1], points[0])] if closed else [])
    return [outline for a, b in pairs for outline in capsule(a, b, width)]


def circle_points(cx, cy, radius, steps=48):
    return [(cx + radius * math.cos(2 * math.pi * i / steps), cy + radius * math.sin(2 * math.pi * i / steps)) for i in range(steps)]


def ring(cx, cy, radius, width=STROKE):
    """A circle's stroke: an outer outline and a reversed inner one, which cuts the hole."""
    return [circle_points(cx, cy, radius + width / 2), list(reversed(circle_points(cx, cy, radius - width / 2)))]


def rounded_rect_points(x, y, w, h, r, steps=6):
    points = []
    for cx, cy, start in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        for i in range(steps + 1):
            t = math.radians(start + 90 * i / steps)
            points.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    return points


def rect_ring(x, y, w, h, r, width=STROKE):
    half = width / 2
    outer = rounded_rect_points(x - half, y - half, w + width, h + width, r + half)
    inner = rounded_rect_points(x + half, y + half, w - width, h - width, max(r - half, 0.01))
    return [outer, list(reversed(inner))]


def arc(cx, cy, rx, ry, start, end, steps=20):
    """Points along an ellipse's arc, angles in degrees (0 is right, 90 is down)."""
    return [(cx + rx * math.cos(math.radians(start + (end - start) * i / steps)), cy + ry * math.sin(math.radians(start + (end - start) * i / steps))) for i in range(steps + 1)]


def curve(p0, p1, p2, steps=14):
    """Points along a quadratic curve."""
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1]) for t in (i / steps for i in range(steps + 1))]


def gear():
    outlines = ring(8, 8, 3.9) + ring(8, 8, 1.3, 1.1)
    for i in range(8):
        t = math.pi * i / 4 + math.pi / 8
        outlines += capsule((8 + 4.7 * math.cos(t), 8 + 4.7 * math.sin(t)), (8 + 5.9 * math.cos(t), 8 + 5.9 * math.sin(t)), 2.0)
    return outlines


# The icon ids are the workbench's (see the registerIcon calls in src/vs) or a codicon's name.
ICONS = {
    # A folder: where the project's files are.
    'explorer-view-icon': polyline([(2, 4.2), (6, 4.2), (7.6, 5.9), (14, 5.9), (14, 12.6), (2, 12.6)], closed=True),
    'search-view-icon': ring(7, 7, 4.3) + capsule((10.2, 10.2), (13.6, 13.6)),
    # A branch that leaves the main line and a commit on each.
    'source-control-view-icon': ring(4.6, 3.7, 1.55) + ring(4.6, 12.3, 1.55) + ring(11.6, 5.6, 1.55)
    + capsule((4.6, 5.35), (4.6, 10.65)) + polyline(curve((11.6, 7.25), (11.4, 9.9), (6.1, 10.4))),
    # Run: a play triangle.
    'run-view-icon': polyline([(4.8, 3), (13, 8), (4.8, 13)], closed=True),
    # Three blocks in place and one arriving.
    'extensions-view-icon': rect_ring(2.2, 2.9, 4.5, 4.5, 0.9) + rect_ring(2.2, 9.3, 4.5, 4.5, 0.9) + rect_ring(8.6, 9.3, 4.5, 4.5, 0.9)
    + polyline([(11.2, 1.9), (14.1, 4.8), (11.2, 7.7), (8.3, 4.8)], closed=True),
    'accounts-view-bar-icon': ring(8, 5.7, 2.7) + polyline(arc(8, 13.4, 5.2, 4.1, 180, 360)),
    'settings-view-bar-icon': gear(),
    # The logo's code mark, for the remote indicator at the start of the status bar.
    'remote': polyline([(5.4, 4.4), (2.3, 8), (5.4, 11.6)]) + capsule((9.3, 3.4), (6.7, 12.6)) + polyline([(10.6, 4.4), (13.7, 8), (10.6, 11.6)]),
}


def to_font(point):
    return (round(point[0] * SCALE), round((GRID - point[1]) * SCALE))


def build():
    names = sorted(ICONS)
    glyph_order = ['.notdef'] + names
    codepoints = {name: 0xE001 + index for index, name in enumerate(names)}
    glyphs = {'.notdef': TTGlyphPen(None).glyph()}
    for name in names:
        pen = TTGlyphPen(None)
        for outline in ICONS[name]:
            points = [to_font(point) for point in outline]
            pen.moveTo(points[0])
            for point in points[1:]:
                pen.lineTo(point)
            pen.closePath()
        glyphs[name] = pen.glyph()
    builder = FontBuilder(UNITS_PER_EM, isTTF=True)
    builder.setupGlyphOrder(glyph_order)
    builder.setupCharacterMap({codepoint: name for name, codepoint in codepoints.items()})
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics({name: (UNITS_PER_EM, 0) for name in glyph_order})
    builder.setupHorizontalHeader(ascent=UNITS_PER_EM, descent=0)
    builder.setupNameTable({'familyName': 'cognify-icons', 'styleName': 'Regular'})
    builder.setupOS2(sTypoAscender=UNITS_PER_EM, sTypoDescender=0, usWinAscent=UNITS_PER_EM, usWinDescent=0)
    builder.setupPost()
    # Fixed dates, so the same drawing gives the same file.
    builder.font['head'].created = builder.font['head'].modified = 0
    builder.font.flavor = 'woff'
    builder.font.save(HERE / 'cognify-icons.woff')

    theme = {
        'fonts': [{'id': 'cognify-icons', 'src': [{'path': './cognify-icons.woff', 'format': 'woff'}], 'weight': 'normal', 'style': 'normal'}],
        'iconDefinitions': {name: {'fontCharacter': '\\%04X' % codepoints[name]} for name in names},
    }
    (HERE / 'cognify-product-icon-theme.json').write_text(json.dumps(theme, indent='\t') + '\n', encoding='utf-8', newline='\n')

    # A sheet of the icons as drawn, for review.
    cell = 64
    parts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" fill="#0A1322">' % (cell * len(names), cell), '<rect width="100%" height="100%" fill="#FFFFFF"/>']
    for index, name in enumerate(names):
        path = ' '.join('M' + ' L'.join('%.2f %.2f' % point for point in outline) + ' Z' for outline in ICONS[name])
        parts.append('<path transform="translate(%d 8) scale(3)" fill-rule="nonzero" d="%s"><title>%s</title></path>' % (index * cell + 8, path, name))
    parts.append('</svg>')
    (HERE / 'preview.svg').write_text('\n'.join(parts) + '\n', encoding='utf-8', newline='\n')
    print('wrote %d icons: %s' % (len(names), ', '.join(names)))


if __name__ == '__main__':
    build()
