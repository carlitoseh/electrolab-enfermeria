"""Construye public/models/heart-atlas.glb y src/modules/module4/atlas/heartAtlas.json.

Fuente: BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0.
Uso:  python tools/build_heart.py <carpeta con los .obj FJxxxx sueltos>
Requiere numpy y scipy.

Las paredes, valvulas y vasos son geometria original (unida, centrada y con
normales suavizadas). El sistema de conduccion NO existe en BodyParts3D: se
calcula aqui como caminos geodesicos sobre las cavidades reales, partiendo de
referencias anatomicas (union VCS-AD, triangulo de Koch, septo membranoso,
papilares). Es una reconstruccion didactica, no una segmentacion.
"""
import json, struct, sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

SRC = Path(sys.argv[1]); ROOT = Path(__file__).resolve().parent.parent
rng = np.random.default_rng(7)
SCALE = 50.0
CENTER = np.array([22.0, 1238.0, 125.0])

def ids(s): return ['FJ%d' % i for part in s.split() for i in (range(int(part.split('-')[0]), int(part.split('-')[-1]) + 1))]
LAD = ids('2631-2648'); LCX = ids('2649-2654 2737'); RCA = ids('2667-2677 2692-2700 2714-2723')
VEINS = ids('2655-2656 2678-2691 2701-2713 2724-2731')

LAD, LCX, RCA, VEINS = ([i for i in g if (SRC / f'{i}.obj').exists()] for g in (LAD, LCX, RCA, VEINS))

def load(i):
    v, f = [], []
    for l in open(SRC / f'{i}.obj', encoding='latin1'):
        if l.startswith('v '): v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('f '):
            q = [int(x.split('/')[0]) - 1 for x in l.split()[1:]]
            f += [[q[0], q[k], q[k + 1]] for k in range(1, len(q) - 1)]
    v = np.array(v)
    # BodyParts3D: x = izquierda del paciente, -y = anterior, z = craneal  ->  y arriba, +z anterior
    v = (np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1) - CENTER) / SCALE
    v, inv = np.unique(np.round(v, 5), axis=0, return_inverse=True)
    f = inv.reshape(-1)[np.array(f)]
    return v, f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]

def subdivide(v, f):
    e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
    u, inv = np.unique(e, axis=0, return_inverse=True)
    m = inv.reshape(-1).reshape(3, -1) + len(v)
    a, b, c = f.T
    return np.concatenate([v, v[u].mean(1)]), np.concatenate([np.stack(t, 1) for t in ((a, m[0], m[2]), (m[0], b, m[1]), (m[2], m[1], c), (m[0], m[1], m[2]))])

def smooth(v, f, n=6):
    i = np.concatenate([f[:, 0], f[:, 1], f[:, 2]]); j = np.concatenate([f[:, 1], f[:, 2], f[:, 0]])
    A = coo_matrix((np.ones(len(i) * 2), (np.r_[i, j], np.r_[j, i])), shape=(len(v),) * 2).tocsr(); A.data[:] = 1
    d = np.asarray(A.sum(1))
    for _ in range(n):
        for k in (0.5, -0.53): v = v + k * (A @ v / d - v)
    return v

def normals(v, f):
    n = np.zeros_like(v); c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3): np.add.at(n, f[:, k], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)

def merge(parts):
    V, F, o = [], [], 0
    for v, f in parts: V.append(v); F.append(f + o); o += len(v)
    return np.concatenate(V), np.concatenate(F)

def fine(i, sub=1, it=6):
    v, f = load(i)
    for _ in range(sub): v, f = subdivide(v, f)
    return smooth(v, f, it), f

def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(x): return x / np.linalg.norm(x)

# ---------------------------------------------------------------- geometria
vent = load('FJ2428'); la = load('FJ2438'); ra = load('FJ2439')
cavLV = fine('FJ2422', 1, 3); cavRV = fine('FJ2423', 1, 3); cavRA = fine('FJ2424', 1, 3); cavLA = fine('FJ2425', 1, 3)
papL = [fine('FJ2418'), fine('FJ2429')]; papR = [fine('FJ2419'), fine('FJ2430'), fine('FJ2437')]
leaflets = {
    'mitral': ['FJ2420', 'FJ2432'], 'tricuspid': ['FJ2421', 'FJ2433', 'FJ2436'],
    'aortic': ['FJ2435', 'FJ2426', 'FJ2431'], 'pulmonary': ['FJ2417', 'FJ2427', 'FJ2434'],
}
def join(a, b, y):
    """Une dos tramos de aorta que se tocan en el plano y: quita las tapas internas y suelda el borde."""
    v, f = merge([load(a), load(b)])
    f = f[~(np.abs(v[f][:, :, 1] - y) < .012).all(1)]
    r = np.where(np.abs(v[:, 1] - y) < .012)[0]; na = len(load(a)[0]); ra_, rb = r[r < na], r[r >= na]
    m = np.arange(len(v)); m[ra_] = rb[cKDTree(v[rb]).query(v[ra_])[1]]
    f = m[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    u, inv = np.unique(f, return_inverse=True); v, f = v[u], inv.reshape(f.shape)
    v, f = subdivide(v, f); return smooth(v, f, 8), f
def flatten_below(m, y): v = m[0].copy(); v[:, 1] = np.maximum(v[:, 1], y); return v, m[1]
meshes = {
    'ventricles': vent, 'atrium_left': la, 'atrium_right': ra, 'papillary': merge(papL + papR),
    'aorta': join('FJ3413', 'FJ3411', load('FJ3411')[0][:, 1].min()),
    'pulmonary_artery': merge([fine('FJ2966'), fine('FJ2924', 0), fine('FJ3019')]),
    'pulmonary_veins': merge([fine(i) for i in ids('2925 2933 2944 2950 2955 3020 3040')]),
    'vena_cava': merge([fine('FJ3645'), flatten_below(fine('FJ3441'), -1.5)]),
    'coronary_lad': merge([fine(i, 0, 1) for i in LAD]), 'coronary_lcx': merge([fine(i, 0, 1) for i in LCX]),
    'coronary_rca': merge([fine(i, 0, 1) for i in RCA]), 'cardiac_veins': merge([fine(i, 0, 1) for i in VEINS]),
}
for k, l in leaflets.items(): meshes['valve_' + k] = merge([load(i) for i in l])

# ---------------------------------------------------------------- referencias
vc = {k: meshes['valve_' + k][0].mean(0) for k in leaflets}
def annulus(k, up):  # borde de insercion: vertices mas alejados del eje en el tercio basal
    v = meshes['valve_' + k][0]; h = v @ up; b = v[h > np.quantile(h, .8)]; return b.mean(0)
apex0 = vent[0][np.argmax((vent[0] - (vc['mitral'] + vc['tricuspid']) / 2) @ unit(np.array([.75, -.6, .35])))]
base = (vc['mitral'] + vc['tricuspid']) / 2
up = unit(base - apex0)
ann = {k: annulus(k, up) for k in ('mitral', 'tricuspid')}
avc = (ann['mitral'] + ann['tricuspid']) / 2
up = unit(avc - apex0)
four_n = np.cross(ann['mitral'] - apex0, ann['tricuspid'] - apex0); four_n = unit(four_n)
if four_n[2] < 0: four_n = -four_n

def near(m, p): return m[0][cKDTree(m[0]).query(p)[1]]
cusp = lambda i: load(i)[0]
R, N = cusp('FJ2435'), cusp('FJ2431')
d, j = cKDTree(N).query(R); q = R[d < .05]                                   # contacto entre cuspides derecha y no coronaria
asc = fine('FJ3413')[0]; aax = unit(asc.mean(0) - vc['aortic'])
rad = q - vc['aortic']; rad -= (rad @ aax)[:, None] * aax
comm = q[np.argsort(-np.linalg.norm(rad, axis=1))[:8]].mean(0)               # comisura = contacto mas periferico
cs = load('FJ2655')[0]; cs_ost = cs[np.argsort(cs[:, 0])[:20]].mean(0)       # ostium del seno coronario
koch = 0.62 * (comm - .10 * aax) + 0.38 * cs_ost
av = near(cavRA, koch)
his0 = comm - .12 * aax                                                     # septo membranoso
svc = load('FJ3645')[0]; low = svc[svc[:, 1] < svc[:, 1].min() + .06]
sa = near(ra, np.array([low[:, 0].min(), low[:, 1].mean() - .02, low[:, 2].max() - .06]))

# ---------------------------------------------------------------- caminos geodesicos
class Surf:
    def __init__(s, m, inset=0.0, k=9):
        n = normals(*m); s.p = m[0] - n * inset; t = cKDTree(s.p); d, j = t.query(s.p, k)
        i = np.repeat(np.arange(len(s.p)), k - 1)
        s.g = coo_matrix((np.maximum(d[:, 1:].ravel(), 1e-5) ** 1.15, (i, j[:, 1:].ravel())), shape=(len(s.p),) * 2).tocsr(); s.t = t
    def at(s, p): return int(s.t.query(p)[1])
    def path(s, pts):
        out = []
        for a, b in zip(pts[:-1], pts[1:]):
            a, b = s.at(a), s.at(b); _, pr = dijkstra(s.g, False, a, return_predecessors=True); r = [b]
            while r[-1] != a and pr[r[-1]] >= 0: r.append(pr[r[-1]])
            out += r[::-1] if not out else r[::-1][1:]
        return s.p[out]

def resample(p, step=.03, it=10):
    p = np.asarray(p, float)
    for _ in range(it):
        q = p.copy(); q[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4; p = q
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    n = max(3, int(s[-1] / step)); x = np.linspace(0, s[-1], n)
    return np.stack([np.interp(x, s, p[:, k]) for k in range(3)], 1), s[-1]

sRA = Surf(cavRA, .012); sLV = Surf(cavLV, .014); sRV = Surf(cavRV, .014)
atr_outer = merge([ra, la]); sAO = Surf(atr_outer, -.012, 12)

paths = {}
def add(name, pts, t0, speed, kind, tier=0):
    p, L = resample(pts); t1 = t0 + L / speed
    paths[name] = dict(p=p, t0=t0, t1=t1, kind=kind, tier=tier); return t1

VA, VAM = 1.6, 1.0      # velocidad relativa: haces / miocardio auricular
mid = (sa + av) / 2
t_av = min(
    add('internodal_ant', [sa, *sRA.path([sa + [.12, -.05, .06], mid + [.22, .10, .20], av]), av], 0, VA, 'atrial'),
    add('internodal_mid', [sa, *sRA.path([sa + [.10, -.08, -.04], mid + [.12, .02, -.12], av]), av], 0, VA, 'atrial'),
    add('internodal_post', [sa, *sRA.path([sa + [.0, -.14, -.02], sa + [-.08, -.75, -.08], cs_ost + [-.1, -.03, 0], av]), av], 0, VA, 'atrial'))
laa = la[0][np.argmax(la[0] @ unit(np.array([1., .35, .5])))]
add('bachmann', sAO.path([sa, [-.45, .52, -.02], [.05, .42, -.12], laa]), 0, VA, 'atrial')

VH = 3.0
t = add('his', [av, (av + his0) / 2 - .01 * up, his0], 0, 1.6, 'his')
papA, papP = papL[0][0], papL[1][0]
if papA[:, 2].mean() < papP[:, 2].mean(): papA, papP = papP, papA
tip = lambda v: v[np.argsort(v @ up)[:30]].mean(0)
midp = lambda v: v.mean(0)
sept_L = sLV.path([his0, apex0 + .42 * (his0 - apex0)])
lb_end = sept_L[int(len(sept_L) * .28)]
t_l = add('lbb', [his0, *sept_L[:int(len(sept_L) * .28) + 1]], t, VH, 'bundle')
t_laf = add('laf', sLV.path([lb_end, tip(papA)]), t_l, VH, 'bundle')
t_lpf = add('lpf', sLV.path([lb_end, tip(papP)]), t_l, VH, 'bundle')
papRA = max(papR, key=lambda m: m[0][:, 2].mean())[0]
rs = sRV.path([his0, apex0 + .45 * (his0 - apex0), tip(papRA)])
t_r = add('rbb', [his0, *rs], t, VH, 'bundle')

VP = 2.0
def purkinje(S, seeds, n, tag, hmax):
    """Arbol sobre el endocardio: prolonga las ramas hasta puntos repartidos por la pared."""
    src, t0 = [], []
    for nm in seeds:
        q = paths[nm]; m = len(q['p'])
        for i in range(m // 3, m): src.append(S.at(q['p'][i])); t0.append(q['t0'] + (q['t1'] - q['t0']) * i / (m - 1))
    # superfuente con el tiempo de llegada de cada nodo
    N = len(S.p); g = S.g.tocoo(); u, ix = np.unique(src, return_index=True)
    G = coo_matrix((np.r_[g.data, np.array(t0)[ix] + 1e-4], (np.r_[g.row, np.full(len(u), N)], np.r_[g.col, u])), shape=(N + 1,) * 2).tocsr()
    D, pr = dijkstra(G, True, N, return_predecessors=True)
    h = (S.p - avc) @ up; ok = np.where((h < hmax) & np.isfinite(D[:N]))[0]
    pick = [ok[np.argmax(D[ok])]]; dist = np.linalg.norm(S.p[ok] - S.p[pick[0]], axis=1)
    for _ in range(n - 1): c = ok[np.argmax(dist)]; pick.append(c); dist = np.minimum(dist, np.linalg.norm(S.p[ok] - S.p[c], axis=1))
    used = {N: 0.}; time = {}
    for a, b in zip(src, t0): used[a] = 1; time[a] = b
    for k, c in enumerate(sorted(pick, key=lambda c: -D[c])):
        r = [c]
        while r[-1] not in used: r.append(pr[r[-1]])
        r = r[::-1]
        if r[0] == N or len(r) < 4: continue
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S.p[r], axis=0), axis=1))]
        for i, w in enumerate(r): used[w] = 1; time.setdefault(w, time[r[0]] + L[i] / VP)
        add(f'pk_{tag}_{k}', S.p[r], time[r[0]], VP, 'purkinje', 1)
purkinje(sLV, ['laf', 'lpf'], 34, 'l', -.16); purkinje(sRV, ['rbb'], 30, 'r', -.12)

# ---------------------------------------------------------------- tiempos de activacion (0..1)
def activation(v, kinds, vm):
    P = np.concatenate([q['p'] for q in paths.values() if q['kind'] in kinds])
    T = np.concatenate([np.linspace(q['t0'], q['t1'], len(q['p'])) for q in paths.values() if q['kind'] in kinds])
    out = np.empty(len(v))
    for i in range(0, len(v), 2000): out[i:i + 2000] = (T + np.linalg.norm(v[i:i + 2000, None] - P[None], axis=2) / vm).min(1)
    return out
aA = {k: activation(meshes[k][0], ('atrial',), VAM) for k in ('atrium_left', 'atrium_right')}
aV = {k: activation(meshes[k][0], ('purkinje',), .75) for k in ('ventricles', 'papillary')}
mA = max(a.max() for a in aA.values()); mV = np.quantile(aV['ventricles'][(vent[0] - avc) @ up < 0], .995)
for q in paths.values():
    m = mA if q['kind'] == 'atrial' else mV; q['t0'] /= m; q['t1'] /= m
esc = paths['lpf']['p'][int(len(paths['lpf']['p']) * .7)]
dE = {k: np.linalg.norm(meshes[k][0] - esc, axis=1) for k in aV}; mE = dE['ventricles'].max()

# colores por region: VD / VI / septo, y territorio de la DA
v = vent[0]; dL = cKDTree(cavLV[0]).query(v)[0]; dR = cKDTree(cavRV[0]).query(v)[0]
CL, CR, CS = ((np.array(c) / 255) ** 2.2 for c in ((186, 62, 66), (171, 92, 104), (206, 104, 84)))
w = sstep(-.12, .12, dR - dL)[:, None]; s = (1 - sstep(.30, .46, dL + dR))[:, None]
col = (CR * (1 - w) + CL * w) * (1 - .8 * s) + CS * .8 * s
lad = np.concatenate([load(i)[0] for i in LAD]); lad = lad[lad[:, 1] < .06]
oth = np.concatenate([load(i)[0] for i in LCX + RCA])
dl = cKDTree(lad).query(v)[0]; do = cKDTree(oth).query(v)[0]
isch = sstep(-.05, .16, do - dl) * (1 - sstep(.32, .52, dl)) * sstep(-.12, .02, dR - dL)

# coronarias y venas siguen el movimiento de la pared sobre la que discurren
T = cKDTree(vent[0]); onwall = {k: isch[T.query(meshes[k][0])[1]] for k in meshes if k.startswith('coronary') or k == 'cardiac_veins'}

# apertura de valvas: desplazamiento radial hacia el anillo (y hacia el flujo)
disp = {}
for k in leaflets:
    m = meshes['valve_' + k][0]
    if k in ('mitral', 'tricuspid'): ax = -up; c = m.mean(0)
    else:
        nxt = meshes['aorta' if k == 'aortic' else 'pulmonary_artery'][0]
        c = m.mean(0); ring = nxt[np.linalg.norm(nxt - c, axis=1) < .75]; ax = unit(ring.mean(0) - c)
    r = m - c; r = r - (r @ ax)[:, None] * ax; rl = np.linalg.norm(r, axis=1); Rm = np.quantile(rl, .95)
    amt = np.clip(1 - rl / Rm, 0, 1)
    disp[k] = (r / np.maximum(rl, .02)[:, None] * (.62 * Rm) + ax * .22 * Rm) * amt[:, None]

# ---------------------------------------------------------------- GLB
blob = bytearray(); views = []; acc = []; gm = []; nodes = []
def put(a, target, typ, ct, norm=False, mm=False):
    global blob
    while len(blob) % 4: blob.append(0)
    b = a.tobytes(); views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(b), target=target)); blob += b
    if target == 34962: views[-1]['byteStride'] = a.strides[0]
    d = dict(bufferView=len(views) - 1, componentType=ct, count=len(a) if a.ndim > 1 else a.size, type=typ)
    if norm: d['normalized'] = True
    if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
    acc.append(d); return len(acc) - 1
u8 = lambda a: np.round(np.clip(np.c_[a, np.zeros((len(a), 4 - a.shape[1]))], 0, 1) * 255).astype(np.uint8)
tri = 0
for k, (v, f) in meshes.items():
    at = dict(POSITION=put(v.astype('<f4'), 34962, 'VEC3', 5126, mm=True))
    nn = np.round(np.c_[normals(v, f), np.zeros(len(v))] * 127).astype(np.int8)
    at['NORMAL'] = put(nn, 34962, 'VEC3', 5120, True)
    if k in aA: at['_ACT'] = put(u8(np.c_[aA[k] / mA]), 34962, 'VEC4', 5121, True)
    if k in aV:
        at['_ACT'] = put(u8(np.c_[aV[k] / mV, dE[k] / mE, isch if k == 'ventricles' else np.zeros(len(v))]), 34962, 'VEC4', 5121, True)
    if k in onwall: at['_ACT'] = put(u8(np.c_[np.zeros((len(v), 2)), onwall[k]]), 34962, 'VEC4', 5121, True)
    if k == 'ventricles': at['COLOR_0'] = put(u8(np.c_[col, np.ones(len(v))]), 34962, 'VEC4', 5121, True)
    if k.startswith('valve_'): at['_DISP'] = put(disp[k[6:]].astype('<f4'), 34962, 'VEC3', 5126)
    ix = f.astype('<u2' if len(v) < 65536 else '<u4').reshape(-1)
    gm.append(dict(name=k, primitives=[dict(attributes=at, indices=put(ix, 34963, 'SCALAR', 5123 if len(v) < 65536 else 5125))]))
    nodes.append(dict(name=k, mesh=len(gm) - 1)); tri += len(f)
while len(blob) % 4: blob.append(0)
js = json.dumps(dict(asset=dict(version='2.0', generator='tools/build_heart.py', copyright='BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. Adaptado.'),
    scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=gm, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob))],
    extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization']), separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
out = ROOT / 'public/models/heart-atlas.glb'
out.write_bytes(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))

r3 = lambda p: [round(float(x), 3) for x in p]
def surf_pt(m, d): return m[0][np.argmax(m[0] @ unit(np.array(d, float)))]
def front(m, p, rad=.16):  # punto visible (anterior) de una malla cerca de p en el plano xy
    v = m[0]; q = v[np.hypot(v[:, 0] - p[0], v[:, 1] - p[1]) < rad]; return q[np.argmax(q[:, 2])]
sept = apex0 + .55 * (his0 - apex0); sept = (near(cavLV, sept) + near(cavRV, sept)) / 2
A = {
    'ra': cavRA[0].mean(0), 'la': cavLA[0].mean(0), 'rv': cavRV[0].mean(0), 'lv': cavLV[0].mean(0), 'septum': sept, 'apex': apex0,
    'aorta': front(fine('FJ3411'), fine('FJ3411')[0].mean(0) + [-.1, .15, 0]), 'pulmonary_artery': front(fine('FJ2966'), fine('FJ2966')[0].mean(0)),
    'svc': front(fine('FJ3645'), fine('FJ3645')[0].mean(0)), 'ivc': front((meshes['vena_cava'][0][meshes['vena_cava'][0][:, 1] < 0], None), [-.75, -1.3]),
    'pulmonary_veins': fine('FJ2933')[0].mean(0), 'lad': front(load('FJ2631'), [.6, -.15], .2), 'lcx': meshes['coronary_lcx'][0][np.argmax(meshes['coronary_lcx'][0][:, 1])],
    'rca': front(load('FJ2723') , [-.75, -.2], .3), 'cs': cs.mean(0), 'papillary': papL[0][0].mean(0),
    'sa': sa, 'av': av, 'his': paths['his']['p'][-1], 'lbb': paths['lbb']['p'][-1], 'rbb': paths['rbb']['p'][len(paths['rbb']['p']) // 2],
    'laf': paths['laf']['p'][len(paths['laf']['p']) // 2], 'lpf': paths['lpf']['p'][len(paths['lpf']['p']) // 2],
    'bachmann': paths['bachmann']['p'][len(paths['bachmann']['p']) // 2], 'internodal': paths['internodal_mid']['p'][len(paths['internodal_mid']['p']) // 2],
    'escape': esc, **{k: vc[k] for k in vc},
}
pl = [q for n, q in paths.items() if n.startswith('pk_l')]; far = max(pl, key=lambda q: q['p'][-1][0]); A['purkinje'] = far['p'][len(far['p']) // 2]
json.dump(dict(anchors={k: r3(p) for k, p in A.items()}, up=r3(up), avCenter=r3(avc), lvCenter=r3(cavLV[0].mean(0)), atrialCenter=r3((cavRA[0].mean(0) + cavLA[0].mean(0)) / 2), fourChamberNormal=r3(four_n), fourChamberPoint=r3((ann['mitral'] + ann['tricuspid'] + apex0) / 3),
    paths=[dict(id=n, kind=q['kind'], t0=round(q['t0'], 4), t1=round(q['t1'], 4), points=[r3(p) for p in q['p'][::(2 if q['kind'] == 'purkinje' and len(q['p']) > 6 else 1)]]) for n, q in paths.items()]),
    open(ROOT / 'src/modules/module4/atlas/heartAtlas.json', 'w'), separators=(',', ':'))
print('triangulos', tri, 'GLB MB', round(out.stat().st_size / 1e6, 2), 'paths', len(paths))
for k in A: print(k, r3(A[k]))
print('up', r3(up), '4c', r3(four_n)); print({n: (round(q['t0'], 2), round(q['t1'], 2)) for n, q in paths.items() if q['kind'] != 'purkinje'}, 'pk max', max(q['t1'] for q in paths.values()))
