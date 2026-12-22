#!/usr/bin/env python3
"""Forces in the common truss patterns, for the drawings on /types-of-bridges/truss.
Each pattern carries the same load at every joint of its bottom chord and rests on its two ends.
Pin-jointed, all members of one stiffness (stiffness method, so patterns with a spare member work too).
Writes data/curated/trusses.json: {slug: {h, n: [[x, y]], m: [[i, j, force]]}}, x and y in panels,
force from -1 (pushed hardest) to 1 (pulled hardest). python3 scripts/solve_trusses.py"""
import json

import numpy as np


def solve(nodes, bars, loads):
    n = len(nodes)
    k = np.zeros((2 * n, 2 * n))
    geo = []
    for i, j in bars:
        d = np.subtract(nodes[j], nodes[i]).astype(float)
        length = np.hypot(*d)
        c = d / length
        b = np.array([-c[0], -c[1], c[0], c[1]])
        at = [2 * i, 2 * i + 1, 2 * j, 2 * j + 1]
        k[np.ix_(at, at)] += np.outer(b, b) / length
        geo.append((b, at, length))
    f = np.zeros(2 * n)
    for i in loads:
        f[2 * i + 1] -= 1
    left = min(range(n), key=lambda i: (nodes[i][1], nodes[i][0]))
    right = max((i for i in range(n) if nodes[i][1] == nodes[left][1]), key=lambda i: nodes[i][0])
    fixed = {2 * left, 2 * left + 1, 2 * right + 1}
    free = [i for i in range(2 * n) if i not in fixed]
    u = np.zeros(2 * n)
    u[free] = np.linalg.lstsq(k[np.ix_(free, free)], f[free], rcond=1e-10)[0]
    # the drawing only holds if the frame really stands under this load
    assert np.abs(k[np.ix_(free, free)] @ u[free] - f[free]).max() < 1e-6, "not in balance"
    return [float(b @ u[at] / length) for b, at, length in geo]


class Frame:
    def __init__(self):
        self.nodes, self.bars, self.key = [], [], {}

    def at(self, x, y):
        k = (round(x, 4), round(y, 4))
        if k not in self.key:
            self.key[k] = len(self.nodes)
            self.nodes.append(k)
        return self.key[k]

    def bar(self, a, b):
        i, j = self.at(*a), self.at(*b)
        if i != j and (i, j) not in self.bars and (j, i) not in self.bars:
            self.bars.append((i, j))

    def line(self, *pts):
        for a, b in zip(pts, pts[1:]):
            self.bar(a, b)


def pratt(top, n=8, way=1):
    """way 1: diagonals fall toward the middle (Pratt, Parker); -1: they rise toward it (Howe)"""
    f = Frame()
    f.line(*[(i, 0) for i in range(n + 1)])
    f.line((0, 0), *[(i, top(i)) for i in range(1, n)], (n, 0))
    for i in range(1, n):
        f.bar((i, 0), (i, top(i)))
    for i in range(1, n - 1):
        half = i < n / 2
        a, b = (i, i + 1) if half else (i + 1, i)
        f.bar((a, top(a)), (b, 0)) if way == 1 else f.bar((a, 0), (b, top(b)))
    return f


def warren(n=6, posts=False):
    f = Frame()
    h = 0.98
    f.line(*[(x / (2 if posts else 1), 0) for x in range(n * (2 if posts else 1) + 1)])
    f.line(*[((x + 1) / 2, h) for x in range(2 * n - 1)] if posts else [(i + 0.5, h) for i in range(n)])
    for i in range(n):
        f.bar((i, 0), (i + 0.5, h))
        f.bar((i + 0.5, h), (i + 1, 0))
        if posts:
            f.bar((i + 0.5, h), (i + 0.5, 0))
            if i:
                f.bar((i, 0), (i, h))
    return f


def whipple(n=10, h=1.9):
    f = Frame()
    f.line(*[(i, 0) for i in range(n + 1)])
    f.line((0, 0), *[(i, h) for i in range(1, n)], (n, 0))
    for i in range(1, n):
        f.bar((i, 0), (i, h))
    for i in range(1, n // 2):
        for a, b in ((i, i + 2), (n - i, n - i - 2)):
            f.bar((a, h), (b, 0))
    f.bar((1, h), (2, 0))
    f.bar((n - 1, h), (n - 2, 0))
    return f


def divided(top, n=6):
    """Baltimore and Pennsylvania: the panels of a Pratt or Parker cut in half. Main panels 2 wide."""
    f = Frame()
    f.line(*[(i, 0) for i in range(2 * n + 1)])
    f.line((0, 0), (1, top(1) / 2), *[(2 * i, top(i)) for i in range(1, n)], (2 * n - 1, top(n - 1) / 2), (2 * n, 0))
    f.bar((1, top(1) / 2), (1, 0))
    f.bar((1, top(1) / 2), (2, 0))
    f.bar((2 * n - 1, top(n - 1) / 2), (2 * n - 1, 0))
    f.bar((2 * n - 1, top(n - 1) / 2), (2 * n - 2, 0))
    for i in range(1, n):
        f.bar((2 * i, 0), (2 * i, top(i)))
    for i in range(1, n - 1):
        out, inn = (i, i + 1) if i < n / 2 else (i + 1, i)
        mid = (out + inn, top(out) / 2)
        f.line((2 * out, top(out)), mid, (2 * inn, 0))
        f.bar(mid, (mid[0], 0))
        f.bar(mid, (2 * out, 0))  # a strut back to the foot of the outer post
    return f


def ktruss(n=8, h=1.7):
    f = Frame()
    f.line(*[(i, 0) for i in range(n + 1)])
    f.line((0, 0), *[(i, h) for i in range(1, n)], (n, 0))
    for i in range(1, n):
        if i in (1, n - 1):
            f.bar((i, 0), (i, h))
            continue
        f.line((i, 0), (i, h / 2), (i, h))
    for i in range(1, n - 1):
        out, inn = (i, i + 1) if i < n / 2 else (i + 1, i)
        if out == n // 2 or inn == out:
            continue
        f.bar((inn, h / 2), (out, h))
        f.bar((inn, h / 2), (out, 0))
    return f


king, queen = Frame(), Frame()
king.line((0, 0), (1, 0), (2, 0))
king.line((0, 0), (1, 0.8), (2, 0))
king.bar((1, 0), (1, 0.8))
queen.line((0, 0), (1, 0), (2, 0), (3, 0))
queen.line((0, 0), (1, 0.8), (2, 0.8), (3, 0))
queen.bar((1, 0), (1, 0.8))
queen.bar((2, 0), (2, 0.8))
curve = lambda n, h: lambda i: h * 4 * i * (n - i) / n**2  # noqa: E731
poly = lambda i: {1: 0.95, 2: 1.28, 3: 1.45, 4: 1.5, 5: 1.45, 6: 1.28, 7: 0.95}[i]  # noqa: E731
penn = lambda i: {1: 1.7, 2: 2.35, 3: 2.55, 4: 2.35, 5: 1.7}[i]  # noqa: E731
ALL = {
    "king-post": king, "queen-post": queen, "howe": pratt(lambda i: 1.15, way=-1), "pratt": pratt(lambda i: 1.15), "warren": warren(), "warren-posts": warren(5, True),
    "bowstring": pratt(curve(8, 1.5)), "parker": pratt(poly), "whipple": whipple(), "baltimore": divided(lambda i: 2.0), "pennsylvania": divided(penn), "k": ktruss(),
}
out = {}
for name, fr in ALL.items():
    loads = [i for i, (x, y) in enumerate(fr.nodes) if y == 0 and 0 < x < max(p[0] for p in fr.nodes)]
    force = solve(fr.nodes, fr.bars, loads)
    big = max(map(abs, force))
    # balance at every joint, from the member forces themselves
    for i, (x, y) in enumerate(fr.nodes):
        if y == 0 and x in (0, max(p[0] for p in fr.nodes)):
            continue
        r = np.array([0.0, -1.0 if i in loads else 0.0])
        for (a, b), v in zip(fr.bars, force):
            if i in (a, b):
                d = np.subtract(fr.nodes[b if i == a else a], fr.nodes[i]).astype(float)
                r += v * d / np.hypot(*d)
        assert np.abs(r).max() < 1e-6, (name, fr.nodes[i], r)
    out[name] = {"h": max(p[1] for p in fr.nodes), "n": [list(p) for p in fr.nodes], "m": [[a, b, round(v / big, 2) + 0.0] for (a, b), v in zip(fr.bars, force)]}
    lean = [(fr.nodes[a], fr.nodes[b], round(v / big, 2)) for (a, b), v in zip(fr.bars, force) if fr.nodes[a][0] != fr.nodes[b][0] and fr.nodes[a][1] != fr.nodes[b][1] and 0 < min(fr.nodes[a][0], fr.nodes[b][0])]
    posts = [round(v / big, 2) for (a, b), v in zip(fr.bars, force) if fr.nodes[a][0] == fr.nodes[b][0]]
    print(name, len(fr.nodes), len(fr.bars), "2n-3 =", 2 * len(fr.nodes) - 3, "| diagonals", [v for *_, v in lean][:12], "| posts", posts[:9])
json.dump(out, open("data/curated/trusses.json", "w"), separators=(",", ":"))
