# The dead tree in which a vetala hangs, head down (js/life/monsters.js): bare, twisted, a vine or two and a rag on it. Its
# bough passes over the origin along x at 2.86, in the vetala's own measure (spirit_anim.py TOP); the trunk is at x = -1.5.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(9)
MAT.update({'bark_dead': ((1, 1, 1), 0, .92, None), 'rag': ((.38, .10, .09), 0, .95, None)})
B0, B1 = lin((.20, .15, .12)), lin((.44, .37, .31))
t_ = Part('tomb_tree', near=.6)
def limb(pts, r0, r1, seg=8, n=None): P = spl(pts, n or len(pts) * 4); ph = random.uniform(0, 9); return sweep(P, lambda t: (r0 + (r1 - r0) * t ** .7) * (1 + .10 * math.sin(t * 23 + ph)), seg, shape=lambda a, t: 1 + .16 * sd(a * 3 + t * 260 + ph * 40) + .07 * sd(a * 7 + t * 90), tint=lambda a, t: mix(B0, B1, .5 + .5 * sd(a * 3 + t * 260 + ph * 40)))
t_.add(limb([(-1.5, .10, -.3), (-1.46, .06, .5), (-1.62, -.02, 1.3), (-1.42, .06, 2.1), (-1.18, .04, 2.70), (-.62, 0, 2.93), (0, 0, 2.88), (.62, .02, 2.98), (1.15, -.08, 3.24), (1.5, -.02, 3.62)], .30, .035, 11), 'bark_dead', 60)
for r in ([(-1.5, .1, .12), (-1.85, -.25, .02), (-2.2, -.5, -.12)], [(-1.5, .1, .12), (-1.2, -.30, .02), (-1.0, -.62, -.12)], [(-1.5, .1, .12), (-1.65, .5, .0), (-1.7, .9, -.14)], [(-1.45, .1, .12), (-1.1, .4, .0), (-.85, .62, -.14)]): t_.add(limb(r, .16, .04, 7), 'bark_dead', 60)
def twig(p, d, L, r, k):
    q = p + d * L; m = p.lerp(q, .5) + V([random.uniform(-.14, .14) * L for _ in range(3)]); t_.add(limb([p, m, q], r, r * .45, 5 if k > 1 else 4, 5), 'bark_dead', 60)
    if k:
        for _ in range(2 + (k > 1)): e = (d + V([random.uniform(-.8, .8), random.uniform(-.8, .8), random.uniform(-.25, .7)])).normalized(); twig(q, e, L * random.uniform(.58, .78), r * .45, k - 1)
for p, d, L in (((-1.42, .06, 2.1), (-.6, .3, .9), 1.0), ((-1.18, .04, 2.70), (-.2, -.3, 1), .95), ((.62, .02, 2.98), (.3, .4, .8), .7), ((1.15, -.08, 3.24), (.7, -.4, .1), .55), ((-1.60, 0, 1.4), (-.9, -.2, .35), .7)): twig(V(p), V(d).normalized(), L, .10, 2)
for x, l in ((-.55, .7), (.85, .55), (-.9, .45)): t_.add(sweep(spl([(x, 0, 2.95), (x + .03, .03, 2.95 - l * .5), (x - .02, 0, 2.95 - l)], 7), .012, 4).tint(B0), 'bark_dead', 80)
t_.add(grid(lambda u, v: V((.42 + .16 * u - .04 * v, .05 * math.sin(u * 5 + v * 3), 2.92 - .62 * v - .10 * math.sin(u * 9) * v)), 4, 6), 'rag', 60)
finish('tomb_tree', [('tomb_tree', (-2.5, -9, 2.6), (-.2, 0, 2.1), 46)])
