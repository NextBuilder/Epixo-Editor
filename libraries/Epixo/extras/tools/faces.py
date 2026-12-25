# Draws the two number faces of the library, Volt and Segment, and saves their outlines to faces.json.
# Needs: pip install skia-pathops
import json, math, os
import pathops

UP = 1000


def loops(path):
    out, now = [], None
    for verb, pts in path.segments:
        if verb == 'moveTo':
            now = [[*pts[0], 1]]
            out.append(now)
        elif verb == 'lineTo':
            now.append([*pts[0], 1])
        elif verb == 'qCurveTo':
            for p in pts[:-1]:
                now.append([*p, 0])
            now.append([*pts[-1], 1])
        elif verb == 'curveTo':
            raise ValueError('cubic')
    for l in out:
        if len(l) > 1 and l[0] == l[-1]:
            l.pop()
    return [[[round(x), round(y), on] for x, y, on in l] for l in out]


# Turns lines with rounded corners into an outline. Points are (x, y) or (x, y, radius of the corner).
def stroke(lines, w, closed=()):
    total = pathops.Path()
    for i, pts in enumerate(lines):
        p = pathops.Path()
        pen = p.getPen()
        shut = i in closed
        n = len(pts)

        def cut(a, b, r):
            d = math.dist(a[:2], b[:2])
            return (a[0] + (b[0] - a[0]) * r / d, a[1] + (b[1] - a[1]) * r / d)
        if shut:
            pen.moveTo(cut(pts[0], pts[1], pts[0][2]))
            order = list(range(1, n)) + [0]
        else:
            pen.moveTo(pts[0][:2])
            order = list(range(1, n))
        for k in order:
            q = pts[k]
            last = not shut and k == n - 1
            if last or len(q) < 3 or not q[2]:
                pen.lineTo(q[:2])
                continue
            a, b = cut(q, pts[k - 1], q[2]), cut(q, pts[(k + 1) % n], q[2])
            pen.lineTo(a)
            k1 = .5523
            pen.curveTo((a[0] + (q[0] - a[0]) * k1, a[1] + (q[1] - a[1]) * k1), (b[0] + (q[0] - b[0]) * k1, b[1] + (q[1] - b[1]) * k1), b)
        if shut:
            pen.closePath()
        else:
            pen.endPath()
        p.stroke(w, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
        p.convertConicsToQuads(.5)
        pathops.union([p], total.getPen()) if i == 0 else total.addPath(p) if hasattr(total, 'addPath') else p.draw(total.getPen())
    total.simplify(fix_winding=True, keep_starting_points=False)
    # Skia keeps cubics from the stroked corners, so they become quadratic here.
    from fontTools.pens.cu2quPen import Cu2QuPen
    res = pathops.Path()
    total.draw(Cu2QuPen(res.getPen(), .8, all_quadratic=True))
    return loops(res)


def volt(w):
    H, W, r = 700 - w, 400 - w * .28, 124
    o = w / 2
    m = H / 2
    side = 48
    adv = W + w + 2 * side
    X = lambda x: x + side + o
    Y = lambda y: y - 700 + o
    P = lambda *q: [(X(p[0]), Y(p[1]), *p[2:]) for p in q]
    g = {}
    ring = P((0, 0, r), (W, 0, r), (W, H, r), (0, H, r))
    g['0'] = stroke([ring], w, (0,))
    g['1'] = stroke([P((W * .16, H * .17), (W * .56, 0, 34), (W * .56, H))], w)
    g['2'] = stroke([P((0, H * .16), (0, 0, H * .15), (W, 0, r), (W, m, r), (0, m, r), (0, H, 30), (W, H))], w)
    g['3'] = stroke([P((0, H * .16), (0, 0, H * .15), (W, 0, r), (W, m, r * .8), (W * .3, m)), P((W * .5, m), (W, m, r * .8), (W, H, r), (0, H, H * .15), (0, H * .84))], w)
    g['4'] = stroke([P((0, 0), (0, H * .58, r * .8), (W, H * .58)), P((W, 0), (W, H))], w)
    g['5'] = stroke([P((W * .96, 0), (0, 0, 30), (0, m, 30), (W, m, r), (W, H, r), (0, H, H * .15), (0, H * .84))], w)
    g['6'] = stroke([P((W, H * .16), (W, 0, H * .15), (0, 0, r), (0, m), (0, H * .75)), P((0, m, r * .3), (W, m, r), (W, H, r), (0, H, r))], w, (1,))
    g['7'] = stroke([P((0, 0), (W, 0, 60), (W * .36, H))], w)
    g['8'] = stroke([P((0, 0, r), (W, 0, r), (W, m, r * .7), (0, m, r * .7)), P((0, m, r * .7), (W, m, r * .7), (W, H, r), (0, H, r))], w, (0, 1))
    g['9'] = stroke([P((0, H * .84), (0, H, H * .15), (W, H, r), (W, m), (W, H * .25)), P((0, 0, r), (W, 0, r), (W, m, r * .3), (0, m, r))], w, (1,))
    out = {ord(c): [round(adv), l] for c, l in g.items()}
    V = W * 1.12
    out[ord('V')] = [round(V + w + side), stroke([[(side / 2 + o, Y(0)), (side / 2 + o + V / 2, Y(H)), (side / 2 + o + V, Y(0))]], w)]
    out[ord('A')] = [round(V + w + side), stroke([[(side / 2 + o, Y(H)), (side / 2 + o + V / 2, Y(0)), (side / 2 + o + V, Y(H))], [(side / 2 + o + V * .2, Y(H * .66)), (side / 2 + o + V * .8, Y(H * .66))]], w)]
    q = W * 1.62
    out[ord('W')] = [round(q + w + side), stroke([[(side / 2 + o, Y(0)), (side / 2 + o + q * .24, Y(H)), (side / 2 + o + q * .5, Y(H * .22)), (side / 2 + o + q * .76, Y(H)), (side / 2 + o + q, Y(0))]], w)]
    out[ord('C')] = [round(adv), stroke([P((W, H * .2), (W, 0, H * .18), (0, 0, r), (0, H, r), (W, H, H * .18), (W, H * .8))], w)]
    out[ord('F')] = [round(adv * .94), stroke([P((W * .94, 0), (0, 0, 30), (0, H)), P((0, m), (W * .76, m))], w)]
    dot = lambda x, y: [(x, y), (x + .01, y)]
    s = side * .7 + o * 1.06
    fat = w * 1.08
    out[ord('.')] = [round(2 * s), stroke([dot(s, -fat / 2)], fat)]
    out[ord(',')] = [round(2 * s), stroke([[(s, -fat / 2), (s - w * .35, w * .6)]], w * .9)]
    out[ord(':')] = [round(2 * s), stroke([dot(s, -170), dot(s, -530)], fat)]
    out[ord('-')] = [round(W * .62 + w + 2 * side), stroke([[(side + o, -350), (side + o + W * .62, -350)]], w)]
    out[0x2212] = out[ord('-')]
    out[ord('+')] = [round(W * .8 + w + 2 * side), stroke([[(side + o, -350), (side + o + W * .8, -350)], [(side + o + W * .4, -350 - W * .4), (side + o + W * .4, -350 + W * .4)]], w)]
    out[ord('/')] = [round(W * .7 + w + side), stroke([[(side / 2 + o, 40), (side / 2 + o + W * .7, -740)]], w * .8)]
    d = w * .72
    c = lambda x, y, q: [(x, y, q * .98), (x + 2 * q, y, q * .98), (x + 2 * q, y + 2 * q, q * .98), (x, y + 2 * q, q * .98)]
    q = 82
    out[ord('%')] = [round(560 + d + 2 * side), stroke([c(side + d / 2, -700 + d / 2, q), c(side + d / 2 + 560 - 2 * q, -d / 2 - 2 * q, q), [(side + d / 2 + 90, -d / 2 - 10), (side + d / 2 + 470, -700 + d / 2 + 10)]], d, (0, 1))]
    out[0xB0] = [round(2 * q + d + side), stroke([c(side / 2 + d / 2, -700 + d / 2, q)], d, (0,))]
    out[32] = [260, []]
    return {'upm': UP, 'up': 860, 'down': 140, 'gap': 0, 'cap': 700, 'small': 0, 'glyphs': out}


def segment():
    # a b c d e f g, with cut corners and small gaps, leaning a little like the glass ones.
    W, H, t, gap = 400, 700, 92, 9
    lean = lambda x, y: (round(x + 40 - y * .12), round(y))

    def bar(x0, x1, y):
        h = t / 2
        return [(x0 + gap, y), (x0 + gap + h, y - h), (x1 - gap - h, y - h), (x1 - gap, y), (x1 - gap - h, y + h), (x0 + gap + h, y + h)]

    def post(x, y0, y1):
        h = t / 2
        return [(x, y0 + gap), (x + h, y0 + gap + h), (x + h, y1 - gap - h), (x, y1 - gap), (x - h, y1 - gap - h), (x - h, y0 + gap + h)]
    l, r, top, mid, low = t / 2, W - t / 2, -H + t / 2, -H / 2, -t / 2
    S = {'a': bar(l, r, top), 'g': bar(l, r, mid), 'd': bar(l, r, low), 'f': post(l, top, mid), 'b': post(r, top, mid), 'e': post(l, mid, low), 'c': post(r, mid, low)}
    M = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', 'A': 'abcefg', 'b': 'cdefg', 'C': 'adef', 'c': 'deg', 'd': 'bcdeg', 'E': 'adefg', 'F': 'aefg', 'H': 'bcefg', 'h': 'cefg', 'L': 'def', 'n': 'ceg', 'o': 'cdeg', 'P': 'abefg', 'r': 'eg', 't': 'defg', 'U': 'bcdef', 'u': 'cde', '_': 'd'}
    out = {}
    for c, s in M.items():
        out[ord(c)] = [520, [[[*lean(*p), 1] for p in S[k]] for k in s]]
    dot = lambda y: [[*lean(x, y + v), 1] for x, v in ((0, 0), (t, 0), (t, t), (0, t))]
    out[ord('.')] = [150, [dot(-t)]]
    out[ord(':')] = [190, [dot(-520), dot(-250)]]
    out[0xB0] = [330, [[[*lean(x, y), 1] for x, y in ((0, -640), (60, -700), (180, -700), (240, -640), (240, -520), (180, -460), (60, -460), (0, -520))], [[*lean(x, y), 1] for x, y in ((74, -540), (100, -524), (140, -524), (166, -540), (166, -620), (140, -636), (100, -636), (74, -620))]]]
    out[32] = [520, []]
    return {'upm': UP, 'up': 860, 'down': 140, 'gap': 0, 'cap': 700, 'small': 0, 'glyphs': out}


faces = {'VoltLight': volt(56), 'Volt': volt(92), 'VoltBold': volt(124), 'Segment': segment()}
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'faces.json'), 'w') as f:
    json.dump(faces, f, separators=(',', ':'))
