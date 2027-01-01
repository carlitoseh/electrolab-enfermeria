import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { Bvh, Line, OrbitControls, useGLTF } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AnchorItem, createLabelElements, LabelElements, LabelOverlay, LabelProjector } from '../../../components/three/AnchorLabels';
import { SceneBoundary, StudioLight } from '../../../components/three/Studio';
import { PlacedState, PracticeMode, REFERENCES, TargetItem, TorsoView } from '../placement';
import { DEVICE_CLEARANCE, DEVICE_RADIUS, LANDMARK_COLOR, LINES, POINTS, SurfacePoint, TORSO_MODEL_URL } from './torsoAtlas';

const FOV = 28;
/** Ángulo (grados), altura del punto de mira y semialto/semiancho que deben caber en pantalla. */
const VIEWS: Record<TorsoView, { theta: number; phi: number; y: number; x: number; half: [number, number] }> = {
  front: { theta: 0, phi: 88, x: 0, y: -0.2, half: [2.95, 2.5] },
  chest: { theta: 26, phi: 84, x: 0.35, y: 0.15, half: [1.75, 1.75] },
  side: { theta: 78, phi: 86, x: 0.3, y: 0.05, half: [2.1, 1.7] },
  chestR: { theta: -26, phi: 84, x: -0.35, y: 0.15, half: [1.75, 1.75] },
  sideR: { theta: -78, phi: 86, x: -0.3, y: 0.05, half: [2.1, 1.7] },
  backL: { theta: 142, phi: 86, x: 0.35, y: 0, half: [1.95, 1.85] },
  back: { theta: 180, phi: 88, x: 0, y: -0.2, half: [2.95, 2.5] },
};

type Zone = 'left' | 'right' | 'posterior';
const zoneOf = (mode: PracticeMode): Zone => (mode === 'right' || mode === 'posterior' ? mode : 'left');

/** `zone` limita la referencia a las prácticas en las que aporta algo. */
const LANDMARKS: { id: string; label: string; short: string; color: string; ap?: boolean; zone?: Zone[] }[] = [
  { id: 'louis', label: 'Ángulo de Louis', short: 'Louis', color: LANDMARK_COLOR.bone },
  { id: 'clavicle', label: 'Clavícula', short: 'Clavíc.', color: LANDMARK_COLOR.bone },
  { id: 'rib2', label: '2.ª costilla', short: '2.ª cost.', color: LANDMARK_COLOR.bone },
  { id: 'eic4', label: '4.º espacio intercostal', short: '4.º EIC', color: LANDMARK_COLOR.space4, zone: ['left'] },
  { id: 'eic4L', label: '4.º espacio intercostal', short: '4.º EIC', color: LANDMARK_COLOR.space4, zone: ['right'] },
  { id: 'eic5', label: '5.º espacio intercostal', short: '5.º EIC', color: LANDMARK_COLOR.space5, zone: ['left'] },
  { id: 'eic5L', label: '5.º espacio intercostal', short: '5.º EIC', color: LANDMARK_COLOR.space5, zone: ['right'] },
  { id: 'mcl', label: 'Línea medioclavicular', short: 'LMC', color: LANDMARK_COLOR.mcl, zone: ['left'] },
  { id: 'mclR', label: 'Línea medioclavicular', short: 'LMC', color: LANDMARK_COLOR.mcl, zone: ['right'] },
  { id: 'aal', label: 'Línea axilar anterior', short: 'LAA', color: LANDMARK_COLOR.aal, zone: ['left'] },
  { id: 'aalR', label: 'Línea axilar anterior', short: 'LAA', color: LANDMARK_COLOR.aal, zone: ['right'] },
  { id: 'mal', label: 'Línea axilar media', short: 'LAM', color: LANDMARK_COLOR.mal, zone: ['left', 'posterior'] },
  { id: 'malR', label: 'Línea axilar media', short: 'LAM', color: LANDMARK_COLOR.mal, zone: ['right'] },
  { id: 'pal', label: 'Línea axilar posterior', short: 'LAP', color: LANDMARK_COLOR.aal, zone: ['posterior'] },
  { id: 'scapLine', label: 'Línea medioescapular', short: 'L. escap.', color: LANDMARK_COLOR.mcl, zone: ['posterior'] },
  { id: 'para', label: 'Línea paravertebral', short: 'L. parav.', color: LANDMARK_COLOR.space4, zone: ['posterior'] },
  { id: 'tip', label: 'Punta de la escápula', short: 'Punta esc.', color: LANDMARK_COLOR.bone, zone: ['posterior'] },
  { id: 'scapula', label: 'Escápula izquierda', short: 'Escápula', color: LANDMARK_COLOR.bone },
  { id: 'spine', label: 'Columna torácica', short: 'Columna', color: LANDMARK_COLOR.bone },
  { id: 'DEVICE', label: 'Generador MCP/DAI', short: 'MCP/DAI', color: '#fbbf24', ap: true },
];

const noRaycast = () => null;
const UP = new THREE.Vector3(0, 1, 0);

/** Lleva un punto cercano a la superficie de la piel siguiendo la normal. */
type Projector = (origin: THREE.Vector3, normal: THREE.Vector3) => THREE.Vector3 | null;

function tangentFrame(n: THREE.Vector3) {
  const right = new THREE.Vector3().crossVectors(UP, n).normalize();
  return { right, up: new THREE.Vector3().crossVectors(n, right).normalize() };
}

/** Malla rectangular con esquinas redondeadas (por textura) adaptada a la curva del tórax. */
function conformPad(at: SurfacePoint, w: number, h: number, lift: number, project: Projector): THREE.BufferGeometry {
  const nx = 14;
  const ny = 16;
  const g = new THREE.PlaneGeometry(w, h, nx, ny);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const { right, up } = tangentFrame(at.n);
  const q = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    q.copy(at.p).addScaledVector(right, pos.getX(i)).addScaledVector(up, pos.getY(i));
    const hit = project(q, at.n);
    if (hit) q.copy(hit);
    q.addScaledVector(at.n, lift);
    pos.setXYZ(i, q.x, q.y, q.z);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

function makeTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const FONT = 'Inter, system-ui, sans-serif';

/** `ref`: electrodo del ECG estándar que ya está puesto y solo orienta. */
type MarkerState = 'hint' | 'active' | 'ok' | 'wrong' | 'ref';

function padTexture(item: TargetItem, state: MarkerState) {
  const [w, h] = [item.pad![0] * 42, item.pad![1] * 42];
  return makeTexture(w, h, (c) => {
    const hint = state === 'hint' || state === 'active';
    c.beginPath();
    c.roundRect(12, 12, w - 24, h - 24, 54);
    c.fillStyle = hint ? (state === 'active' ? 'rgba(56,189,248,0.30)' : 'rgba(15,23,42,0.30)') : '#f1f5f9';
    c.fill();
    c.lineWidth = 9;
    c.strokeStyle = hint ? (state === 'active' ? '#7dd3fc' : '#e2e8f0') : state === 'ok' ? '#22c55e' : '#f43f5e';
    if (hint) c.setLineDash([24, 18]);
    c.stroke();
    c.setLineDash([]);
    if (!hint) {
      // Gel conductor visible bajo la lámina
      c.beginPath();
      c.roundRect(44, 44, w - 88, h - 88, 34);
      c.fillStyle = state === 'ok' ? item.color : '#e11d48';
      c.fill();
    }
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${Math.min(58, (w - 120) / (item.shortLabel.length * 0.68))}px ${FONT}`;
    c.fillText(item.shortLabel, w / 2, h / 2);
  });
}

function electrodeTexture(item: TargetItem, state: MarkerState) {
  return makeTexture(192, 192, (c) => {
    const hint = state === 'hint' || state === 'active';
    c.beginPath();
    c.arc(96, 96, 84, 0, Math.PI * 2);
    c.fillStyle = hint ? (state === 'active' ? 'rgba(16,185,129,0.55)' : 'rgba(15,23,42,0.5)') : state === 'ref' ? '#64748b' : item.color;
    c.fill();
    c.lineWidth = hint ? 8 : 15;
    c.strokeStyle = hint ? (state === 'active' ? '#a7f3d0' : '#e2e8f0') : state === 'ok' ? '#22c55e' : state === 'ref' ? '#cbd5e1' : '#f43f5e';
    if (hint) c.setLineDash([20, 15]);
    c.stroke();
    c.fillStyle = hint || state === 'ref' ? '#ffffff' : (item.textColor ?? '#ffffff');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${[98, 78, 58][item.shortLabel.length - 1]}px ${FONT}`;
    c.fillText(item.shortLabel, 96, 101);
  });
}

const Marker: React.FC<{
  item: TargetItem;
  at: SurfacePoint;
  state: MarkerState;
  project: Projector;
  onGrab?: (e: ThreeEvent<PointerEvent>) => void;
}> = ({ item, at, state, project, onGrab }) => {
  const hint = state === 'hint' || state === 'active';
  const texture = useMemo(() => (item.pad ? padTexture(item, state) : electrodeTexture(item, state)), [item, state]);
  useEffect(() => () => texture.dispose(), [texture]);

  const pad = useMemo(
    () => (item.pad ? conformPad(at, item.pad[0] / 10, item.pad[1] / 10, hint ? 0.012 : 0.03, project) : null),
    [item, at, hint, project]
  );
  useEffect(() => () => pad?.dispose(), [pad]);
  const quat = useMemo(() => {
    const { right, up } = tangentFrame(at.n);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, at.n));
  }, [at]);

  const handlers = onGrab
    ? {
        onPointerDown: onGrab,
        onClick: (e: ThreeEvent<MouseEvent>) => e.stopPropagation(),
        onPointerOver: () => (document.body.style.cursor = 'grab'),
        onPointerOut: () => (document.body.style.cursor = ''),
      }
    : { raycast: noRaycast };

  // Sin iluminación: los colores IEC deben verse exactos
  const face = (
    <meshBasicMaterial
      map={texture}
      transparent
      toneMapped={false}
      polygonOffset
      polygonOffsetFactor={-4}
      polygonOffsetUnits={-4}
      depthWrite={false}
      fog={false}
    />
  );

  if (pad) {
    return (
      <mesh geometry={pad} renderOrder={hint ? 4 : 6} {...handlers}>
        {face}
      </mesh>
    );
  }
  return (
    <group position={at.p} quaternion={quat}>
      {!hint && (
        <mesh rotation-x={Math.PI / 2} position-z={0.02} raycast={noRaycast} renderOrder={5}>
          <cylinderGeometry args={[0.13, 0.15, 0.05, 40]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.5} fog={false} />
        </mesh>
      )}
      <mesh position-z={hint ? 0.025 : 0.052} renderOrder={6} {...handlers}>
        <circleGeometry args={[0.15, 40]} />
        {face}
      </mesh>
    </group>
  );
};

/** Marcapasos/DAI subclavicular izquierdo con su zona de exclusión de 8 cm. */
const Device: React.FC<{ project: Projector }> = ({ project }) => {
  const at = POINTS.DEVICE;
  const { quat, ring } = useMemo(() => {
    const { right, up } = tangentFrame(at.n);
    let run: THREE.Vector3[] = [];
    const runs: THREE.Vector3[][] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const r = DEVICE_CLEARANCE + DEVICE_RADIUS;
      const q = at.p.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
      const hit = project(q, at.n);
      if (hit) run.push(hit.addScaledVector(at.n, 0.02));
      else if (run.length) {
        runs.push(run);
        run = [];
      }
    }
    if (run.length) runs.push(run);
    return { ring: runs.filter((l) => l.length > 1), quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, at.n)) };
  }, [at, project]);
  return (
    <>
      <group position={at.p} quaternion={quat}>
        <mesh scale={[1, 0.88, 0.28]} raycast={noRaycast}>
          <sphereGeometry args={[DEVICE_RADIUS, 40, 24]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.32} fog={false} />
        </mesh>
      </group>
      {ring.map((l, i) => (
        <Line key={i} points={l} color="#fbbf24" lineWidth={2} dashed dashSize={0.09} gapSize={0.06} fog={false} raycast={noRaycast} />
      ))}
    </>
  );
};

const LINE_STYLE: { id: string; color: string; width: number; dashed?: boolean; opacity?: number; zone?: Zone[] }[] = [
  { id: 'louis', color: LANDMARK_COLOR.bone, width: 3 },
  { id: 'eic4r', color: LANDMARK_COLOR.space4, width: 2.5, opacity: 0.85 },
  { id: 'eic4l', color: LANDMARK_COLOR.space4, width: 2.5, opacity: 0.85 },
  { id: 'eic5r', color: LANDMARK_COLOR.space5, width: 2.5, opacity: 0.85 },
  { id: 'eic5l', color: LANDMARK_COLOR.space5, width: 2.5, opacity: 0.85 },
  { id: 'mcl', color: LANDMARK_COLOR.mcl, width: 1.5, dashed: true, zone: ['left'] },
  { id: 'aal', color: LANDMARK_COLOR.aal, width: 1.5, dashed: true, zone: ['left'] },
  { id: 'mal', color: LANDMARK_COLOR.mal, width: 1.5, dashed: true, zone: ['left', 'posterior'] },
  { id: 'level', color: '#f8fafc', width: 1.2, dashed: true, opacity: 0.7, zone: ['left'] },
  { id: 'mclR', color: LANDMARK_COLOR.mcl, width: 1.5, dashed: true, zone: ['right'] },
  { id: 'aalR', color: LANDMARK_COLOR.aal, width: 1.5, dashed: true, zone: ['right'] },
  { id: 'malR', color: LANDMARK_COLOR.mal, width: 1.5, dashed: true, zone: ['right'] },
  { id: 'levelR', color: '#f8fafc', width: 1.2, dashed: true, opacity: 0.7, zone: ['right'] },
  { id: 'pal', color: LANDMARK_COLOR.aal, width: 1.5, dashed: true, zone: ['posterior'] },
  { id: 'scapLine', color: LANDMARK_COLOR.mcl, width: 1.5, dashed: true, zone: ['posterior'] },
  { id: 'para', color: LANDMARK_COLOR.space4, width: 1.5, dashed: true, zone: ['posterior'] },
  { id: 'levelPost', color: '#f8fafc', width: 1.6, dashed: true, opacity: 0.85, zone: ['posterior'] },
];

const BONES = ['ribs', 'cartilage', 'sternum', 'clavicles', 'scapulae', 'spine'] as const;

export interface TorsoSceneProps {
  mode: PracticeMode;
  items: TargetItem[];
  placed: Record<string, PlacedState>;
  selectedId: string | null;
  showHints: boolean;
  /** Referencias óseas: esqueleto, líneas y etiquetas. */
  showLandmarks: boolean;
  showHeart: boolean;
  showDevice: boolean;
  view: TorsoView;
  /** Cambia para volver a encuadrar la misma vista. */
  viewTick: number;
  onPlace: (itemId: string, at: SurfacePoint) => void;
  onSelect: (itemId: string) => void;
}

const Rig: React.FC<{ view: TorsoView; tick: number; controlsRef: React.RefObject<OrbitControlsImpl> }> = ({ view, tick, controlsRef }) => {
  const { camera, size } = useThree();
  const animating = useRef(true);
  const goal = useRef({ s: new THREE.Spherical(), target: new THREE.Vector3() });
  const aspect = size.width / size.height;

  useEffect(() => {
    const v = VIEWS[view];
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const radius = Math.max(v.half[0] / tan, v.half[1] / (tan * aspect));
    goal.current.s.set(radius, THREE.MathUtils.degToRad(v.phi), THREE.MathUtils.degToRad(v.theta));
    goal.current.target.set(v.x, v.y, 0);
    animating.current = true;
  }, [view, tick, aspect]);

  useFrame(({ scene }, dt) => {
    const c = controlsRef.current;
    if (!c) return;
    if (animating.current) {
      const k = 1 - Math.exp(-Math.min(dt, 0.4) * 6);
      const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(c.target));
      const to = goal.current.s;
      const dTheta = THREE.MathUtils.euclideanModulo(to.theta - s.theta + Math.PI, Math.PI * 2) - Math.PI;
      s.theta += dTheta * k;
      s.phi += (to.phi - s.phi) * k;
      s.radius += (to.radius - s.radius) * k;
      c.target.lerp(goal.current.target, k);
      camera.position.setFromSpherical(s).add(c.target);
      c.update();
      if (Math.abs(dTheta) + Math.abs(to.phi - s.phi) + Math.abs(to.radius - s.radius) < 0.004) animating.current = false;
    }
    // La niebla apaga la mitad lejana del esqueleto para que no confunda
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      const d = camera.position.length();
      fog.near = d - 0.7;
      fog.far = d + 1.1;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.09}
      enablePan={false}
      minDistance={4.5}
      maxDistance={22}
      minPolarAngle={0.6}
      maxPolarAngle={2.2}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
};

/** Permite soltar sobre la piel los elementos arrastrados desde la bandeja. */
export type PickAt = (clientX: number, clientY: number) => SurfacePoint | null;

const Torso: React.FC<TorsoSceneProps & { pickRef: React.MutableRefObject<PickAt | null>; labels: AnchorItem[]; labelElements: LabelElements; onReady: () => void }> = (props) => {
  const { mode, items, placed, selectedId, showHints, showLandmarks, showHeart, showDevice, view, viewTick, onPlace, onSelect, pickRef, labels, labelElements } = props;
  const { nodes } = useGLTF(TORSO_MODEL_URL) as unknown as { nodes: Record<string, THREE.Mesh> };
  const { camera, gl } = useThree();
  const { onReady } = props;
  useEffect(onReady, [onReady]);
  const [skin, setSkin] = useState<THREE.Mesh | null>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const [drag, setDrag] = useState<{ id: string; at: SurfacePoint } | null>(null);
  const placeRef = useRef(onPlace);
  placeRef.current = onPlace;

  const ray = useMemo(() => {
    const r = new THREE.Raycaster();
    (r as THREE.Raycaster & { firstHitOnly?: boolean }).firstHitOnly = true;
    return r;
  }, []);

  const project = useMemo<Projector>(() => {
    const dir = new THREE.Vector3();
    const from = new THREE.Vector3();
    return (origin, normal) => {
      if (!skin) return null;
      skin.updateWorldMatrix(true, false);
      ray.set(from.copy(origin).addScaledVector(normal, 1), dir.copy(normal).negate());
      const hit = ray.intersectObject(skin, false)[0];
      return hit && hit.distance < 1.9 ? hit.point.clone() : null;
    };
  }, [skin, ray]);

  const pick = useCallback<PickAt>(
    (x, y) => {
      if (!skin) return null;
      const r = gl.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObject(skin, false)[0];
      return hit ? { p: hit.point.clone(), n: hit.normal!.clone().normalize() } : null;
    },
    [skin, gl, camera, ray]
  );
  useEffect(() => {
    pickRef.current = pick;
    return () => {
      pickRef.current = null;
    };
  }, [pick, pickRef]);

  const grab = (id: string) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onSelect(id);
    const controls = controlsRef.current;
    if (controls) controls.enabled = false;
    document.body.style.cursor = 'grabbing';
    const start = { x: e.clientX, y: e.clientY };
    let last: SurfacePoint | null = null;
    const move = (ev: PointerEvent) => {
      if (!last && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 5) return;
      const at = pick(ev.clientX, ev.clientY);
      if (at) {
        last = at;
        setDrag({ id, at });
      }
    };
    const end = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      if (controls) controls.enabled = true;
      document.body.style.cursor = '';
      setDrag(null);
      if (last && ev.type === 'pointerup') placeRef.current(id, last);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  const isVisible = useCallback((s: AnchorItem, cam: THREE.Camera) => {
    const { p, n } = POINTS[s.id];
    return n.dot(cam.position) - n.dot(p) > 0.28 * cam.position.distanceTo(p);
  }, []);

  return (
    <>
      <fog attach="fog" args={['#6b4438', 10, 13]} />
      <StudioLight />
      <Bvh firstHitOnly>
        <mesh
          ref={setSkin}
          geometry={nodes.skin.geometry}
          scale={nodes.skin.scale}
          renderOrder={2}
          onClick={(e) => {
            if (e.delta > 6 || !selectedId) return;
            e.stopPropagation();
            const at = pick(e.clientX, e.clientY);
            if (at) onPlace(selectedId, at);
          }}
        >
          <meshPhysicalMaterial
            key={showLandmarks ? 'x' : 'o'}
            color={showLandmarks ? '#e3a98c' : '#c98f73'}
            roughness={0.62}
            sheen={0.35}
            sheenRoughness={0.5}
            sheenColor="#ffd9c7"
            envMapIntensity={0.55}
            transparent={showLandmarks}
            opacity={showLandmarks ? 0.36 : 1}
            fog={false}
          />
        </mesh>
      </Bvh>
      {/* Cara interna de la espalda: da fondo cálido a la vista con huesos */}
      {showLandmarks && (
        <mesh geometry={nodes.skin.geometry} scale={nodes.skin.scale} raycast={noRaycast}>
          <meshStandardMaterial color="#8a5442" side={THREE.BackSide} roughness={1} envMapIntensity={0.35} fog={false} />
        </mesh>
      )}
      {showLandmarks &&
        BONES.map((id) => (
          <mesh key={id} geometry={nodes[id].geometry} scale={nodes[id].scale} raycast={noRaycast}>
            <meshStandardMaterial color={id === 'cartilage' ? '#b9d3dd' : '#f3e7cf'} roughness={0.65} envMapIntensity={0.7} />
          </mesh>
        ))}
      {showHeart && (
        <mesh geometry={nodes.heart.geometry} scale={nodes.heart.scale} raycast={noRaycast} renderOrder={showLandmarks ? 0 : 3}>
          <meshStandardMaterial color="#d6303f" roughness={0.45} fog={false} transparent={!showLandmarks} opacity={showLandmarks ? 1 : 0.4} depthTest={showLandmarks} />
        </mesh>
      )}
      {showLandmarks &&
        LINE_STYLE.filter((l) => !l.zone || l.zone.includes(zoneOf(mode))).map((l) => (
          <Line
            key={l.id}
            points={LINES[l.id]}
            color={l.color}
            lineWidth={l.width}
            dashed={!!l.dashed}
            dashSize={0.07}
            gapSize={0.05}
            transparent
            opacity={l.opacity ?? 0.95}
            fog={false}
            renderOrder={3}
            raycast={noRaycast}
          />
        ))}
      {skin && showDevice && <Device project={project} />}
      {skin && REFERENCES[mode]?.map((it) => <Marker key={`ref-${it.id}`} item={it} at={POINTS[it.id]} state="ref" project={project} />)}
      {skin &&
        items.map((it) => {
          const state = placed[it.id];
          if (drag?.id === it.id) return <Marker key={it.id} item={it} at={drag.at} state="wrong" project={project} />;
          return (
            <React.Fragment key={it.id}>
              {showHints && !state?.isCorrect && (
                <Marker item={it} at={POINTS[it.id]} state={selectedId === it.id ? 'active' : 'hint'} project={project} />
              )}
              {state && <Marker item={it} at={state} state={state.isCorrect ? 'ok' : 'wrong'} project={project} onGrab={grab(it.id)} />}
            </React.Fragment>
          );
        })}
      <LabelProjector items={labels} elements={labelElements} isVisible={isVisible} />
      <Rig view={view} tick={viewTick} controlsRef={controlsRef} />
    </>
  );
};

export const TorsoScene: React.FC<TorsoSceneProps> = (props) => {
  const pickRef = useRef<PickAt | null>(null);
  const [labelElements] = useState(createLabelElements);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const labels = useMemo<AnchorItem[]>(
    () =>
      LANDMARKS.filter((l) => (l.ap ? props.showDevice : props.showLandmarks && (!l.zone || l.zone.includes(zoneOf(props.mode))))).map((l) => ({ ...l, position: POINTS[l.id].p })),
    [props.mode, props.showDevice, props.showLandmarks]
  );

  return (
    <div
      className="relative h-[460px] w-full sm:h-[560px] lg:h-[clamp(480px,calc(100vh-300px),760px)]"
      style={{ background: 'radial-gradient(ellipse at 50% 42%, #2a3950 0%, #131c2e 58%, #0a101d 100%)' }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('text/plain') || props.selectedId;
        const at = pickRef.current?.(e.clientX, e.clientY);
        if (id && at) props.onPlace(id, at);
      }}
    >
      <SceneBoundary>
        <Canvas camera={{ position: [0, 0.2, 13], fov: FOV }} gl={{ antialias: true, alpha: true, toneMappingExposure: 0.78 }} dpr={[1, 2]}>
          <React.Suspense fallback={null}>
            <Torso {...props} pickRef={pickRef} labels={labels} labelElements={labelElements} onReady={onReady} />
          </React.Suspense>
        </Canvas>
        {ready ? (
          <LabelOverlay items={labels} elements={labelElements} activeId={null} />
        ) : (
          <div role="status" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 text-sm text-slate-300">
            <span className="h-7 w-7 animate-spin rounded-full border-2 border-slate-600 border-t-emerald-400" />
            Cargando el torso 3D…
          </div>
        )}
      </SceneBoundary>
    </div>
  );
};
