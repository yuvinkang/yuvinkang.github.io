"""
Drawing set: generates the six blueprint drawings on the home page.

  python3 _tools/sheets.py          (run from the site root)

Writes _includes/sheets/<id>.html (the drawing) and
_includes/sheets/<id>-controls.html (the buttons beside it).
Never hand-edit those outputs: change this file and re-run.
Words (titles, intros, parts lists, notes) live in _data/sheets.yml.

Conventions inside each drawing:
  data-part="key"   a part; hovering it or its parts-list button lights it up.
                    key must match a `parts:` key in _data/sheets.yml.
  class="ln"        visible outline   "th" thin line      "hd" hidden line
  class="cl"        centerline        "dm" dimension      "hx" section hatch
  ids starting rv-, br-, gg-, el-, ch-, dp-, bs- are moved by assets/js/site.js.
"""
import math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import yaml
SHEETS = {sh['id']: sh for sh in yaml.safe_load(open(os.path.join(ROOT, '_data', 'sheets.yml')))}
OUT = os.path.join(ROOT, '_includes', 'sheets')
os.makedirs(OUT, exist_ok=True)

def f(v): return ('%.1f' % v).rstrip('0').rstrip('.')
def L(x1, y1, x2, y2, c='ln', extra=''):
    return f'<line class="{c}" x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2)}" y2="{f(y2)}"{extra}/>'
def R(x, y, w, h, c='ln fl', extra=''):
    return f'<rect class="{c}" x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}"{extra}/>'
def C(cx, cy, r, c='ln', extra=''):
    return f'<circle class="{c}" cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}"{extra}/>'
def P(d, c='ln', extra=''):
    return f'<path class="{c}" d="{d}"{extra}/>'
def pts(p): return ' '.join(f(x) + ',' + f(y) for x, y in p)
def PG(p, c='ln fl', extra=''):
    return f'<polygon class="{c}" points="{pts(p)}"{extra}/>'
def T(x, y, s, c='lab', anchor='start', extra=''):
    a = '' if anchor == 'start' else f' text-anchor="{anchor}"'
    return f'<text class="{c}" x="{f(x)}" y="{f(y)}"{a}{extra}>{s}</text>'
def G(inner, extra=''): return f'<g{extra}>{inner}</g>'
def part(key, inner, extra=''): return f'<g class="pt" data-part="{key}"{extra}>{inner}</g>'

def arrow(x, y, dx, dy, extra=''):
    n = math.hypot(dx, dy); ux, uy = dx / n, dy / n; px, py = -uy, ux
    return PG([(x, y), (x - 7 * ux + 2.3 * px, y - 7 * uy + 2.3 * py), (x - 7 * ux - 2.3 * px, y - 7 * uy - 2.3 * py)], 'ar', extra)

def dimH(x1, x2, y, label, e1=None, e2=None, above=True):
    s = ''
    if e1 is not None: s += L(x1, e1, x1, y + (3 if e1 < y else -3), 'dm')
    if e2 is not None: s += L(x2, e2, x2, y + (3 if e2 < y else -3), 'dm')
    s += L(x1, y, x2, y, 'dm') + arrow(x1, y, -1, 0) + arrow(x2, y, 1, 0)
    return s + T((x1 + x2) / 2, y - 4 if above else y + 11, label, 'lab', 'middle')

def dimV(y1, y2, x, label, e1=None, e2=None, left=True):
    s = ''
    if e1 is not None: s += L(e1, y1, x + (3 if e1 < x else -3), y1, 'dm')
    if e2 is not None: s += L(e2, y2, x + (3 if e2 < x else -3), y2, 'dm')
    s += L(x, y1, x, y2, 'dm') + arrow(x, y1, 0, -1) + arrow(x, y2, 0, 1)
    tx, ty = (x - 4 if left else x + 11), (y1 + y2) / 2
    return s + T(tx, ty, label, 'lab', 'middle', f' transform="rotate(-90 {f(tx)} {f(ty)})"')

def lead(x, y, tx, ty, label, anchor='start'):
    end = 34 if anchor == 'start' else -34
    return (C(x, y, 1.6, 'ar') + L(x, y, tx, ty, 'dm') + L(tx, ty, tx + end, ty, 'dm')
            + T(tx + (2 if anchor == 'start' else -2), ty - 4, label, 'lab s', anchor))

ANCH = []   # anchor points collected while a drawing is built; svg() turns them into notes

def balloon(key, n, x, y, bx, by, follow=None):
    """Mark where a part's note should point. (n, bx, by are kept so old calls still read.)
    follow: 'car' = moves with the chair carriage; 'off' = moves with its electrode layer."""
    if not any(a['key'] == key for a in ANCH):
        ANCH.append(dict(key=key, x=x, y=y, follow=follow))
    return ''

def notes(sid, w, h, y=0):
    """Hand-lettered notes in the side margins, each with a leader line to its part,
    like a 1960s presentation blueprint. Text = part name + spec from _data/sheets.yml."""
    import textwrap, html
    parts = {p['key']: p for p in SHEETS.get(sid, {}).get('parts', [])}
    M, NW, LH, GAP = 190, 176, 18, 10
    out, top, bottom = '', y, y + h
    for side in ('L', 'R'):
        items = sorted([a for a in ANCH if a.get('side', 'L' if a['x'] < w / 2 else 'R') == side and a['key'] in parts], key=lambda a: a['y'])
        blocks, prev = [], -1e9
        for a in items:
            p = parts[a['key']]
            lines = textwrap.wrap(p['name'].upper(), 17)
            hgt = len(lines) * LH
            y0 = max(a['y'] - hgt / 2, prev + GAP)
            blocks.append([a, lines, y0, hgt]); prev = y0 + hgt
        if blocks and prev > y + h - 4:      # push the stack back up if it runs off the bottom
            shift = min(prev - (y + h - 4), blocks[0][2] - (y + 4)) if blocks[0][2] > y + 4 else 0
            for bl in blocks: bl[2] -= shift
        for a, lines, y0, hgt in blocks:
            tx = -M + 4 if side == 'L' else w + 16
            lx = tx + NW + 4 if side == 'L' else tx - 8
            ly = y0 + 8
            fol = f' data-follow="{a["follow"]}" data-ax="{f(a["x"])}" data-ay="{f(a["y"])}" data-key="{a["key"]}"' if a['follow'] else ''
            t = ''.join(f'<tspan x="{f(tx)}" y="{f(y0 + 13 + i * LH)}">{html.escape(l)}</tspan>' for i, l in enumerate(lines))
            ax = a['x'] + (-60 * 0.3 if a['follow'] == 'car' else 0)   # the carriage starts at X = -60
            out += (f'<g class="pt nt-g" data-part="{a["key"]}"><text class="nt">{t}</text>'
                    f'<line class="lead"{fol} x1="{f(lx)}" y1="{f(ly)}" x2="{f(ax)}" y2="{f(a["y"])}"/>'
                    + C(ax, a['y'], 2.2, 'lead-dot') + '</g>')
            top, bottom = min(top, y0 - 6), max(bottom, y0 + hgt + 6)
    return out, (-M, top, w + 2 * M, bottom - top)

def cross(x, y, r): return L(x - r, y, x + r, y, 'cl') + L(x, y - r, x, y + r, 'cl')

NOTES = True    # True puts each part's name in the side margins on a leader line (the Dec 2026 Imperial layout)

def svg(vb, body, label, extra='', sid=None):
    if sid and not NOTES:
        ANCH.clear()
    elif sid:
        x, y, w, h = map(float, vb.split())
        nb, box = notes(sid, w, h, y)
        body += nb
        vb = ' '.join(f(v) for v in box)
        ANCH.clear()
    return (f'<svg class="bp-svg" viewBox="{vb}" role="img" aria-label="{label}"{extra}>\n{body}\n</svg>\n')

def write(name, html):
    with open(os.path.join(OUT, name), 'w') as fh:
        fh.write('{%- comment -%} Generated by _tools/sheets.py. Do not edit. {%- endcomment -%}\n' + html)

def chips(ctl, items, first=0):
    return ''.join(f'<button type="button" class="chip" data-ctl="{ctl}" data-v="{v}" aria-pressed="{"true" if i == first else "false"}">{t}</button>'
                   for i, (v, t) in enumerate(items))

def controls(label, inner):
    return f'<div class="bp-ctl"><p class="bp-ctl-label">{label}</p><div class="bp-chips">{inner}</div></div>\n'

# ══════════════════════════════════════════════════════════════ 1 COVER — Prari rover
def tread(cx, cy, r1, r2, n):
    p = []
    for i in range(n * 2):
        a = i * math.pi / n; r = r1 if i % 2 == 0 else r2
        for k in (-.38, .38):
            b = a + k * math.pi / n
            p.append((cx + r * math.cos(b), cy + r * math.sin(b)))
    return 'M' + 'L'.join(f(x) + ',' + f(y) for x, y in p) + 'Z'

def wheel(cx, cy):
    s = P(tread(cx, cy, 62, 57, 22), 'ln fl') + C(cx, cy, 51, 'th') + C(cx, cy, 40) + C(cx, cy, 34, 'th') + C(cx, cy, 13, 'ln fl')
    for i in range(5):
        a = i * 2 * math.pi / 5 - math.pi / 2
        s += C(cx + 22 * math.cos(a), cy + 22 * math.sin(a), 2.4)
        s += L(cx + 13 * math.cos(a + .3), cy + 13 * math.sin(a + .3), cx + 34 * math.cos(a + .2), cy + 34 * math.sin(a + .2), 'th')
    return s + cross(cx, cy, 72)

def cover():
    GY = 470
    s = R(240, GY, 80, 40, 'ea') + L(40, GY, 500, GY)
    for x in range(46, 500, 14): s += L(x, GY, x - 6, GY + 6, 'th')
    body = PG([(122, 299), (450, 299), (470, 316), (470, 358), (122, 358)]) + L(122, 306, 452, 306, 'th') + L(122, 350, 470, 350, 'th')
    body += R(140, 312, 58, 36, 'hd') + T(169, 334, 'BATT 24V', 'lab s', 'middle')
    for x in (132, 210, 352, 460): body += C(x, 303, 1.4, 'th')
    # side elevation: the soil-probe module hangs in a well at the balance point; the three tools are
    # drawn before the chassis so it covers their tops. site.js moves #rv-shaft by --rv x 46 (= 7.5 cm at 1:12).
    sh = R(262, 318, 4, 124, 'ln fl') + PG([(262, 442), (266, 438), (266, 442)], 'ln fl')             # NIR probe, bevelled tip
    sh += R(275, 318, 4, 124, 'ln fl') + L(275, 439, 279, 439, 'th')                                 # electrode probe, crown
    sh += R(292, 318, 3, 96, 'ln fl') + R(287, 414, 13, 10, 'ln fl') + L(289, 424, 289, 440) + L(293.5, 424, 293.5, 440) + L(298, 424, 298, 440)  # TEROS 12
    s += G(part('probe', sh), ' id="rv-shaft"')
    s += part('chassis', body)
    bay = R(214, 304, 132, 48) + R(220, 310, 120, 36, 'th')
    for x, y in ((219, 309), (341, 309), (219, 347), (341, 347)): bay += C(x, y, 1.8)
    bay += T(310, 332, 'PROBE WELL', 'lab s', 'middle') + L(280, 352, 280, 358, 'th')
    s += part('bay', bay)
    s += part('cam', R(458, 318, 12, 24) + L(461, 321, 467, 339, 'th') + L(461, 329, 466, 339, 'th') + C(464, 312, 2.2))
    m = R(422, 200, 14, 99) + R(400, 172, 58, 28) + L(400, 186, 458, 186, 'th') + R(452, 178, 6, 16) + C(410, 193, 2) + C(420, 193, 2)
    m += R(414, 160, 30, 12) + L(414, 166, 444, 166, 'th') + L(429, 152, 429, 160) + C(429, 151, 2.2)
    m += L(436, 230, 446, 230, 'th') + L(436, 260, 446, 260, 'th') + L(446, 225, 446, 265)
    s += part('mast', m)
    for cx in (170, 424):
        s += part('wheel', L(cx - 6, 358, cx - 4, 395) + L(cx + 6, 358, cx + 4, 395))
    s += part('wheel', wheel(170, 408) + wheel(424, 408))

    # DETAIL C: the soil-probe module (current design), nominal scale ~0.9 unit/mm.
    # #rv-car (carriage + spectrometer + three tools) moves down --rv x 88 units.
    gy, C0 = 440, 250
    d = R(590, gy, 200, 72, 'ea') + L(530, gy, 806, gy)
    for x in range(536, 806, 14): d += L(x, gy, x - 6, gy + 6, 'th')
    st = R(546, 154, 24, 276, 'ln') + L(549, 154, 549, 430, 'th') + L(567, 154, 567, 430, 'th') + L(558, 150, 558, 434, 'cl')
    for y in range(160, 428, 6): st += L(554, y, 562, y + 3, 'th')                          # ball screw
    st += R(544, 128, 28, 26) + L(544, 141, 572, 141, 'th') + R(552, 121, 12, 7) + T(558, 145, 'M', 'lab s', 'middle')
    st += R(540, 430, 36, 8)
    d += part('stage', st)
    fr = R(596, 404, 8, 8, 'hx') + R(619, 404, 55, 8, 'hx') + R(689, 404, 13, 8, 'hx') + L(596, 404, 702, 404) + L(596, 412, 702, 412)
    d += part('nir', fr)
    Y = lambda y: C0 + y
    car = part('stage', R(552, Y(-14), 12, 14) + R(570, Y(-8), 14, 8, 'ln fl') + L(573, Y(-4), 581, Y(-4), 'th'))
    car += part('stage', R(570, Y(0), 200, 8) + L(564, Y(-7), 570, Y(-7)))
    nir = R(596, Y(-34), 50, 34) + T(621, Y(-15), 'NIR SPEC', 'lab s', 'middle') + R(652, Y(-18), 18, 18) + T(661, Y(-22), 'LAMP', 'lab s', 'middle')
    nir += PG([(606, Y(8)), (617, Y(8)), (617, Y(159)), (606, Y(170))])
    nir += P(f'M{f(609)} {f(Y(0))} L{f(609)} {f(Y(163))}', 'hd') + P(f'M{f(661)} {f(Y(0))} L{f(661)} {f(Y(4))} Q{f(661)} {f(Y(14))} {f(614)} {f(Y(20))} L{f(614)} {f(Y(160))}', 'hd')
    nir += L(607.5, Y(168.5), 615.5, Y(160.5), 'ln') + PG([(608.8, Y(166.2)), (613.2, Y(161.8)), (614.6, Y(163.2)), (610.2, Y(167.6))], 'th', ' id="rv-win"')
    car += part('nir', nir)
    ise = R(676, Y(8), 11, 152) + R(675, Y(158), 13, 12) + L(679.5, Y(164), 679.5, Y(170), 'th') + L(683.5, Y(164), 683.5, Y(170), 'th')
    ise += C(679, Y(166.5), 1, 'th') + C(684, Y(166.5), 1, 'th') + L(676, Y(150), 687, Y(150), 'th')
    car += part('ise', ise)
    te = R(748, Y(8), 6, 64) + R(736, Y(72), 30, 30) + L(736, Y(80), 766, Y(80), 'th') + T(751, Y(92), 'T12', 'lab s', 'middle')
    for x in (741, 751, 761): te += PG([(x - 1.2, Y(102)), (x + 1.2, Y(102)), (x, Y(152))])
    car += part('teros', te)
    # the reading, shown once the tools are in (site.js adds .rv-read)
    wx, wy = 611.5, Y(164.5) + 88
    sense = ''.join(f'<path class="nir" style="--i:{i}" d="M{f(wx + 6 + 7 * i)} {f(wy)} A {6 + 7 * i} {6 + 7 * i} 0 0 1 {f(wx)} {f(wy + 6 + 7 * i)}"/>' for i in range(3))
    tx, ty = 681.5, Y(170) + 88
    sense += ''.join(f'<circle class="ion" style="--i:{i}; --dx:{dx}px" cx="{f(tx + dx)}" cy="{f(ty + dy)}" r="1.5"/>' for i, (dx, dy) in enumerate([(-14, 2), (13, 4), (-10, 7), (16, 0), (-17, 5), (11, 8)]))
    sense += (T(592, 522, 'NIR · ORGANIC MATTER, C, TOTAL N, TEXTURE', 'lab s rv-rd') + T(592, 533, 'ISE · NITRATE, pH', 'lab s rv-rd')
              + T(592, 544, 'TEROS 12 · MOISTURE, EC, TEMP.', 'lab s rv-rd') + T(806, 533, 'READING · UNDER 40 S', 'lab s rv-rd rv-rd-t', 'end'))
    d += G(car, ' id="rv-car"') + G(sense, ' class="rv-sense" aria-hidden="true"')
    d += G(dimV(gy, gy + 68, 700, '7.5 CM', 690, None, left=False), ' id="rv-depth" class="rv-dim"')
    d += T(698, 557, 'DETAIL C · SOIL PROBE MODULE · NTS', 'lab', 'middle')
    s += d + T(296, 552, 'SIDE ELEVATION', 'lab', 'middle')
    s += dimH(122, 470, 132, '(1180)', 299, 316) + dimV(160, 470, 512, '(1050)', 444, 486, left=False)
    s += dimV(358, 470, 340, '(380) CLEARANCE', 350, None) + dimH(170, 424, 528, '(860) WHEELBASE', 470, 470, above=False)
    s += lead(128, 372, 64, 330, 'Ø(420) TIRE')
    s += balloon('wheel', 1, 116, 446, 70, 496) + balloon('chassis', 2, 150, 300, 110, 252) + balloon('bay', 3, 330, 306, 300, 262)
    s += balloon('mast', 4, 404, 180, 356, 150) + balloon('probe', 5, 264, 400, 318, 432) + balloon('cam', 6, 470, 330, 494, 284)
    ANCH[-1]['side'] = 'L'
    s += balloon('stage', 7, 572, 140, 0, 0) + balloon('nir', 8, 646, C0 - 20, 0, 0) + balloon('ise', 9, 687, 340, 0, 0) + balloon('teros', 10, 766, 330, 0, 0)
    d2 = svg('0 118 820 442', s, 'Prari rover side elevation, with Detail C of the soil-probe module', sid='cover')
    html = ('<div class="bp-views" data-views>\n<div class="bp-view" data-view="2d">' + d2 + '</div>\n'
            '<div class="bp-view" data-view="3d" hidden><canvas class="cad3d" data-cad="rover" width="820" height="560" aria-label="Rotatable 3D wireframe of the Prari rover"></canvas>'
            '<div class="bp-chips bp-cadviews">' + ''.join(f'<button type="button" class="chip" data-cadview="{v}" aria-pressed="{"true" if v == "iso" else "false"}">{v.title()}</button>' for v in ('iso', 'front', 'side', 'top'))
            + '</div><p class="bp-hint">Drag to rotate · double-click to reset</p></div>\n</div>\n')
    write('cover.html', html)
    c = controls('VIEW', chips('view', [('2d', '2D drawing'), ('3d', '3D model · rotate')]))
    c += controls('SOIL PROBE', '<button type="button" class="chip" data-ctl="rv-probe" aria-pressed="false">Deploy probe</button>')
    write('cover-controls.html', c)

# ══════════════════════════════════════════════════════════════ 2 PROFILE — bioreactor
def profile():
    s = ''
    s += part('jacket', R(288, 470, 5, 86) + R(507, 470, 5, 86) + L(270, 556, 530, 556))
    for x in range(276, 530, 12): s += L(x, 556, x - 5, 562, 'th')
    W = 'hx bp-wall'
    jk = R(274, 200, 6, 240, W) + R(520, 200, 6, 240, W) + R(274, 196, 26, 4, W) + R(500, 196, 26, 4, W)
    jk += P('M274 440 A126 64 0 0 0 526 440 L520 440 A120 58 0 0 1 280 440 Z', W)
    jk += R(244, 420, 30, 10) + R(240, 416, 4, 18) + R(526, 208, 30, 10) + R(556, 204, 4, 18)
    s += part('jacket', jk)
    s += part('vessel', R(294, 130, 6, 310, W) + R(500, 130, 6, 310, W) + P('M294 440 A106 44 0 0 0 506 440 L500 440 A100 40 0 0 1 300 440 Z', W))
    inner = L(300, 172, 500, 172, 'th') + PG([(466, 164), (478, 164), (472, 172)]) + L(468, 176, 476, 176, 'th') + L(470, 179, 474, 179, 'th')
    inner += part('baffle', R(302, 176, 8, 250) + R(490, 176, 8, 250) + L(306, 176, 306, 426, 'cl') + L(494, 176, 494, 426, 'cl'))
    imp = R(397, 112, 6, 290)
    for y in (272, 382):   # blades in .br-bl: site.js 11 turns them with the scroll (side-view foreshortening about the shaft)
        imp += R(389, y - 7, 22, 14) + G(PG([(411, y - 5), (447, y + 5), (447, y + 12), (411, y + 2)]) + PG([(389, y - 5), (353, y + 5), (353, y + 12), (389, y + 2)]), ' class="br-bl"') + C(400, y, 2)
    inner += part('impeller', imp)
    sp = P('M470 130 L470 420 Q470 428 462 428 L350 428') + P('M476 130 L476 420 Q476 434 462 434 L350 434')
    for x in range(356, 460, 12): sp += C(x, 431, 1.6, 'acf')
    bub = ''
    for x in range(360, 456, 16): bub += C(x, 418 - (x % 3) * 6, 2.2, 'th') + C(x + 6, 404 - (x % 5) * 5, 1.6, 'th')
    sp += G(bub, ' class="br-bub"') + G(bub, ' class="br-bub br-bub2"')   # two copies rise in turn as you scroll
    inner += part('sparger', sp)
    pr = ''
    for x, lab in ((330, 'pH'), (446, 'DO')):
        pr += R(x - 8, 82, 16, 14) + R(x - 4, 96, 8, 230) + PG([(x - 4, 326), (x + 4, 326), (x, 336)]) + T(x, 78, lab, 'lab s', 'middle')
    inner += part('probe', pr)
    s += G(inner, ' class="bp-int"')
    hp = R(280, 112, 240, 18, W) + R(276, 118, 8, 16) + R(516, 118, 8, 16)
    for x in (330, 446, 473): hp += R(x - 5, 106, 10, 6)
    s += part('headplate', hp)
    mo = R(370, 40, 60, 56) + R(376, 34, 48, 6) + R(386, 96, 28, 10) + R(392, 106, 16, 6)
    for y in range(48, 92, 7): mo += L(372, y, 428, y, 'th')
    s += part('motor', mo + R(430, 52, 16, 22) + T(400, 30, 'M', 'lab s', 'middle'))
    s += part('valve', R(394, 484, 12, 26) + PG([(386, 512), (414, 528), (414, 512), (386, 528)]) + L(400, 520, 400, 538) + L(392, 538, 420, 538) + R(395, 528, 10, 10))
    s += L(400, 22, 400, 548, 'cl')
    s += G(R(300, 130, 200, 310, 'th') + L(300, 172, 500, 172, 'hd') + T(400, 300, 'EXTERIOR · SECTION A-A HIDDEN', 'lab s', 'middle'), ' class="bp-ext"')
    s += dimH(300, 500, 152, 'T = Ø(160)') + dimV(172, 480, 660, 'H (250)', 500, 400, left=False)
    s += dimV(272, 382, 236, '(90)', 353, 353) + dimV(382, 480, 236, 'C (80)', None, 300) + dimH(353, 447, 400, 'D (80)', above=False)
    s += dimV(34, 556, 196, '(410) OVERALL', 376, 284) + T(400, 576, 'SECTION A-A  ·  SCALE 1:4', 'lab', 'middle') + T(560, 548, 'H/T ≈ 1.5   D/T = 0.5', 'lab s')
    s += L(250, 296, 262, 296) + T(254, 292, 'A') + L(538, 296, 550, 296) + T(544, 292, 'A')
    s += balloon('motor', 1, 430, 66, 592, 56) + balloon('headplate', 2, 520, 122, 600, 112) + balloon('impeller', 3, 446, 280, 600, 250)
    s += balloon('baffle', 4, 498, 330, 600, 320) + balloon('sparger', 5, 440, 431, 600, 430) + balloon('probe', 6, 326, 200, 160, 172)
    s += balloon('jacket', 7, 277, 360, 160, 360) + balloon('vessel', 8, 297, 250, 160, 260) + balloon('valve', 9, 414, 520, 480, 548)
    write('profile.html', svg('0 0 720 590', s, 'Plant cell bioreactor, section A-A', ' data-br', sid='profile'))
    write('profile-controls.html', controls('VIEW', chips('br-view', [('sec', 'Section A-A'), ('ext', 'Exterior')])))

# ══════════════════════════════════════════════════════════════ 3 RESEARCH — gene gun + ECM detail
def research():
    s = ''
    ch = R(70, 70, 10, 450, 'hx') + R(400, 70, 10, 450, 'hx') + R(70, 70, 340, 10, 'hx') + R(70, 510, 340, 10, 'hx')
    ch += L(80, 80, 400, 80, 'th') + L(80, 510, 400, 510, 'th')
    for i, y in enumerate((238, 316, 394, 472)):
        ch += R(80, y, 12, 5) + R(388, y, 12, 5) + T(96, y - 3, f'S{i + 1}', 'lab s')
    s += part('chamber', ch)
    s += part('vac', R(410, 474, 52, 12) + R(462, 468, 6, 24) + L(470, 480, 500, 480, 'hd') + T(414, 502, 'TO VACUUM', 'lab s') + T(414, 513, '(28 inHg)', 'lab s'))
    he = R(230, 22, 20, 58) + L(250, 30, 470, 30) + L(250, 36, 464, 36) + R(320, 20, 26, 26) + L(333, 14, 333, 20) + T(333, 12, 'SOL', 'lab s', 'middle')
    he += C(470, 62, 24, 'ln fl') + C(470, 62, 20, 'th')
    for i in range(11):
        a = math.radians(-225 + i * 27)
        he += L(470 + 16 * math.cos(a), 62 + 16 * math.sin(a), 470 + 20 * math.cos(a), 62 + 20 * math.sin(a), 'th')
    a = math.radians(-225 + 1100 / 2000 * 270)
    he += L(470, 62, 470 + 17 * math.cos(a), 62 + 17 * math.sin(a), 'ln ac', ' id="gg-needle"') + C(470, 62, 2, 'acf')
    he += L(470, 30, 470, 38) + T(500, 66, '0–2000 PSI', 'lab s') + T(500, 32, 'He')
    s += part('helium', he)
    s += part('disk', R(218, 80, 44, 18) + L(214, 98, 266, 98, 'ln ac') + T(272, 101, '1,100 PSI DISK', 'lab s', 'start', ' id="gg-disk"'))
    mla = R(196, 114, 88, 50, 'th') + R(200, 124, 80, 6) + L(206, 128, 274, 128)
    for x in range(212, 272, 6): mla += C(x, 126, 1.1, 'acf')
    s += part('macro', mla)
    ss = L(200, 160, 280, 160) + L(200, 163, 280, 163, 'th')
    for x in range(204, 280, 6): ss += L(x, 158, x, 165, 'th')
    s += part('screen', ss)
    tg = R(92, 0, 296, 6, 'hx') + P('M188 0 L188 -12 M292 0 L292 -12') + L(188, -2, 292, -2) + L(192, -5, 288, -5, 'ln ac') + T(300, -6, 'ONION EPIDERMIS', 'lab s')
    s += part('target', tg, ' id="gg-target" transform="translate(0 316)"')
    s += f'<polyline class="hd" id="gg-cone" points="200,311 240,164 280,311"/>' + L(240, 20, 240, 505, 'cl')
    s += dimV(98, 128, 176, '(6)', 214, 196) + dimV(128, 160, 176, '(8)', None, 196)
    s += L(296, 160, 340, 160, 'dm') + L(296, 0, 340, 0, 'dm', ' id="gg-dext" transform="translate(0 311)"')
    s += L(332, 160, 332, 311, 'dm', ' id="gg-dline"') + arrow(332, 160, 0, -1) + arrow(332, 311, 0, 1, ' id="gg-darrow"')
    s += T(344, 239.5, 'd = 6 CM', 'lab', 'start', ' id="gg-dtxt"') + T(240, 545, 'SECTION THROUGH CHAMBER  ·  SCALE 1:3', 'lab', 'middle')
    nt = R(486, 96, 314, 168, 'th') + T(498, 120, 'NOTE 3 · TEST RESULT (KANG, DOWNEY &amp; NG)', 'lab hi') + T(498, 144, '31 BOMBARDMENTS · GUS SCREEN')
    for i in range(1, 5): nt += T(498, 144 + i * 24, '', 'lab', 'start', f' id="gg-l{i}"')
    s += nt
    dx = R(486, 330, 314, 190, 'th') + T(498, 350, 'DETAIL B · ECM SCAFFOLD IN WOUND BED · NTS')
    for x0, x1 in ((496, 590), (700, 790)):
        dx += R(x0, 400, x1 - x0, 14) + R(x0, 414, x1 - x0, 60, 'hx')
        for x in range(x0 + 6, x1, 10): dx += C(x, 407, 3, 'th')
    dx += R(496, 474, 294, 36)
    for x in range(504, 790, 14): dx += C(x, 492, 6, 'th')
    s += dx + L(590, 400, 590, 474) + L(700, 400, 700, 474)
    def wav(y, dy): return ' '.join(f'{590 + i * 5},{y + (dy if i % 2 else 0)}' for i in range(23))
    sc = R(590, 452, 110, 22) + f'<polyline class="ln thick" id="gg-ap" points="590,452 700,452"/>'
    sc += f'<polyline class="th" id="gg-b1" points="{wav(470, -3)}"/><polyline class="th" id="gg-b2" points="{wav(465, -3)}"/>'
    s += part('ecm', sc)
    s += T(498, 396, 'EPIDERMIS', 'lab s') + T(498, 470, 'DERMIS', 'lab s') + T(498, 506, 'HYPODERMIS', 'lab s')
    s += T(645, 446, 'APICAL SIDE UP', 'lab s hi', 'middle', ' id="gg-side"') + dimH(590, 700, 384, 'WOUND BED', 400, 400)
    s += balloon('helium', 1, 448, 64, 430, 106) + balloon('disk', 2, 218, 92, 40, 98) + balloon('macro', 3, 200, 127, 40, 130)
    s += balloon('screen', 4, 200, 161, 40, 162) + balloon('target', 5, 110, 320, 40, 300) + balloon('chamber', 6, 75, 440, 40, 440)
    s += balloon('vac', 7, 440, 474, 440, 446) + balloon('ecm', 8, 646, 463, 760, 434)
    write('research.html', svg('0 0 820 560', s, 'Helium biolistic delivery system and ECM scaffold detail', ' data-gg', sid='research'))
    c = controls('RUPTURE DISK', chips('gg-psi', [('1100', '1,100 psi'), ('1350', '1,350 psi')]))
    c += controls('TARGET SHELF', chips('gg-shelf', [('0', 'S1 · 3 cm'), ('1', 'S2 · 6 cm'), ('2', 'S3 · 9 cm'), ('3', 'S4 · 12 cm')], 1))
    c += controls('SCAFFOLD', '<button type="button" class="chip" data-ctl="gg-flip" aria-pressed="false">Flip: basal side up</button>')
    write('research-controls.html', c)

# ══════════════════════════════════════════════════════════════ 4 EXPERIENCE — ECG electrode
def experience():
    def lay(key, inner, off): return part(key, inner, f' data-off="{off}"')
    s = L(300, 36, 300, 330, 'cl')
    s += lay('stud', P('M288 60 L312 60 L314 66 L314 80 L307 84 L307 96 L330 96 L330 102 L270 102 L270 96 L293 96 L293 84 L286 80 L286 66 Z', 'hx') + balloon('stud', 1, 314, 72, 360, 84, follow='off'), 176)
    s += lay('backing', R(170, 132, 260, 6) + R(293, 132, 14, 6, 'ln') + T(436, 138, 'PRINTED BACKING', 'lab s') + balloon('backing', 2, 180, 132, 130, 116, follow='off'), 146)
    s += lay('foam', R(170, 168, 100, 16, 'hx') + R(330, 168, 100, 16, 'hx') + L(170, 184, 270, 184, 'ln ac') + L(330, 184, 430, 184, 'ln ac') + balloon('foam', 3, 180, 176, 130, 170, follow='off'), 116)
    s += lay('sensor', P('M272 216 L328 216 L328 222 L272 222 Z', 'ln fl') + P('M292 216 L294 204 L306 204 L308 216') + L(274, 219, 326, 219, 'th') + balloon('sensor', 4, 276, 219, 130, 222, follow='off'), 56)
    gl = R(264, 248, 72, 20)
    for x in range(270, 334, 8):
        for y in (253, 259, 265): gl += C(x + (y % 2) * 3, y, 1.1, 'th')
    s += lay('gel', gl + balloon('gel', 5, 266, 258, 130, 262, follow='off'), 32)
    s += lay('liner', R(160, 300, 280, 4) + P('M440 300 L470 296 L470 308 L440 304', 'ln fl') + T(474, 306, 'PULL TAB', 'lab s') + balloon('liner', 6, 170, 302, 130, 300, follow='off'), 0)
    s += G(L(270, 102, 270, 300, 'hd') + L(330, 102, 330, 300, 'hd') + L(170, 138, 170, 300, 'hd') + L(430, 138, 430, 300, 'hd'), ' id="el-assy"')
    s += dimH(170, 430, 336, 'Ø(50) OVERALL', 304, 304, above=False) + dimH(264, 336, 364, 'Ø(16) GEL', 300, 300, above=False)
    s += G(lead(312, 70, 380, 56, 'Ø(3.9) STUD'), ' id="el-studlead"') + T(300, 396, 'EXPLODED SECTION  ·  SCALE NTS', 'lab', 'middle', ' id="el-lab"')
    tz = P('M566 92 C600 70 650 64 680 64 C710 64 760 70 794 92 L800 150 C792 210 790 270 784 330 L576 330 C570 270 568 210 560 150 Z')
    tz += L(680, 120, 680, 250, 'th') + L(664, 120, 696, 120, 'th')
    for y in (150, 176, 202, 228):
        tz += P(f'M600 {y} C630 {y + 10} 660 {y + 6} 676 {y + 4}', 'th') + P(f'M760 {y} C730 {y + 10} 700 {y + 6} 684 {y + 4}', 'th')
    s += tz + T(680, 52, '12-LEAD PLACEMENT · FRONT', 'lab', 'middle')
    ld = ''
    for name, x, y in (('V1', 668, 204), ('V2', 692, 204), ('V3', 714, 218), ('V4', 738, 230), ('V5', 762, 234), ('V6', 784, 238), ('RA', 590, 98), ('LA', 770, 98), ('RL', 604, 316), ('LL', 756, 316)):
        ld += C(x, y, 5, 'ln fl') + C(x, y, 1.6, 'acf') + T(x, y - 8, name, 'lab s', 'middle')
    s += part('leads', ld) + balloon('leads', 7, 784, 238, 808, 278)
    write('experience.html', svg('0 0 820 410', s, 'ECG electrode, exploded section, and 12-lead placement', ' data-el', sid='experience'))
    write('experience-controls.html', controls('ELECTRODE', chips('el-view', [('ex', 'Exploded'), ('as', 'Assembled')])))

# ══════════════════════════════════════════════════════════════ 5 PROJECTS — transfer chair + dispenser (dims from _tools/cad)
def projects():
    S = 0.3
    def px(x): return 330 + S * x
    def py(z): return 480 - S * z
    def tube(p, q, w):
        (x1, y1), (x2, y2) = p, q
        dx, dy = x2 - x1, y2 - y1; n = math.hypot(dx, dy); nx, ny = -dy / n * w / 2, dx / n * w / 2
        return PG([(x1 + nx, y1 + ny), (x2 + nx, y2 + ny), (x2 - nx, y2 - ny), (x1 - nx, y1 - ny)])
    s = L(30, 480, 330, 480) + L(640, 480, 660, 480)
    for x in range(36, 330, 14): s += L(x, 480, x - 6, 486, 'th')
    s += R(px(0), py(560), S * 110, S * 560, 'hx') + R(px(110), py(130), 640 - px(110), S * 130, 'hx')
    s += P(f'M640 {f(py(130) - 4)} L646 {f(py(100))} L634 {f(py(60))} L646 {f(py(30))} L640 480', 'th')
    s += T(352, 300, 'TUB WALL', 'lab s', 'middle') + T(560, 436, 'TUB FLOOR', 'lab s', 'middle')
    fr = R(px(-770), py(470) - 5, S * 1540, 10) + L(px(-770), py(470), px(770), py(470), 'th')
    fr += C(px(-730), py(470), 4, 'ln fl') + C(px(730), py(470), 4, 'ln fl') + C(px(0), py(470) + 12, 3) + T(px(0) + 6, py(470) + 22, 'FOLD HINGE', 'lab s')
    s += part('frame', fr)
    lg = ''
    for sx in (-1, 1):
        ground = 0 if sx < 0 else 130
        top, bot = (px(sx * 630), py(470)), (px(sx * 676), py(ground + 58))
        lo = (bot[0] + (top[0] - bot[0]) * .62, bot[1] + (top[1] - bot[1]) * .62)
        up = (bot[0] + (top[0] - bot[0]) * .44, bot[1] + (top[1] - bot[1]) * .44)
        lg += tube(bot, lo, 10) + tube(up, top, 8)
        Lm = math.hypot(top[0] - bot[0], top[1] - bot[1]); ux, uy = (top[0] - bot[0]) / Lm, (top[1] - bot[1]) / Lm
        for i in range(4 if sx > 0 else 6):
            d = (74 + i * 26) * S
            lg += C(bot[0] + ux * d, bot[1] + uy * d, 1.6)
        pin = (74 + (1 if sx > 0 else 2) * 26) * S
        lg += R(bot[0] + ux * pin - 9, bot[1] + uy * pin - 1.6, 18, 3.2)
        lg += PG([(bot[0] - 7, bot[1]), (bot[0] + 7, bot[1]), (bot[0] + 10, py(ground)), (bot[0] - 10, py(ground))], 'hx')
    s += part('legs', lg)
    y0 = py(470)
    dr = R(px(-760), y0 + 6, 34, 26) + R(px(-760) + 34, y0 + 10, 8, 18) + C(px(-760) + 17, y0 + 19, 8) + C(px(-760) + 17, y0 + 19, 3)
    dr += C(px(760) - 6, y0 + 19, 8, 'ln fl') + C(px(760) - 6, y0 + 19, 2.4)
    dr += L(px(-760) + 17, y0 + 11, px(760) - 6, y0 + 11, 'hd') + L(px(-760) + 17, y0 + 27, px(760) - 6, y0 + 27, 'hd')
    for x in range(int(px(-760)) + 4, int(px(-760)) + 32, 5): dr += L(x, y0 + 8, x, y0 + 30, 'th')
    s += part('drive', dr)
    car = R(px(-150), py(532), S * 300, py(487) - py(532)) + C(px(-100), y0 - 6, 5, 'ln fl') + C(px(100), y0 - 6, 5, 'ln fl') + L(px(0), py(487), px(0), y0 + 11)
    car += T(px(0), py(532) + 10, 'CARRIAGE', 'lab s', 'middle')
    cg = part('drive', car)
    seat = R(px(-200), py(578), S * 400, S * 26) + R(px(-14), py(552), 28, 6)
    for x in range(-160, 170, 40): seat += L(px(x), py(574), px(x), py(556), 'th')
    seat += C(px(0), py(545), 4) + T(px(0) + 8, py(545) + 3, '8 × 45°', 'lab s')
    tg = part('seat', seat)
    bkx = px(-200)
    bk = PG([(bkx, py(578)), (bkx - 14, py(578) - 144), (bkx - 6, py(578) - 144), (bkx + 8, py(578))]) + C(bkx + 2, py(578) - 6, 4) + C(bkx + 2, py(578) - 6, 8, 'th')
    bk += R(bkx - 2, py(578) - 72, px(80) - bkx, 6) + L(px(60), py(578) - 66, px(60), py(578)) + C(bkx + 4, py(578) - 69, 2.6)
    tg += part('back', bk)
    pv = (px(200), py(552))
    ls = (f'<g id="ch-leg" data-px="{f(pv[0])}" data-py="{f(pv[1])}" transform="rotate(-84 {f(pv[0])} {f(pv[1])})">'
          + R(pv[0] - 4, pv[1], 8, 114) + R(pv[0] - 4, pv[1] + 108, 32, 6) + R(pv[0] - 10, pv[1] + 30, 20, 40) + L(pv[0] - 10, pv[1] + 50, pv[0] + 10, pv[1] + 50, 'th') + '</g>')
    tg += part('legrest', ls + C(pv[0], pv[1], 3.2, 'ln fl'))
    cg += f'<g id="ch-turn" data-cx="{f(px(0))}">' + tg + '</g>'   # site.js 11 turns the seat about its post as you scroll
    cg += balloon('seat', 4, px(-120), py(578), px(-150), 222, 'car') + balloon('back', 5, px(-260), py(578) - 120, px(-330), 200, 'car') + balloon('legrest', 6, px(220), py(552), px(330), 380, 'car')
    s += f'<g id="ch-car" transform="translate({f(-60 * S)} 0)">' + cg + '</g>'
    s += L(px(0), 200, px(0), 500, 'cl') + T(px(0), 196, 'WALL PLANE', 'lab s', 'middle')
    s += dimV(py(560), 480, 300, '560 RIM', px(0) - 2, None) + dimV(py(470), 480, 62, '470', px(-770), None)
    s += dimH(px(0), px(110), 500, '110', 480, 480, above=False) + dimV(py(130), 480, 622, '130', 600, None, left=False)
    s += dimH(px(-770), px(770), 526, '1540 RAILS', 480, None, above=False)
    s += T(330, 548, 'SIDE ELEVATION · CARRIAGE AT X = <tspan id="ch-x">-60</tspan> · SCALE 1:10', 'lab', 'middle')
    s += balloon('frame', 1, px(-500), y0 - 5, px(-560), 300) + balloon('legs', 2, px(-660), py(200), 30, 380)
    s += balloon('drive', 3, px(-760) + 17, y0 + 30, 120, 430)
    K, ox, base = 1.3, 700, 480
    def dx(x): return ox + K * x
    def dz(z): return base - K * z
    hw, hh = 62 * K, 118 * K
    hs = f'<rect class="ln fl" x="{f(ox)}" y="{f(base - hh)}" width="{f(hw)}" height="{f(hh)}" rx="{f(11 * K)}"/>'
    hs += f'<rect class="th" x="{f(ox + 2 * K)}" y="{f(base - hh + 2 * K)}" width="{f(hw - 4 * K)}" height="{f(hh - 4 * K)}" rx="{f(9 * K)}"/>'
    hs += PG([(dx(16), dz(118)), (dx(46), dz(118)), (dx(43), dz(134)), (dx(19), dz(134))]) + R(dx(22.5), dz(134), 17 * K, 9, 'hd')
    hs += R(dx(14), dz(95.5), 34 * K, 15 * K, 'ln') + T(dx(31), dz(88) + 4, 'DAY 1', 'lab', 'middle', ' id="dp-day"')
    s += part('housing', hs)
    cx, cz = dx(31), dz(42)
    car = C(cx, cz, 21 * K, 'ln fl') + C(cx, cz, 13 * K, 'th')
    for i in range(28):
        a = i * 2 * math.pi / 28 - math.pi / 2
        car += C(cx + 17 * K * math.cos(a), cz + 17 * K * math.sin(a), 2.3, 'acf' if i == 0 else 'ln')
    s += part('carousel', f'<g class="dp-rot" data-cx="{f(cx)}" data-cy="{f(cz)}">' + car + '</g>')
    rp = []
    for i in range(56):
        a = i * math.pi / 28; r = 9 * K if i % 2 == 0 else 7 * K
        rp.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    rt = f'<g class="dp-rot" data-cx="{f(cx)}" data-cy="{f(cz)}">' + PG(rp) + C(cx, cz, 2.5) + '</g>'
    rt += L(dx(54), dz(30), cx + 9 * K, cz + 3) + C(dx(54), dz(30), 2.2, 'ln fl') + P(f'M{f(dx(54))} {f(dz(30) - 3)} q6 -4 0 -8 q-6 -4 0 -8', 'th')
    s += part('ratchet', rt) + part('lever', R(dx(62), dz(70), 6, 50) + C(dx(62) + 3, dz(70) + 44, 2.2))
    s += L(cx, dz(118) - 30, cx, base + 10, 'cl') + L(cx - 40, cz, cx + 40, cz, 'cl')
    s += dimH(ox, ox + hw, 506, '62', base, base, above=False) + dimV(base - hh, base, 860, '118', ox + hw, ox + hw, left=False)
    s += lead(cx - 15, cz + 22, 684, 410, 'Ø42 · 28 POCKETS', 'end') + T(cx, 540, 'DISPENSER · SECTION B-B · 1:1', 'lab', 'middle')
    s += T(cx, 552, 'STEP 1 OF 4', 'lab s', 'middle', ' id="dp-step"')
    s += balloon('housing', 7, dx(46), dz(126), 840, 230) + balloon('carousel', 8, cx + 20, cz - 20, 840, 320)
    s += balloon('ratchet', 9, dx(54), dz(30), 840, 430) + balloon('lever', 10, dx(68), dz(60), 840, 380)
    write('projects.html', svg('0 0 880 560', s, 'Powered bath transfer chair and stepwise-dosing nicotine dispenser', ' data-ch', sid='projects'))
    c = ('<div class="bp-ctl"><label class="bp-ctl-label" for="ch-travel">SEAT CARRIAGE · X = <span data-ch-x>-60</span> MM</label>'
         '<input id="ch-travel" type="range" min="-520" max="520" step="10" value="-60" data-ctl="ch-travel"></div>\n')
    c += controls('ACTIONS', '<button type="button" class="chip" data-ctl="ch-leg" aria-pressed="true">Leg support raised</button>'
                  '<button type="button" class="chip" data-ctl="dp-press">Press dispenser lever</button>')
    write('projects-controls.html', c)

# ══════════════════════════════════════════════════════════════ 6 PERSONAL — double bass
def personal():
    half = 'M276 207 C300 212 322 236 332 262 C340 282 340 305 328 330 C318 340 314 350 315 362 C316 376 322 386 331 392 C352 410 362 440 358 470 C352 510 310 540 260 540'
    mir = ' transform="translate(520 0) scale(-1 1)"'
    b = P(half) + P(half, 'ln', mir)
    b += P(half, 'th', ' transform="translate(260 373) scale(.955) translate(-260 -373)"') + P(half, 'th', ' transform="translate(260 373) scale(-.955 .955) translate(-260 -373)"')
    fh = 'M292 366 C304 378 284 398 296 412 C308 426 290 440 302 452'
    b += P(fh) + C(291, 364, 3) + C(303, 454, 3) + L(294, 409, 300, 407)
    b += P(fh, 'ln', mir) + C(229, 364, 3) + C(217, 454, 3) + L(226, 409, 220, 407)
    s = part('top', b)
    s += part('board', PG([(252, 112), (268, 112), (275, 352), (245, 352)]) + L(250, 112, 270, 112) + L(251, 116, 269, 116, 'th') + P('M252 112 L246 207', 'th') + P('M268 112 L274 207', 'th'))
    pg = R(251, 50, 18, 62) + R(255, 56, 10, 50, 'th') + C(260, 40, 15, 'ln fl') + C(260, 40, 10, 'th') + C(262, 38, 5, 'th') + C(263, 37, 1.6)
    for y in (66, 92):
        for sg in (-1, 1):
            x0 = 269 if sg > 0 else 251
            pg += R(min(x0, x0 + sg * 6), y - 6, 6, 12) + L(x0 + sg * 6, y, x0 + sg * 16, y)
            pg += f'<ellipse class="ln fl" cx="{f(x0 + sg * 24)}" cy="{y}" rx="9" ry="6"/>'
        pg += C(260, y, 4, 'th')
    s += part('scroll', pg)
    s += part('bridge', P('M238 430 Q260 424 282 430 L279 446 L269 446 L267 440 L253 440 L251 446 L241 446 Z', 'ln fl') + C(260, 436, 2.4, 'th'))
    s += part('tail', PG([(250, 462), (270, 462), (277, 522), (243, 522)]) + L(252, 470, 268, 470, 'th') + L(250, 528, 270, 528) + P('M246 522 Q260 534 274 522', 'th'))
    s += part('endpin', R(257, 540, 6, 30) + R(255, 566, 10, 8, 'hx') + C(260, 543, 4, 'ln fl'))
    strs = [('E', 41.2, (254, 112), (247, 430), (252, 462)), ('A', 55.0, (258, 112), (255.7, 428), (257, 462)),
            ('D', 73.42, (262, 112), (264.3, 428), (263, 462)), ('G', 98.0, (266, 112), (273, 430), (268, 462))]
    st = ''
    for n, hz, a, bb, c in strs:
        p = pts((a, bb, c))
        st += f'<polyline class="th bs-str" data-n="{n}" points="{p}"/><polyline class="hit" data-pluck="{n}" data-hz="{hz}" points="{p}"/>'
    s += part('strings', st) + L(260, 20, 260, 586, 'cl')
    s += dimV(26, 574, 70, '(1800) OVERALL', 248, 255) + dimV(207, 540, 120, '(1110) BODY', 270, 250)
    s += dimV(112, 430, 440, '(1060) STRING LENGTH', 270, 282, left=False) + dimH(182, 338, 176, '(520) UPPER BOUT', 290, 290)
    s += dimH(161, 359, 588, '(660) LOWER BOUT', 470, 470, above=False) + T(260, 14, 'FRONT ELEVATION · SCALE 1:10', 'lab', 'middle')
    dc = R(500, 70, 300, 300, 'th') + T(512, 88, 'DETAIL C · BRIDGE · 2:1')
    dc += P('M540 150 Q640 118 740 150 L736 175 C720 182 712 200 712 214 L712 300 L676 300 L670 286 L610 286 L604 300 L568 300 L568 214 C568 200 560 182 544 175 Z', 'ln fl')
    dc += P('M628 222 C620 206 640 196 640 212 C640 196 660 206 652 222 L640 240 Z') + P('M590 236 C584 254 600 262 606 250') + P('M690 236 C696 254 680 262 674 250')
    nx = [565, 613, 667, 715]
    ny = [150 - 16 * (1 - ((x - 640) / 100) ** 2) - 2 for x in nx]
    for x, y in zip(nx, ny): dc += C(x, y, 3.4)
    dc += dimH(565, 613, 108, '(34)', ny[0] - 5, ny[1] - 5) + dimH(613, 667, 108, '(34)', ny[1] - 5, ny[2] - 5) + dimH(667, 715, 108, '(34)', ny[2] - 5, ny[3] - 5)
    dc += dimV(122, 300, 760, '(165)', 650, 712, left=False)
    for i, n in enumerate('EADG'): dc += T(nx[i], 162 + (12 if i in (0, 3) else 22), n, 'lab s', 'middle')
    s += part('bridge', dc)
    s += balloon('scroll', 1, 276, 40, 330, 44) + balloon('board', 2, 272, 220, 360, 196) + balloon('top', 3, 340, 300, 400, 300)
    s += balloon('bridge', 4, 282, 436, 400, 456) + balloon('tail', 5, 276, 500, 360, 520) + balloon('endpin', 6, 263, 556, 330, 562) + balloon('strings', 7, 266, 160, 340, 136)
    write('personal.html', svg('0 0 800 600', s, 'Double bass, front elevation, with bridge detail', ' data-bs', sid='personal'))
    write('personal-controls.html', controls('PLUCK A STRING', ''.join(
        f'<button type="button" class="chip" data-pluck="{n}" data-hz="{hz}">{n} · {hz:.1f} Hz</button>' for n, hz, *_ in strs)))

for fn in (cover, profile, research, experience, projects, personal):
    fn()
print('wrote', sorted(os.listdir(OUT)))
