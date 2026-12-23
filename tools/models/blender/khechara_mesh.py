# The khechara, a rakshasa that goes through the sky: the rakshasa's own body (rakshasa_mesh.py) in copper red, with wings of
# skin stretched on long fingers of bone, each wing on three bones (w1 the arm, w2 the forearm, w3 the hand).
# blender --background --python khechara_mesh.py -- <work folder holding rak_body.blend>
import os
HERE = os.path.dirname(os.path.abspath(__file__)); rak = open(HERE + '/rakshasa_mesh.py', encoding='utf8').read()
def sub(a, b):
    global rak
    assert a in rak, a; rak = rak.replace(a, b)
sub("dict(skin='#4f5f80', deep='#232b44', belly='#7f8ba6', lip='#3a2430', claw='#1c1713', tip='#8a7a62', horn='#241c18', ivory='#e6d6b2', fur='#8c2f10', fur2='#d0621c', root='#2a0f08', tongue='#a02a34', tiger='#d98324'", "dict(skin='#8f3a26', deep='#3c1210', belly='#c0694a', lip='#2a0d10', claw='#1c1713', tip='#8a7a62', horn='#1c1412', ivory='#d8b98a', fur='#1a1114', fur2='#4a2a22', root='#0c0809', tongue='#a02a34', tiger='#33241e'")
sub("# ---- one material for all", '''WB = {}
for s, sg in (('l', 1), ('r', -1)):
    j = [Vector((sg * x, y, z)) for x, y, z in ((.13, .15, 1.50), (.62, .25, 1.80), (1.22, .25, 1.70), (2.35, .22, 1.42))]
    WB[s] = j
    for n in range(3): B[f'w{n + 1}_{s}'] = ('chest' if n == 0 else f'w{n}_{s}', j[n], j[n + 1])
# ---- one material for all''')
sub("rk = join('rakshasa', parts)", '''for s, sg in (('l', 1), ('r', -1)):  # ---- the wings ----
    j = WB[s]; X = lambda x, y, z: Vector((sg * x, y, z)); w1, w2, w3 = ({f'w{n}_{s}': 1} for n in (1, 2, 3)); sk, dk = C['skin'], C['deep']
    limb_ = lambda a, b, r0, r1, w: spike([a.lerp(b, t / 5) + Vector((0, -.012 * math.sin(math.pi * t / 5), 0)) for t in range(6)], r0, w, sk, dk, 7, r1, 1, 0, 1)
    parts.append(limb_(j[0] - (j[1] - j[0]) * .12, j[1], .050, .034, w1)); parts.append(limb_(j[1], j[2], .036, .024, w2))
    tips = [(j[3], w3), (X(2.12, .27, .86), w3), (X(1.62, .30, .46), {f'w2_{s}': .35, f'w3_{s}': .65}), (X(1.00, .30, .36), {f'w2_{s}': .8, f'w1_{s}': .2})]; F_ = []
    for k, (tp, w) in enumerate(tips):  # the fingers, bowed
        c = j[2].lerp(tp, .5) + Vector((sg * .10 * (1 if k < 3 else .4), .03, .10 - .03 * k)); L = [j[2] * (1 - t) ** 2 + c * 2 * t * (1 - t) + tp * t * t for t in (q / 9 for q in range(10))]; F_.append((L, w))
        root_ = {f'w2_{s}': 1} if k == 3 else {f'w2_{s}': .5, f'w3_{s}': .5}
        parts.append(spike(L, .017 - .0015 * k, (lambda t, w=w, r=root_: w if t > .25 else r), dk, C['ivory'], 5, .003))
    body_ = [X(.13, .16, 1.50) * (1 - t) + X(.10, .19, 1.02) * t for t in (q / 9 for q in range(10))]
    arm_ = [j[0].lerp(j[1], t * 2) if t < .5 else j[1].lerp(j[2], t * 2 - 1) for t in (q / 9 for q in range(10))]
    def web(A, wa, B_, wb, sag, nu=7):  # skin between two lines, its free edge drawn in
        v, w, f, cc = [], [], [], []
        for q in range(10):
            t = q / 9
            for u in range(nu + 1):
                x = u / nu; p = A[q].lerp(B_[q], x); m = math.sin(math.pi * x); p = p.lerp(A[0].lerp(B_[0], x), sag * m * t ** 2) + Vector((0, .05 * m * t, 0)); v.append(p); a, b = wa(t), wb(t); w.append({k: a.get(k, 0) * (1 - x) + b.get(k, 0) * x for k in set(a) | set(b)})
                vein = .5 + .5 * math.sin(x * 17 + math.sin(t * 9 + x * 4) * 1.4); cc.append(mix(mix(C['fur2'], sk, .55 + .35 * vein), dk, .75 * t ** 3 + .3 * (1 - m)) + (1,))
        for q in range(9):
            for u in range(nu): k = q * (nu + 1) + u; f.append((k, k + 1, k + nu + 2, k + nu + 1))
        parts.append(raw('web', v, f, w, 'rak', lambda i: cc[i]))
    rt = lambda w: (lambda t: w if t > .3 else {f'w2_{s}': .5, f'w3_{s}': .5})
    web(F_[0][0], rt(F_[0][1]), F_[1][0], rt(F_[1][1]), .34); web(F_[1][0], rt(F_[1][1]), F_[2][0], rt(F_[2][1]), .30); web(F_[2][0], rt(F_[2][1]), F_[3][0], lambda t: F_[3][1], .28)
    # from the last finger to the body, hung from the arm
    v, w, f, cc = [], [], [], []; low = [X(.10, .19, 1.02), F_[3][0][9]]
    for q in range(10):
        t = q / 9; top_ = arm_[q]; wt = {'chest': max(0, 1 - t * 4), f'w1_{s}': min(1, t * 4) if t < .5 else max(0, 2 - 2 * t), f'w2_{s}': max(0, 2 * t - 1)}
        for u in range(8):
            x = u / 7; bot = low[0].lerp(low[1], t) + Vector((0, 0, .20 * math.sin(math.pi * t))) if t < 1 else F_[3][0][9]; p = top_.lerp(bot, x) if t < 1 else F_[3][0][round(x * 9)]; v.append(p + Vector((0, .05 * math.sin(math.pi * x) * math.sin(math.pi * t), 0))); wb_ = {'chest': (1 - t) * .6, f'w1_{s}': .4 * (1 - t) + t * .4, f'w2_{s}': t * .6}; w.append({k: wt.get(k, 0) * (1 - x) + wb_.get(k, 0) * x for k in set(wt) | set(wb_)}); vein = .5 + .5 * math.sin(t * 19 + x * 5); cc.append(mix(mix(C['fur2'], sk, .55 + .35 * vein), dk, .7 * x ** 3) + (1,))
    for q in range(9):
        for u in range(7): k = q * 8 + u; f.append((k, k + 1, k + 9, k + 8))
    parts.append(raw('web', v, f, w, 'rak', lambda i: cc[i]))
    parts.append(spike(bez(j[2], j[2] + X(.02, -.05, .06), j[2] + X(.05, -.09, .10), j[2] + X(.03, -.13, .06), 6), .020, w2, C['claw'], C['tip'], 6))  # the thumb's claw
    parts.append(spike(bez(j[1], j[1] + X(.0, -.02, .05), j[1] + X(.02, -.03, .09), j[1] + X(.04, -.03, .13), 5), .018, w1, C['claw'], C['tip'], 6))
rk = join('rakshasa', parts)''')
sub("/rak_mesh.blend", "/khechara_mesh.blend"); sub("f'{S}/r_{v}.png'", "f'{S}/s_khechara_{v}.png'"); sub("('f', (-1.5, -4.4, 1.3)", "('f', (-2.4, -7.6, 1.5)"); sub("('b', (2.2, 3.9, 1.5)", "('b', (3.6, 6.6, 1.7)")
exec(rak.replace('HERE = os.path.dirname(os.path.abspath(__file__))', ''))
