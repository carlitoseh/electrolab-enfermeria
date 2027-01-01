"""Construye public/models/torso-atlas.glb y src/modules/module2/torso/torsoAtlas.json.

Fuente: BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0.
Uso:  python tools/build_torso.py <carpeta torso con los .obj FJxxxx> <carpeta corazon>
Requiere numpy y scipy.

El esqueleto es geometria original simplificada. En el atlas los brazos estan
pegados al costado y taparian V6, asi que la piel se remalla sin ellos y la pared
lateral se cierra con una curva suave: esa zona es una reconstruccion didactica.
Los puntos de colocacion se calculan a partir de costillas, esternon y claviculas.
"""
import json, struct, sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix

SRC, HEART = Path(sys.argv[1]), Path(sys.argv[2]); ROOT = Path(__file__).resolve().parent.parent
ORIGIN = np.array([0., -95., 1165.])   # mm del atlas; 1 unidad = 100 mm
ZLO, ZHI = 872., 1412.
to3 = lambda v: (lambda d: np.stack([d[..., 0], d[..., 2], -d[..., 1]], -1) / 100)(np.asarray(v, float) - ORIGIN)
sstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
fj = lambda s: ['FJ%d' % i for p in s.split() for i in range(int(p.split('-')[0]), int(p.split('-')[-1]) + 1)]

def load(i, d=SRC):
    v, f = [], []
    for l in open(d / f'{i}.obj', encoding='latin1'):
        if l.startswith('v '): v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('f '):
            q = [int(x.split('/')[0]) - 1 for x in l.split()[1:]]; f += [[q[0], q[k], q[k + 1]] for k in range(1, len(q) - 1)]
    return np.array(v), np.array(f)

def solid(meshes, lo, hi, h):
    """Ocupacion en rejilla h: dibuja la superficie y rellena el interior corte a corte."""
    n = np.ceil((hi - lo) / h).astype(int); g = np.zeros(n, bool)
    for v, f in meshes:
        t = v[f]; t = t[(t.max(1) > lo).all(1) & (t.min(1) < hi).all(1)]
        k = int(np.ceil(np.linalg.norm(np.ptp(t, axis=1), axis=1).max() / h * 1.6)) + 1
        for a in range(k + 1):
            for b in range(k + 1 - a):
                p = t[:, 0] + (t[:, 1] - t[:, 0]) * a / k + (t[:, 2] - t[:, 0]) * b / k
                q = ((p - lo) / h).astype(int); q = q[((q >= 0) & (q < n)).all(1)]; g[q[:, 0], q[:, 1], q[:, 2]] = 1
    for z in range(n[2]): g[:, :, z] = nd.binary_fill_holes(nd.binary_closing(np.pad(g[:, :, z], 2)))[2:-2, 2:-2]
    return g

def surface_nets(F, lo, h):
    s = F > 0; n = np.array(F.shape) - 1
    P = np.zeros((*n, 3)); C = np.zeros(n)
    cr = lambda *o: (slice(o[0], o[0] + n[0]), slice(o[1], o[1] + n[1]), slice(o[2], o[2] + n[2]))
    for ax in range(3):
        for i in (0, 1):
            for j in (0, 1):
                o = [0, 0, 0]; oth = [k for k in range(3) if k != ax]; o[oth[0]], o[oth[1]] = i, j; o2 = o[:]; o2[ax] = 1
                a, b = F[cr(*o)], F[cr(*o2)]; m = (a > 0) != (b > 0)
                t = np.where(m, a / np.where(m, a - b, 1), 0)
                P[..., ax] += np.where(m, t, 0); P[..., oth[0]] += m * i; P[..., oth[1]] += m * j; C += m
    ok = C > 0; idx = -np.ones(n, int); idx[ok] = np.arange(ok.sum())
    V = (np.argwhere(ok) + P[ok] / C[ok][:, None] + .5) * h + lo; T = []
    for ax in range(3):
        u, w = (ax + 1) % 3, (ax + 2) % 3; d = np.eye(3, dtype=int)
        e = np.argwhere(np.diff(s.astype(np.int8), axis=ax) != 0); e = e[(e[:, u] > 0) & (e[:, w] > 0) & (e[:, u] < n[u]) & (e[:, w] < n[w])]
        q = [idx[tuple((e - a * d[u] - b * d[w]).T)] for a, b in ((1, 1), (0, 1), (0, 0), (1, 0))]
        fl = s[tuple(e.T)]
        A = np.stack([q[0], q[1], q[2]], 1); B = np.stack([q[0], q[2], q[3]], 1)
        for X in (A, B): X[~fl] = X[~fl][:, ::-1]; T.append(X)
    return V, np.concatenate(T)

def smooth(v, f, n):
    i = np.r_[f[:, 0], f[:, 1], f[:, 2]]; j = np.r_[f[:, 1], f[:, 2], f[:, 0]]
    A = coo_matrix((np.ones(len(i) * 2), (np.r_[i, j], np.r_[j, i])), shape=(len(v),) * 2).tocsr(); A.data[:] = 1; d = np.maximum(np.asarray(A.sum(1)), 1)
    for _ in range(n):
        for k in (.5, -.53): v = v + k * (A @ v / d - v)
    return v

def cluster(v, f, c):
    """Simplifica fundiendo los vertices de cada celda de c mm."""
    _, inv = np.unique(np.floor(v / c).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1); m = inv.max() + 1
    w = np.stack([np.bincount(inv, v[:, k], m) for k in range(3)], 1) / np.bincount(inv, minlength=m)[:, None]
    f = inv[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    _, k = np.unique(np.sort(f, 1), axis=0, return_index=True); f = f[k]
    u, i = np.unique(f, return_inverse=True); return w[u], i.reshape(f.shape)

def normals(v, f):
    n = np.zeros_like(v); c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3): np.add.at(n, f[:, k], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)

def merge(p):
    o = np.cumsum([0] + [len(v) for v, _ in p]); return np.concatenate([v for v, _ in p]), np.concatenate([f + k for (_, f), k in zip(p, o)])

# ------------------------------------------------------------------ piel sin brazos
h = 2.5; lo = np.array([-262., -262., ZLO - 12]); hi = np.array([262., 62., ZHI + 12])
g = solid([load('FJ2810')], lo, hi, h)
X, Y, Z = (lo[k] + (np.arange(g.shape[k]) + .5) * h for k in range(3))
for k, z in enumerate(Z):
    wall = np.maximum(150 + 10 * sstep(1085, 1185, z) - 5 * ((Y + 62) / 48) ** 2, 140)   # pared lateral curva, sin brazos
    lim = wall + (208 - wall) * sstep(1186, 1300, z)
    if z > 1060: g[:, :, k] &= abs(X)[:, None] < lim[None]
    if z < 1140:                                        # brazos sueltos: solo la pieza central
        L, _ = nd.label(nd.binary_opening(g[:, :, k], iterations=2)); g[:, :, k] = L == L[np.argmin(abs(X)), np.argmin(abs(Y + 95))]
    if z < ZLO or z > ZHI: g[:, :, k] = 0
F = nd.gaussian_filter(g.astype(np.float32), 1.5) - .5
F = nd.gaussian_filter(F, [.6, .6, 2.2])[::2, ::2, ::2]
skin = surface_nets(F, lo, h * 2); skin = smooth(*skin, 3), skin[1]

# ------------------------------------------------------------------ esqueleto y corazon
RL = dict(zip(range(1, 13), fj('3228-3236') + ['FJ3225', 'FJ3226', 'FJ3227']))
RR = dict(zip(range(1, 13), ['FJ3334', 'FJ3336', 'FJ3338', 'FJ3340', 'FJ3342', 'FJ3344', 'FJ3346', 'FJ3347', 'FJ3348', 'FJ3330', 'FJ3331', 'FJ3332']))
CL = dict(zip(range(1, 8), ['FJ3239', 'FJ3242', 'FJ3245', 'FJ3248', 'FJ3251', 'FJ3254', 'FJ3255']))
CR = dict(zip(range(1, 8), ['FJ3333', 'FJ3335', 'FJ3337', 'FJ3339', 'FJ3341', 'FJ3343', 'FJ3345']))
def bones(l, c, it=4): return merge([(lambda v, f: (smooth(v, f, it), f))(*cluster(*load(i), c)) for i in l])
vert = [i for i in fj('3154-3160 3162-3163 3165-3175 3202-3212 3214-3217 3220-3224') if load(i)[0][:, 2].max() < ZHI - 4 and load(i)[0][:, 2].min() > ZLO + 6]
hs = [load(i, HEART) for i in ('FJ2428', 'FJ2438', 'FJ2439', 'FJ2422', 'FJ2423', 'FJ2424', 'FJ2425')]
hv = np.concatenate([v for v, _ in hs]); hlo, hhi = hv.min(0) - 9, hv.max(0) + 9
hF = nd.gaussian_filter(solid(hs, hlo, hhi, 2.).astype(np.float32), 1.6)[::2, ::2, ::2] - .5
heart = surface_nets(hF, hlo, 4.); heart = smooth(*heart, 4), heart[1]
meshes = {'skin': skin, 'heart': heart, 'ribs': bones([*RL.values(), *RR.values()], 3.2), 'cartilage': bones([*CL.values(), *CR.values()], 3.),
    'sternum': bones(['FJ3153', 'FJ3178', 'FJ3290'], 2.6), 'clavicles': bones(['FJ3237', 'FJ3362'], 2.5), 'scapulae': bones(['FJ3279', 'FJ3384'], 3.2), 'spine': bones(vert, 3.4)}

# ------------------------------------------------------------------ referencias en mm del atlas
sv, sf = skin; T0, E1, E2 = sv[sf[:, 0]], sv[sf[:, 1]] - sv[sf[:, 0]], sv[sf[:, 2]] - sv[sf[:, 0]]; SN = normals(sv, sf)
def cast(o, d):
    """Salida de la piel desde un punto interior o en direccion d."""
    o, d = np.array(o, float), np.array(d, float); d /= np.linalg.norm(d)
    p = np.cross(d, E2); det = (E1 * p).sum(1); det = np.where(abs(det) < 1e-9, 1e-9, det); t = o - T0
    u = (t * p).sum(1) / det; q = np.cross(t, E1); w = (d * q).sum(1) / det; s = (E2 * q).sum(1) / det
    k = np.where((u >= -1e-6) & (w >= -1e-6) & (u + w <= 1 + 1e-6) & (s > 0))[0]
    if not len(k): raise ValueError((o, d))
    k = k[np.argmax(s[k])]; n = (1 - u[k] - w[k]) * SN[sf[k, 0]] + u[k] * SN[sf[k, 1]] + w[k] * SN[sf[k, 2]]
    return o + d * s[k], n / np.linalg.norm(n)
front = lambda x, z: cast([x, -95, z], [0, -1, 0])
back = lambda x, z: cast([x, -60, z], [0, 1, 0])
side = lambda y, z: cast([60, y, z], [1, 0, 0])
bl = {k: np.concatenate([load(RL[k])[0]] + ([load(CL[k])[0]] if k in CL else [])) for k in RL}
br = {k: np.concatenate([load(RR[k])[0]] + ([load(CR[k])[0]] if k in CR else [])) for k in RR}
def zfront(v, x, w=4):  # altura de la costilla en su cara anterior a la distancia x de la linea media
    q = v[(abs(v[:, 0] - x) < w) & (v[:, 1] < -95)]; return q[:, 2].min(), q[:, 2].max()
def eic(b, k, x): return (zfront(b[k], x)[0] + zfront(b[k + 1], x)[1]) / 2
body = load('FJ3178')[0]; man = load('FJ3290')[0]; cla = load('FJ3237')[0]
louis = (body[:, 2].max() + man[:, 2].min()) / 2
mcl = (cla[:, 0].min() + cla[:, 0].max()) / 2
z4L = eic(bl, 4, 27); z4R = eic(br, 4, -27)
half = lambda z: abs(body[abs(body[:, 2] - z) < 6][:, 0]).max()
xs = half(z4L) + 9                                       # centro del electrodo pegado al borde
z5 = eic(bl, 5, mcl)
AAL, MAL = -112., -62.
P = {'V1': front(-xs, z4R), 'V2': front(xs, z4L), 'V4': front(mcl, z5), 'V5': side(AAL, z5), 'V6': side(MAL, z5)}
mid = (P['V2'][0] + P['V4'][0]) / 2; P['V3'] = front(mid[0], mid[2])
# derechas (espejo anatomico, medido sobre sus propias costillas) y posteriores (al nivel de V6)
mclR = -(lambda v: (abs(v[:, 0]).min() + abs(v[:, 0]).max()) / 2)(load('FJ3362')[0]); z5R = eic(br, 5, mclR)
sideR = lambda y, z: cast([-60, y, z], [-1, 0, 0])
sca = load('FJ3279')[0]; tip = sca[sca[:, 2] < sca[:, 2].min() + 6].mean(0)
PAL, PARA = -18., 32.
P |= {'V4R': front(mclR, z5R), 'V5R': sideR(AAL, z5R), 'V6R': sideR(MAL, z5R), 'V7': side(PAL, z5), 'V8': back(tip[0], z5), 'V9': back(PARA, z5)}
mid = (P['V1'][0] + P['V4R'][0]) / 2; P['V3R'] = front(mid[0], mid[2])
P |= {'mclR': front(mclR, 1262), 'aalR': sideR(AAL, 1090), 'malR': sideR(MAL, 1075), 'eic4L': front(62, eic(bl, 4, 62)), 'eic5L': front(mcl, eic(bl, 5, mcl)),
    'pal': side(PAL, 1080), 'scapLine': back(tip[0], 1095), 'para': back(PARA, 1070), 'tip': back(tip[0], tip[2] + 4)}
P |= {'RA': front(-150, 1300), 'LA': front(150, 1300), 'RL': front(-102, 918), 'LL': front(102, 918),
    'PAD_STERNAL': front(-72, 1250), 'PAD_APEX': side(MAL - 6, z5), 'PAD_ANT': front(56, 1152), 'PAD_POST': back(66, 1140), 'DEVICE': front(112, 1296),
    'louis': front(0, louis), 'clavicle': front(-78, 1332), 'mcl': front(mcl, 1262), 'aal': side(AAL, 1090), 'mal': side(MAL, 1075), 'eic4': front(-62, eic(br, 4, -62)), 'eic5': front(-mcl, eic(br, 5, -mcl)),
    'xiphoid': front(0, 1172), 'scapula': back(100, 1250), 'scapulaTip': back(112, 1190), 'spine': back(0, 1230), 'rib2': front(-48, sum(zfront(br[2], -44)) / 2)}
off = lambda r, e=1.2: r[0] + r[1] * e
line = lambda fn, z0, z1: [off(fn(z)) for z in np.linspace(z0, z1, 46)]
def space(b, k, sgn, x1): return [off(front(sgn * x, eic(b, k, sgn * x))) for x in np.linspace(26, x1, 16)]
axis = lambda a: cast([0, -95, z5], [np.sin(a), -np.cos(a), 0])
a4, a6 = (np.arctan2(P[k][0][0], -(P[k][0][1] + 95)) for k in ('V4', 'V6'))
a4R, a6R, a9 = (np.arctan2(P[k][0][0], -(P[k][0][1] + 95)) for k in ('V4R', 'V6R', 'V9'))
axisR = lambda a: cast([0, -95, z5R], [np.sin(a), -np.cos(a), 0])
Ls = {'mclR': line(lambda z: front(mclR, z), 1318, 1070), 'aalR': line(lambda z: sideR(AAL, z), 1192, 1070), 'malR': line(lambda z: sideR(MAL, z), 1196, 1070),
    'levelR': [off(axisR(a)) for a in np.linspace(a4R, a6R, 40)], 'levelPost': [off(axis(a)) for a in np.linspace(a6, a9, 50)],
    'pal': line(lambda z: side(PAL, z), 1192, 1060), 'scapLine': line(lambda z: back(tip[0], z), 1186, 1060), 'para': line(lambda z: back(PARA, z), 1250, 1060), 'mcl': line(lambda z: front(mcl, z), 1318, 1070), 'aal': line(lambda z: side(AAL, z), 1192, 1070), 'mal': line(lambda z: side(MAL, z), 1196, 1070),
    'level': [off(axis(a)) for a in np.linspace(a4, a6, 40)], 'louis': [off(front(x, louis)) for x in np.linspace(-24, 24, 12)],
    'eic4r': space(br, 4, -1, 80), 'eic4l': space(bl, 4, 1, 80), 'eic5r': space(br, 5, -1, 88), 'eic5l': space(bl, 5, 1, 88)}

# comprobaciones anatomicas
ribat = lambda p: sorted((round(float(np.linalg.norm(v - p, axis=1).min())), k) for k, v in bl.items())[:3]
for k in ('V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V3R', 'V4R', 'V5R', 'V6R', 'V7', 'V8', 'V9', 'PAD_ANT', 'DEVICE'): print(k, P[k][0].round(0), 'costillas (mm,n):', ribat(P[k][0] * ([-1, 1, 1] if k == 'V1' or k[-1] == 'R' else [1, 1, 1])))
print('louis', louis, 'mcl', mcl, 'EIC4', z4L, z4R, 'nivel V4', z5, '| 4a en x=27', zfront(bl[4], 27), '5a', zfront(bl[5], 27), '| 5a en LMC', zfront(bl[5], mcl), '6a', zfront(bl[6], mcl))

# ------------------------------------------------------------------ GLB (posiciones int16)
blob = bytearray(); views, acc, gm, nodes = [], [], [], []; tri = 0
def put(a, target, typ, ct, **kw):
    blob.extend(b'\0' * (-len(blob) % 4)); b = a.tobytes(); w = dict(buffer=0, byteOffset=len(blob), byteLength=len(b), target=target)
    if target == 34962: w['byteStride'] = a.strides[0]
    views.append(w); blob.extend(b); acc.append(dict(bufferView=len(views) - 1, componentType=ct, count=len(a) if a.ndim > 1 else a.size, type=typ, **kw)); return len(acc) - 1
for k, (v, f) in meshes.items():
    v = to3(v); s = float(abs(v).max()); q = np.c_[np.round(v / s * 32767), np.zeros(len(v))].astype('<i2')
    n = np.c_[np.round(normals(v, f) * 127), np.zeros(len(v))].astype(np.int8); big = len(v) > 65535
    at = dict(POSITION=put(q, 34962, 'VEC3', 5122, normalized=True, min=q[:, :3].min(0).tolist(), max=q[:, :3].max(0).tolist()), NORMAL=put(n, 34962, 'VEC3', 5120, normalized=True))
    gm.append(dict(name=k, primitives=[dict(attributes=at, indices=put(f.astype('<u4' if big else '<u2').reshape(-1), 34963, 'SCALAR', 5125 if big else 5123))]))
    nodes.append(dict(name=k, mesh=len(gm) - 1, scale=[s] * 3)); tri += len(f); print(k, len(v), len(f))
blob.extend(b'\0' * (-len(blob) % 4))
js = json.dumps(dict(asset=dict(version='2.0', generator='tools/build_torso.py', copyright='BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. Adaptado.'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=gm, accessors=acc, bufferViews=views,
    buffers=[dict(byteLength=len(blob))], extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization']), separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
out = ROOT / 'public/models/torso-atlas.glb'
out.write_bytes(struct.pack('<4sII', b'glTF', 2, 20 + len(js) + 8 + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
r = lambda a: [round(float(x), 4) for x in a]
dst = ROOT / 'src/modules/module2/torso'; dst.mkdir(exist_ok=True)
json.dump(dict(points={k: dict(p=r(to3(p)), n=r([n[0], n[2], -n[1]])) for k, (p, n) in P.items()}, lines={k: [r(to3(p)) for p in l] for k, l in Ls.items()}), open(dst / 'torsoAtlas.json', 'w'), separators=(',', ':'))
print('triangulos', tri, 'MB', round(out.stat().st_size / 1e6, 2))
