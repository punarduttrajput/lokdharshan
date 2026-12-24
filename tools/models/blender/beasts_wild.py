# The tiger, the elephant and the cobra (run by beasts.py, whose helpers they use)
def tiger(name):
    flesh = [SW([(0, -.62, .74), (0, -.40, .72), (0, -.05, .685), (0, .28, .68), (0, .55, .72), (0, .72, .73), (0, .80, .72)], [(.11, .14), (.185, .245), (.195, .225), (.170, .195), (.170, .205), (.12, .15), (.05, .07)], 34, 22), SW([(0, -.48, .78), (0, -.68, .84), (0, -.84, .90)], [(.155, .205), (.138, .165), (.120, .130)]),
             SW([(0, -.78, .94), (0, -.90, .945), (0, -1.02, .895), (0, -1.12, .845), (0, -1.165, .825)], [(.10, .095), (.140, .115), (.108, .085), (.078, .058), (.050, .034)], 24, 20), SW([(0, -.86, .83), (0, -1.00, .80), (0, -1.11, .782)], [(.095, .055), (.066, .040), (.040, .024)]), ball(.028, (0, -1.175, .858), 9, 7, (1.2, .7, .8))]
    for s in (1, -1):
        flesh += legs(s, [([(.10, -.38, .88), (.145, -.48, .68), (.142, -.40, .50), (.130, -.40, .38)], [(.055, .11), (.095, .125), (.078, .092), (.064, .070)]), ([(.130, -.40, .40), (.126, -.41, .25), (.125, -.42, .15), (.125, -.45, .085), (.125, -.50, .055)], [(.064, .070), (.053, .058), (.052, .054), (.062, .058), (.070, .046)])],
                      [([(.09, .56, .78), (.14, .53, .62), (.148, .42, .49), (.133, .46, .39)], [(.09, .12), (.105, .175), (.09, .125), (.058, .074)]), ([(.133, .455, .41), (.121, .58, .30), (.116, .61, .25), (.115, .585, .15), (.115, .54, .075), (.115, .495, .052)], [(.058, .072), (.041, .052), (.042, .050), (.043, .046), (.054, .048), (.064, .042)])])
        flesh += [ball(.085, (s * .088, -.905, .885), 12, 9), ball(.042, (s * .036, -1.145, .828), 10, 8), ball(.030, (s * .058, -1.005, .945), 9, 7)] + [ball(.030, (s * x + dx, y0 - .058 + .012 * abs(j - 1.5), .038), 8, 6, (.8, 1.3, .9)) for x, y0 in ((.125, -.50), (.115, .495)) for j, dx in enumerate((-.045, -.015, .015, .045))]
    OR, DEEP, WHITE_, PINK, BLACK = C(.90, .52, .17), C(.74, .36, .10), C(.96, .92, .84), C(.80, .44, .40), C(.05, .04, .04)
    def stripe(p):  # (bands across the body, broken and forked, closer on the haunch and the forehead)
        wob = .020 * math.sin(p.z * 15 + p.y * 4) + .008 * math.sin(p.z * 37 + p.y * 11) + .010 * (p.x > 0)
        if p.y < -.82: f = (p.z + abs(p.x) * .75) * 88 + math.sin(abs(p.x) * 60); on = smooth((p.z - .93) / .03) + smooth((abs(p.x) - .095) / .02) * (p.y > -1.0); return smooth((math.sin(f) - .35) / .25) * min(1, on)
        leg_ = p.z < .50; f = p.z * 62 + p.y * 14 if leg_ else (p.y + wob + .10 * smooth((p.y - .3) / .3) * (p.z - .7)) * 62; w = .30 + .45 * math.sin(p.z * 15 + p.y * 9 + 2 * (p.x > 0)) + (.15 if leg_ else 0); return smooth((math.sin(f) - w) / .30) * smooth((p.z - .13) / .05)
    # (the head made larger and rounder than it was melted: HD out, HI back again for the paint)
    H = V((0, -.80, .90)); HD = lambda p: V((p.x * 1.30, H.y + (p.y - H.y) * 1.08, H.z + (p.z - H.z) * 1.26)); HI = lambda p: V((p.x / 1.30, H.y + (p.y - H.y) / 1.08, H.z + (p.z - H.z) / 1.26)); hw = lambda y: smooth((-y - .72) / .16)
    def colour(p, n):
        p = p.lerp(HI(p), hw(p.y)); c = mix(OR, DEEP, smooth((p.z - .70) / .25) * .6 + .2 * SH(p, 9)); low = smooth((.58 - p.z) / .10) * smooth(-n.z * 1.6 + .55) if abs(p.x) < .17 and -.62 < p.y < .60 else 0; leg_ = smooth((.11 - abs(p.x)) / .03) * smooth((.55 - p.z) / .1); c = mix(c, WHITE_, max(low, leg_ * .8, .55 * smooth((.12 - p.z) / .06)))
        if p.y < -.80: c = mix(c, WHITE_, max(near_(p, (.115, -.90, .84), .072), near_(p, (.040, -1.13, .805), .062), .9 * near_(p, (.066, -1.03, .985), .030), smooth((.845 - p.z) / .03)))
        c = mix(c, BLACK, .95 * stripe(p)); c = mix(c, PINK, near_(p, (0, -1.195, .862), .022)); return mix(c, BLACK, max(.95 * near_(p, (.066, -1.055, .925), .024), .9 * near_(p, (.0, -1.19, .826), .012)))
    SK, tree = skin(flesh, colour, .0105, 24000, 6, lambda p: (HD(p) - p) * hw(p.y)); items = [(SK, 'hide', None, 180)]; add = lambda g, m, w, a=70: items.append((g if isinstance(g, Geo) else join(g), m, w, a))
    T_ = [(0, .78, .78), (0, .98, .62), (0, 1.16, .42), (0, 1.40, .33), (0, 1.66, .44)]
    B = {'barrel': (None, (0, .20, .70), (0, -.22, .72)), 'chest': ('barrel', (0, -.22, .72), (0, -.52, .76)), 'neck': ('chest', (0, -.50, .80), (0, -.68, .86)), 'nape': ('neck', (0, -.68, .86), (0, -.80, .91)), 'head': ('nape', (0, -.80, .91), (0, -1.18, .82)), 'hips': ('barrel', (0, .24, .72), (0, .74, .74)), **tailbones(T_)}
    for s, sg in (('l', 1), ('r', -1)): B.update({f'fa_{s}': ('chest', (sg * .10, -.36, .88), (sg * .145, -.50, .64)), f'fb_{s}': (f'fa_{s}', (sg * .145, -.50, .64), (sg * .136, -.385, .44)), f'fc_{s}': (f'fb_{s}', (sg * .136, -.385, .44), (sg * .125, -.425, .11)), f'fd_{s}': (f'fc_{s}', (sg * .125, -.425, .11), (sg * .125, -.56, .02)),
        f'ha_{s}': ('hips', (sg * .11, .55, .74), (sg * .148, .41, .48)), f'hb_{s}': (f'ha_{s}', (sg * .148, .41, .48), (sg * .116, .61, .25)), f'hc_{s}': (f'hb_{s}', (sg * .116, .61, .25), (sg * .115, .55, .075)), f'hd_{s}': (f'hc_{s}', (sg * .115, .55, .075), (sg * .115, .44, .02)), f'ear_{s}': ('head', (sg * .105, -.88, 1.07), (sg * .13, -.88, 1.18))})
    B = vb(B)
    def rule(k, p):
        q = k.split('_')
        if len(q) > 1: return (p.x > 0) == (q[1] == 'l') and p.z < (.86 if q[0][1] == 'a' else .60) and (-.66 < p.y < -.20 if q[0][0] == 'f' else p.y > .24) and abs(p.x) > .03
        if k in ('barrel', 'chest', 'hips') and p.z < .42 and abs(p.x) > .05: return False
        return not (k == 'head' and p.y > -.76 or k == 'nape' and p.y > -.60 or k == 'neck' and p.y > -.42 or k in ('barrel', 'hips', 'chest') and p.y < -.72)
    add(sweep(spl(T_, 60), lambda t: .040 - .010 * t, 9, tint=lambda a, t: BLACK if (t * 13 % 1) > .62 or t > .93 else mix(OR, WHITE_, .5 * (150 < a < 390 and math.sin(math.radians(a)) < -.4))), 'hide', 'tail')
    HE = lambda g: g.map(HD)
    for s, q in ((1, 'l'), (-1, 'r')): e = petal(.095, .105, 84, 60, .55, 6, 6, BLACK, BLACK, .48, .72).tint(lambda p: mix(WHITE_, BLACK, min(1, abs(p.y) * 26))); add(HE(e.scale(1.15).rot(z=-90 + s * 28).move(s * .078, -.875, 1.012)), 'hide', f'ear_{q}')
    eye(tree, items, -1.05, HD(V((0, 0, .925))).z, .020, C(.85, .62, .16), BLACK, .078, .008, True)
    add([HE(sweep(spl([(s * .055, -1.155, .83 + .012 * j), (s * .11, -1.17, .835 + .016 * j), (s * .18, -1.13, .815 + .022 * j)], 6), lambda t: .0022 * (1 - t) + .0004, 3).tint(WHITE_)) for s in (1, -1) for j in range(-1, 2)], 'hide', 'head')
    arm, ob = build(name, items, B, dict(barrel=.24, chest=.23, hips=.22, neck=.17, nape=.14, head=.15, fa=.10, ha=.12, fb=.08, hb=.08), rule, tailw(T_), .28)
    G = dict(size=.8, walk=(1.15, 1.05, .64, walk4, .075), run=(.50, 2.9, .28, {('h', 'l'): 0, ('h', 'r'): .10, ('f', 'l'): .46, ('f', 'r'): .56}, .18), side=(1, 1), swing=(.55, .50), low=(.35, .20, .05), Idle=5.0, Idle_Headlow=4.0, flex=.26, leap=.06, tailup=.1, pitch=.8)
    clips(name, arm, ob, B, G, ['Idle', 'Idle_Headlow', 'Walk', 'Gallop'], None, [[('Idle', 0, 0), ('Idle', 0, 1), ('Idle_Headlow', 1, 1), ('Idle', 0, 2), ('Walk', .3, 1), ('Walk', .8, 1), ('Gallop', .1, 1), ('Gallop', .35, 1)], name, 4.8, (0, .10, .62), 44, 480, 330])

# ======================================== the elephant ========================================
def elephant(name):
    TR = [(0, -1.96, 1.78), (0, -2.10, 1.42), (0, -2.13, 1.05), (0, -2.11, .72), (0, -2.13, .44), (0, -2.24, .24)]; rt = [.205, .165, .130, .105, .085, .066]
    flesh = [SW([(0, -1.12, 1.88), (0, -.76, 1.84), (0, -.10, 1.78), (0, .55, 1.82), (0, 1.0, 1.88), (0, 1.28, 1.82), (0, 1.42, 1.72)], [(.32, .42), (.57, .78), (.71, .95), (.69, .92), (.57, .75), (.38, .52), (.14, .22)], 34, 28), SW([(0, -.90, 2.02), (0, -1.34, 2.14)], [(.44, .57), (.38, .48)], 14),
             SW([(0, -1.22, 2.32), (0, -1.52, 2.36), (0, -1.78, 2.12), (0, -1.93, 1.86), (0, -2.0, 1.62)], [(.30, .34), (.40, .42), (.35, .35), (.26, .26), (.19, .18)], 26, 22, up=(0, -1, .6)), SW([(0, -1.40, 1.96), (0, -1.66, 1.64), (0, -1.78, 1.46)], [(.27, .24), (.17, .15), (.07, .06)], up=(0, -1, .6)), SW(TR, [(r, r) for r in rt], 40, 16, up=FW)]
    for s in (1, -1):
        flesh += legs(s, [([(.34, -.80, 1.80), (.44, -.80, 1.38), (.42, -.78, .98), (.40, -.78, .56), (.40, -.80, .24), (.40, -.82, .07)], [(.21, .36), (.235, .29), (.205, .23), (.172, .19), (.178, .19), (.205, .22)])], [([(.30, .92, 1.80), (.42, .90, 1.38), (.42, .82, 1.02), (.38, .92, .64), (.38, .98, .30), (.38, .96, .07)], [(.29, .40), (.275, .35), (.205, .25), (.158, .175), (.162, .178), (.188, .20)])])
        flesh += [ball(.25, (s * .165, -1.50, 2.60), 14, 10, (1, 1.05, .9)), ball(.13, (s * .27, -1.80, 1.98), 10, 8), ball(.12, (s * .15, -1.93, 1.66), 10, 8)]
    GR, DK, PINK, DUST = C(.40, .385, .38), C(.25, .24, .24), C(.72, .55, .49), C(.56, .47, .38)
    def speck(p): f = math.sin(p.x * 71 + p.z * 53) * math.sin(p.y * 67 - p.z * 41 + 2) * math.sin(p.x * 37 - p.y * 59); return smooth((f - .02) / .25)
    def colour(p, n): c = mix(GR, DK, .55 * SH(p, 4.5) + .25 * max(0, -n.z)); c = mix(c, PINK, .55 * speck(p) * max(smooth((-1.95 - p.y) / .1), near_(p, (.2, -1.75, 1.75), .35) * .5)); return mix(c, DUST, max(.55 * smooth((n.z - .55) / .4) * (p.z > 2.2), .6 * max(0, 1 - p.z / .5)))
    def tweak(p):
        if p.y < -1.9 and p.z < 1.62 and abs(p.x) < .3: q = min(TR, key=lambda q: abs(q[2] - p.z)); return V((p.x, (p.y - q[1]) * .6, 0)).normalized() * .0045 * math.sin(p.z * 74) * smooth((1.62 - p.z) / .2)
        return V()
    SK, tree = skin(flesh, colour, .026, 11000, 7, tweak); items = [(SK, 'hide', None, 180)]; add = lambda g, m, w, a=70: items.append((g if isinstance(g, Geo) else join(g), m, w, a))
    T_ = [(0, 1.40, 1.98), (0, 1.50, 1.55), (0, 1.52, 1.12), (0, 1.50, .72)]
    B = {'barrel': (None, (0, .35, 1.84), (0, -.40, 1.88)), 'chest': ('barrel', (0, -.40, 1.88), (0, -1.0, 1.98)), 'neck': ('chest', (0, -.95, 2.06), (0, -1.20, 2.20)), 'nape': ('neck', (0, -1.20, 2.20), (0, -1.40, 2.32)), 'head': ('nape', (0, -1.40, 2.32), (0, -1.96, 1.78)), 'hips': ('barrel', (0, .45, 1.86), (0, 1.25, 1.86)), **tailbones(T_)}
    for i in range(5): B[f'tr{i}'] = ('head' if i == 0 else f'tr{i - 1}', TR[i], TR[i + 1])
    for s, sg in (('l', 1), ('r', -1)): B.update({f'fa_{s}': ('chest', (sg * .36, -.70, 1.88), (sg * .43, -.82, 1.28)), f'fb_{s}': (f'fa_{s}', (sg * .43, -.82, 1.28), (sg * .40, -.79, .66)), f'fc_{s}': (f'fb_{s}', (sg * .40, -.79, .66), (sg * .40, -.80, .15)), f'fd_{s}': (f'fc_{s}', (sg * .40, -.80, .15), (sg * .40, -.96, .02)),
        f'ha_{s}': ('hips', (sg * .28, 1.02, 1.98), (sg * .38, .94, 1.55)), f'hb_{s}': (f'ha_{s}', (sg * .38, .94, 1.55), (sg * .42, .83, 1.02)), f'hc_{s}': (f'hb_{s}', (sg * .42, .83, 1.02), (sg * .38, .97, .17)), f'hd_{s}': (f'hc_{s}', (sg * .38, .97, .17), (sg * .38, .82, .02)), f'ear_{s}': ('head', (sg * .36, -1.45, 2.42), (sg * .72, -1.10, 2.0))})
    B = vb(B)
    def rule(k, p):
        q = k.split('_')
        if k.startswith('tr'): return p.y < -1.80 and p.z < 1.98 and abs(p.x) < .30
        if p.y < -1.95 and p.z < 1.45: return False
        if len(q) > 1: return (p.x > 0) == (q[1] == 'l') and abs(p.x) > .10 and p.z < (1.95 if q[0][1] == 'a' else 1.45) and (-1.15 < p.y < -.45 if q[0][0] == 'f' else p.y > .52)
        if k in ('barrel', 'chest', 'hips') and p.z < .84 and abs(p.x) > .14: return False
        return not (k == 'head' and p.y > -1.22 or k == 'nape' and p.y > -1.0 or k == 'neck' and p.y > -.80 or k in ('barrel', 'hips', 'chest') and p.y < -1.25)
    for s, q in ((1, 'l'), (-1, 'r')):
        # the ear: broad above, drawn to a point below, its edge folded over at the top
        def ear(u, v, s=s): x = u * .66 * (1 - .50 * v ** 1.7) * (1 - .22 * (1 - v) ** 5); z = .22 - 1.02 * v ** .95 * (.90 + .16 * math.sin(pi * u) ** .8) + .10 * math.sin(pi * u) * (1 - v); return V((s * (.37 + x * .62 + .05 * math.sin(u * 5 + v * 3) * u), -1.46 + x * .80, 2.38 + z - .05 * u))
        add(grid(ear, 12, 14, lambda u, v: mix(mix(GR, DK, .3 + .4 * u), PINK, .75 * smooth((max(u, v * u) - .55) / .4) * (.45 + .55 * (math.sin(u * 61 + v * 47) * math.sin(v * 71 - u * 33) > -.1)))), 'hide', f'ear_{q}', 80)
        add(sweep(spl([(s * .165, -1.90, 1.70), (s * .20, -2.12, 1.42), (s * .225, -2.42, 1.27), (s * .225, -2.70, 1.33), (s * .21, -2.84, 1.43)], 24), lambda t: .058 * (1 - t) ** .55 + .004, 12, tint=lambda a, t: mix(C(.80, .72, .56), C(.97, .94, .86), t * 2)), 'ivory', 'head')
        for x, y, b in ((.40, -.82, 'fd'), (.38, .96, 'hd')): add([ball(.050, (s * x + .19 * sd(a), y - .20 * cd(a), .055), 9, 6, (.95, .6, .95)).tint(C(.78, .72, .62)) for a in (-54, -18, 18, 54)], 'hoof', f'{b}_{q}')
    eye(tree, items, -1.80, 2.06, .032, C(.42, .24, .10), DK, .9, .014)
    add(sweep(spl(T_, 22), lambda t: .055 * (1 - t) ** .6 + .016, 8).tint(GR), 'hide', 'tail'); add([sweep([V((.02 * sg, 1.50 + .05 * j, .86)), V((.03 * sg, 1.52 + .05 * j, .66)), V((.02 * sg, 1.51 + .04 * j, .46 + U(0, .06)))], [.010, .008, .002], 4).tint(C(.06, .05, .05)) for sg in (1, 0, -1) for j in (-1, 0, 1)], 'hair', 'tail', 80)
    arm, ob = build(name, items, B, dict(barrel=.78, chest=.70, hips=.70, neck=.48, nape=.42, head=.40, fa=.28, ha=.34, fb=.20, hb=.24, fc=.17, hc=.17, fd=.18, hd=.18, tr0=.19, tr1=.15, tr2=.12, tr3=.10, tr4=.08), rule, tailw(T_), .8)
    def trunk(D, clip, ph, t, e):
        # hanging, it sways and curls a little at the tip; feeding, it gathers from the ground and carries it to the mouth
        if clip == 'Eating': u = t / 6.0; up = smooth((u - .42) / .16) * (1 - smooth((u - .78) / .16)); a = [.05 - .16 * up, .05 - .25 * up, .05 + .55 * up, .10 + 1.05 * up, .25 + 1.15 * up]; sw = .10 * math.sin(ph * 3) * (1 - up)
        else: a = [.03 * math.sin(ph + i * .8) + (0, 0, 0, .10, .22)[i] for i in range(5)]; sw = (.05 if clip == 'Walk' else .07) * math.sin(ph)
        for i in range(5): n = f'tr{i}'; D[n] = D[B[n][0]] @ about(B[n][1], Rx(a[i]) @ Ry(sw * (.4 + .25 * i)))
    G = dict(size=1.9, walk=(1.9, 1.9, .70, walk4, .16), run=(1.2, 3.2, .55, walk4, .20), side=(-1, -1), swing=(.55, .22), low=(.10, .06, .04), Eating=6.0, Idle=5.0, nod=.035, pitch=.45, more=trunk, ear=lambda sg, ph, go: Rz(sg * (.16 + .16 * math.sin(ph * 2 + sg * .4))))
    clips(name, arm, ob, B, G, ['Idle', 'Eating', 'Walk'], None, [[('Idle', 0, 0), ('Idle', 0, 1), ('Eating', 1, 1), ('Eating', 3.9, 1), ('Walk', .5, 1), ('Walk', 1.4, 1), ('Idle', 0, 2)], name, 11.5, (0, -.45, 1.55), 44, 480, 400])

# ======================================== the cobra ========================================
def snake(name):
    L, N = 3.5, 26; st = L / N; y_ = lambda s: 1.8 - s  # (s: along it from the tail's tip; the head at L)
    rad = lambda s: .006 + .046 * math.sin(pi / 2 * min(1, s / 1.7)) ** .9 if s < 2.3 else .052 - .020 * smooth((s - 2.3) / .8)
    hood = lambda s: math.exp(-((s - 3.09) / .145) ** 2)
    DK, MID, PALE, BELLY = C(.13, .10, .07), C(.34, .25, .15), C(.86, .74, .48), C(.93, .85, .62); v, f, c = [], [], []; rows, seg = 170, 26
    for k in range(rows + 1):
        s = (L - .10) * k / rows; r = rad(s); h = hood(s); w, th = r + .150 * h, r * (1 - .42 * h)
        for q in range(seg):
            a = 2 * pi * q / seg; x, z = math.cos(a), math.sin(a); v.append(V((w * x, y_(s), .052 + th * z * (1 if z > 0 else .82) - .035 * h * x * x)))
            band = .5 + .5 * math.sin(s * 34); col = mix(mix(DK, MID, .35 + .4 * band), PALE, .55 * (band > .93)); ux, uy = abs(x * w), s - 3.11
            mark = max(math.exp(-((math.hypot(ux - .058, uy) - .026) / .009) ** 2), math.exp(-((math.hypot(ux, uy + .035) - .058) / .009) ** 2) * (uy < -.035)) if h > .2 else 0  # (the spectacles)
            c.append(mix(col, PALE, mark) if z > 0 else mix(BELLY, DK, max(.75 * (z > -.35) * (1 - h), .55 * ((s * 30) % 1 > .72) * (z < -.35), .9 * h * (2.90 < s < 2.99))))
    for k in range(rows):
        for q in range(seg): f.append((k * seg + q, k * seg + (q + 1) % seg, (k + 1) * seg + (q + 1) % seg, (k + 1) * seg + q))
    f += [tuple(range(seg))[::-1], tuple(rows * seg + q for q in range(seg))]; a, b, d = (v[i] for i in f[seg * 40 + seg // 4][:3])
    if (b - a).cross(d - b).z < 0: f = [q[::-1] for q in f]
    items = [(Geo(v, f, c), 'hide', None, 180)]; hy = y_(L); add = lambda g, m, w, a=70: items.append((g if isinstance(g, Geo) else join(g), m, w, a)); hb = f'n{N - 1}'
    add(sweep([V((0, hy + .165, .050)), V((0, hy + .13, .057)), V((0, hy + .08, .062)), V((0, hy + .03, .054)), V((0, hy - .02, .048))], [(.030, .028), (.048, .035), (.054, .037), (.040, .028), (.018, .012)], 18, up=UPZ, tint=lambda a, t: BELLY if 200 < a < 340 else mix(MID, DK, .5 * t)), 'hide', hb)
    for s in (1, -1): add(ball(.0095, (s * .041, hy + .075, .072), 10, 8).tint(C(.04, .02, .01)), 'eye', hb); add(sweep(spl([(0, hy - .02, .046), (s * .003, hy - .07, .046), (s * .014, hy - .105, .043)], 6), .0024, 4).tint(C(.5, .05, .07)), 'hide', hb)
    B = vb({'root': (None, (0, 0, 0), (0, 0, .2)), **{f'n{i}': ('root', (0, y_(i * st), .052), (0, y_((i + 1) * st), .052)) for i in range(N)}})
    import beast_kit
    def weigh_(B, p, wide, rule): w = {f'n{i}': max(1e-4, 1 - abs(y_((i + .5) * st) - p.y) / st) for i in range(N) if abs(y_((i + .5) * st) - p.y) < st * 1.02} or {'n0' if p.y > 0 else hb: 1}; t = sum(w.values()); return {q: x / t for q, x in w.items()}
    beast_kit.weigh = weigh_; arm, ob = build(name, items, B, {}, None, None, .2)
    def curve(clip, t):
        """the line of its body from the head back to the tail"""
        T = G['walk'][0] if clip == 'Walk' else G.get(clip, 4.0); ph = 2 * pi * t / T
        if clip == 'Walk': return [V((.17 * math.sin(5.4 * y - ph) * smooth((y + 1.7) / .9), y, .05 + .20 * smooth((-1.05 - y) / .5))) for y in (-1.75 + .05 * j for j in range(90))]
        hit = smooth(t / .22) * -.18 + smooth((t - .22) / .16) * 1.18 - smooth((t - .50) / .45) if clip == 'Strike' else 0; H, bk = max(0, hit), min(0, hit); sw = .07 * math.sin(ph) * (clip == 'Idle'); z = 1 + .015 * math.sin(2 * ph) * (clip == 'Idle')
        P = [(sw * 1.3, -.34 - .62 * H - .5 * bk, .93 * z - .42 * H), (sw * 1.2, -.20 - .55 * H - .6 * bk, .95 * z - .36 * H), (sw, -.06 - .40 * H - .4 * bk, .82 * z - .26 * H), (sw * .7, .02 - .18 * H, .58), (sw * .3, .0, .34), (0, -.05, .15), (0, -.02, .062)]
        for j in range(46): r = .24 + .0085 * j; P.append((r * sd(j * 14), .36 - r * cd(j * 14), .052))
        return spl(P, 240)
    def poser(clip, t):
        P = curve(clip, t); acc = [0]
        for a, b in zip(P, P[1:]): acc.append(acc[-1] + (b - a).length)
        def pt(d):
            for i in range(len(acc) - 1):
                if acc[i + 1] >= d: return P[i].lerp(P[i + 1], (d - acc[i]) / max(1e-6, acc[i + 1] - acc[i]))
            return P[-1]
        J = [pt(L - i * st) for i in range(N + 1)]; D = {'root': Matrix.Identity(4)}; up = V((0, 0, 1))
        for i in range(N): d = (J[i + 1] - J[i]).normalized(); up = (up - d * up.dot(d)).normalized(); X = up.cross(d); M = Matrix(((X.x, -d.x, up.x), (X.y, -d.y, up.y), (X.z, -d.z, up.z))).to_4x4(); D[f'n{i}'] = Matrix.Translation(J[i]) @ M @ Matrix.Translation(-B[f'n{i}'][1])
        return D
    G = dict(walk=(1.1, .9), run=(1, 1), Idle=5.0, Strike=1.0, free=True, scale={f'n{i}': (lambda clip, t: (.42, 1, 1.2) if clip == 'Walk' else (1, 1, 1)) for i in range(N - 2) if hood((i + .5) * st) > .08})
    clips(name, arm, ob, B, G, ['Idle', 'Walk', 'Strike'], None, [[('Idle', 0, 0), ('Idle', 0, 1), ('Idle', 1.2, 2), ('Walk', .3, 0), ('Walk', .3, 1), ('Strike', .2, 1), ('Strike', .42, 1)], name, 3.4, (0, .1, .42), 44, 440, 400], poser)
{'tiger': tiger, 'elephant': elephant, 'snake': snake}[W_](W_)
