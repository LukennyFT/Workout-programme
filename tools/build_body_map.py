"""Builds ui/bodyMap.js from docs/reference/muscles_front_and_back.svg.

Run from the repo root:  python3 tools/build_body_map.py

The source drawing has no muscle names, only Inkscape ids. MUSCLES below maps those ids to the muscle
keys used in program/muscles.js. Each mirrored half of the body is a <use> copy in the source, so every
<use> is expanded into a real copy here. That lets each diagram on the page be coloured on its own.
Editor data, gradients and styles are dropped; ui/ring.css does all the colouring.

Source drawing: "Muscles front and back" by OpenStax, Tomáš Kebert and umimeto.org,
https://commons.wikimedia.org/wiki/File:Muscles_front_and_back.svg, licensed CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).
The output is a modified version of it (recoloured, simplified, cropped) and is under the same licence.
"""
import copy
import json
import re
import xml.etree.ElementTree as ET

SRC = 'docs/reference/muscles_front_and_back.svg'
OUT = 'ui/bodyMap.js'
SVG = 'http://www.w3.org/2000/svg'
XL = 'http://www.w3.org/1999/xlink'

# Source path id -> muscle keys. A path can carry more than one key when the drawing has one shape
# for several muscles (for example, the side of the torso covers the obliques and serratus).
MUSCLES = {
    'chest': ['path847'],
    'frontDelts': ['path861'],
    'sideDelts': ['path861', 'path1452'],
    'rearDelts': ['path1452'],
    'traps': ['path1268', 'path1211'],
    'upperBack': ['path2115', 'path1955', 'path2085', 'path2163'],
    'lats': ['path2220'],
    'biceps': ['path881', 'path948'],
    'triceps': ['path968', 'path1542', 'path1513'],
    'forearms': ['path908', 'path928', 'path1065', 'path1080', 'path998', 'path1109',
                 'path1725', 'path1697', 'path1598', 'path1648', 'path1797'],
    'abs': ['path970', 'path974', 'path978', 'path1012'],
    'obliques': ['path950', 'path2024'],
    'serratus': ['path950'],
    'lowerBack': ['path1867'],
    'hipFlexors': ['path1286', 'path1337'],
    'glutes': ['path2744'],
    'abductors': ['path2744', 'path1286'],
    'quads': ['path1554', 'path1366', 'path1307', 'path1589', 'path1593', 'path2962'],
    'hamstrings': ['path2803', 'path2931', 'path2900', 'path3162'],
    'adductors': ['path1440', 'path2990', 'path3511'],
    'calves': ['path1734', 'path3075', 'path3022', 'path3254', 'path3216', 'path3104'],
}
KEYS_BY_ID = {}
for key, ids in MUSCLES.items():
    for i in ids:
        KEYS_BY_ID.setdefault(i, []).append(key)

# Gradient fills in the source fade muscle into tendon; the tendon-only ones are listed here.
TENDON_GRADIENTS = {'linearGradient1126'}


def local(tag):
    return tag.split('}')[-1]


def num(m):
    v = round(float(m.group(0)), 2)
    s = ('%.2f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def squeeze(s):
    return re.sub(r'-?\d*\.?\d+(?:e-?\d+)?', num, s)


tree = ET.parse(SRC)
root = tree.getroot()
by_id = {e.get('id'): e for e in root.iter() if e.get('id')}

# Expand every <use> into a copy of what it points at.
while True:
    parents = {c: p for p in root.iter() for c in p}
    uses = [e for e in root.iter() if local(e.tag) == 'use']
    if not uses:
        break
    u = uses[0]
    src = by_id[u.get('{%s}href' % XL)[1:]]
    g = ET.Element('{%s}g' % SVG)
    tr = u.get('transform', '')
    x, y = float(u.get('x', '0')), float(u.get('y', '0'))
    if x or y:
        tr += ' translate(%s,%s)' % (x, y)
    if tr.strip():
        g.set('transform', tr.strip())
    c = copy.deepcopy(src)
    for e in c.iter():
        if e.get('id'):
            e.set('data-src', e.get('id'))
            del e.attrib['id']
    g.append(c)
    p = parents[u]
    i = list(p).index(u)
    p.remove(u)
    p.insert(i, g)

clip_ids = {}


def classes(e):
    style = dict(kv.split(':', 1) for kv in (e.get('style') or '').split(';') if ':' in kv)
    fill = style.get('fill', '#000')
    stroke = style.get('stroke', 'none')
    src = e.get('data-src') or e.get('id') or ''
    if fill == 'none':
        kind = 'ln'
        if stroke in ('#adbec7',):
            kind += ' te'
        elif stroke in ('#e7be9b',):
            kind += ' sk'
    elif fill == '#dbd5c7':
        kind = 'bo'
    elif fill == '#e5ecef' or any(g in fill for g in TENDON_GRADIENTS):
        kind = 'te'
    elif fill == '#fde8cc':
        kind = 'sk'
    else:
        kind = 'mu'
    if fill != 'none' and stroke == 'none':
        kind += ' ns'
    keys = KEYS_BY_ID.get(src, [])
    return ' '.join([kind] + ['m-' + k for k in keys]), keys


found = set()


def emit(e, in_clip=False):
    t = local(e.tag)
    if t in ('metadata', 'namedview', 'path-effect', 'linearGradient') or 'inkscape' in e.tag or 'sodipodi' in e.tag:
        return ''
    if t == 'defs':
        inner = ''.join(emit(c) for c in e if local(c.tag) == 'clipPath')
        return '<defs>%s</defs>' % inner if inner else ''
    attrs = []
    if e.get('transform'):
        attrs.append('transform="%s"' % squeeze(e.get('transform')))
    if t == 'clipPath':
        cid = 'bm-c%d' % (len(clip_ids) + 1)
        clip_ids[e.get('id')] = cid
        attrs.append('id="%s"' % cid)
        return '<clipPath %s>%s</clipPath>' % (' '.join(attrs), ''.join(emit(c, True) for c in e))
    cp = e.get('clip-path')
    if cp and cp != 'none':
        attrs.append('clip-path="url(#%s)"' % clip_ids[cp[5:-1]])
    if t == 'g':
        inner = ''.join(emit(c, in_clip) for c in e)
        if not inner:
            return ''
        return '<g %s>%s</g>' % (' '.join(attrs), inner) if attrs else inner
    if t == 'path':
        d = squeeze(e.get('d'))
        if in_clip:
            return '<path %sd="%s"/>' % (''.join(a + ' ' for a in attrs), d)
        cls, keys = classes(e)
        found.update(keys)
        attrs.append('class="%s"' % cls)
        return '<path %s d="%s"/>' % (' '.join(attrs), d)
    return ''


# clipPaths live in <defs>, which comes first, so ids are known before they are referenced.
layer_and_defs = ''.join(emit(c) for c in root)
missing = set(MUSCLES) - found
assert not missing, 'muscle keys with no shape: %s' % sorted(missing)

# Crop to the drawn figures (front on the left, back on the right).
view_box = '6 2 395 346'
out = (
    '// Generated by tools/build_body_map.py from docs/reference/muscles_front_and_back.svg. Do not edit.\n'
    '// Drawing: "Muscles front and back" by OpenStax, Tomáš Kebert and umimeto.org,\n'
    '// https://commons.wikimedia.org/wiki/File:Muscles_front_and_back.svg\n'
    '// Licensed CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Modified: recoloured, simplified and cropped.\n'
    '// This file is under the same licence.\n'
    '// Front view on the left, back view on the right. Muscle shapes carry m-<key> classes (see program/muscles.js).\n\n'
    'export const BODY_VIEWBOX = %s;\n\n'
    'export const BODY_SVG = %s;\n' % (json.dumps(view_box), json.dumps(layer_and_defs))
)
open(OUT, 'w').write(out)
print('wrote %s, %d bytes, keys: %d' % (OUT, len(out), len(found)))
