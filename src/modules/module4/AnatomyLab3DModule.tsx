import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Play,
  Pause,
  Scissors,
  Eye,
  Layers,
  Sparkles,
  Activity,
  Heart,
  Info,
  Stethoscope,
  Tag,
  RotateCcw,
  Zap,
  X,
} from 'lucide-react';
import { HeartMesh } from './HeartMesh';
import { ConductionSystem3D } from './ConductionSystem3D';
import { createLabelElements, LabelElements, LabelOverlay, LabelProjector } from './HeartLabels';
import { GROUP_COLOR, Structure, STRUCTURES } from './atlas/structures';
import { ELECTRIC, LONG_AXIS } from './atlas/heartAtlas';
import { applyHeartState } from './atlas/tissue';
import { PATHOLOGY_3D_CONFIGS, VALVES_INFO, Pathology3DConfig, Pathology3DId, ViewPreset3D, ValveId } from './types3d';
import { ECGCanvas } from '../../components/ecg/ECGCanvas';
import { getHeartState, HeartState } from '../../engine/ecgEngine';

type Vec3 = [number, number, number];

/** Plano frontal ligeramente basculado: abre las cuatro cámaras a la vez, como en las láminas de anatomía. */
const FRONTAL_CUT = new THREE.Vector3(0.05, 0.3, 0.95).normalize();
const CUT_RANGE: Vec3 = [-0.75, 1.15, 0.2]; // mínimo, máximo, inicial

const PRESETS: Record<ViewPreset3D, { pos: Vec3; target: Vec3; up?: Vec3 }> = {
  full: { pos: [0.5, 0.35, 6.2], target: [0.0, 0.08, 0] },
  posterior: { pos: [-0.9, 0.5, -6.2], target: [0.0, 0.08, 0] },
  four_chambers: { pos: [0.3, 1.85, 5.7], target: [0.02, 0.1, 0] },
  valves: {
    pos: [LONG_AXIS.x * 3.7, LONG_AXIS.y * 3.7 + 1, LONG_AXIS.z * 3.7 + 0.25],
    target: [0, -0.1, 0],
  },
  xray: { pos: [0.35, 0.6, 5.7], target: [0.02, 0.05, 0] },
};

const VIEWS: { id: ViewPreset3D; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'four_chambers', label: 'Cuatro cámaras', icon: Scissors },
  { id: 'xray', label: 'Conducción', icon: Zap },
  { id: 'full', label: 'Cara anterior', icon: Heart },
  { id: 'posterior', label: 'Cara posterior', icon: Eye },
  { id: 'valves', label: 'Válvulas', icon: Layers },
];

const CameraRig: React.FC<{ viewPreset: ViewPreset3D; resetCounter: number }> = ({ viewPreset, resetCounter }) => {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const animating = useRef(true);
  const goal = useRef({ pos: new THREE.Vector3(), target: new THREE.Vector3() });
  const portrait = size.width / size.height < 1.15;

  useEffect(() => {
    const { pos, target } = PRESETS[viewPreset];
    goal.current.target.set(...target);
    // En pantallas estrechas se aleja la cámara para dejar sitio a las etiquetas
    goal.current.pos.set(...pos).sub(goal.current.target).multiplyScalar(portrait ? 1.4 : 1).add(goal.current.target);
    animating.current = true;
  }, [viewPreset, resetCounter, portrait]);

  useFrame((_, dt) => {
    const controls = controlsRef.current;
    if (!animating.current || !controls) return;
    const k = 1 - Math.exp(-dt * 6);
    // Interpola en esféricas para rodear el corazón en vez de atravesarlo
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const to = new THREE.Spherical().setFromVector3(goal.current.pos.clone().sub(goal.current.target));
    const dTheta = THREE.MathUtils.euclideanModulo(to.theta - from.theta + Math.PI, Math.PI * 2) - Math.PI;
    from.theta += dTheta * k;
    from.phi += (to.phi - from.phi) * k;
    from.radius += (to.radius - from.radius) * k;
    controls.target.lerp(goal.current.target, k);
    camera.position.setFromSpherical(from).add(controls.target);
    controls.update();
    if (camera.position.distanceTo(goal.current.pos) < 0.01) animating.current = false;
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      minDistance={2.4}
      maxDistance={9}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
};

/** Iluminación de estudio generada en local (sin descargar ningún HDR). */
const StudioLight: React.FC = () => {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return (
    <>
      <directionalLight position={[2.5, 4, 5]} intensity={1.35} color="#fff4e8" />
      <directionalLight position={[-4, 1.5, -4]} intensity={0.9} color="#a9c8ff" />
      <directionalLight position={[-3, -1, 3]} intensity={0.3} color="#ffd9d2" />
    </>
  );
};

interface SceneProps {
  simTimeRef: React.MutableRefObject<number>;
  pathology: Pathology3DConfig;
  viewPreset: ViewPreset3D;
  cutDepth: number;
  clippingActive: boolean;
  selectedValve: ValveId | null;
  onSelectValve: (id: ValveId) => void;
  showWave: boolean;
  resetCounter: number;
  labels: Structure[];
  labelElements: LabelElements;
}

const Scene: React.FC<SceneProps> = React.memo(
  ({ simTimeRef, pathology, viewPreset, cutDepth, clippingActive, selectedValve, onSelectValve, showWave, resetCounter, labels, labelElements }) => {
    const clipPlane = useMemo(() => new THREE.Plane(FRONTAL_CUT.clone().negate(), CUT_RANGE[2]), []);
    clipPlane.constant = cutDepth;

    useFrame(() => {
      const t = simTimeRef.current;
      applyHeartState(t, getHeartState(t, pathology.ecgParams), pathology.id === 'ischemia', showWave);
    }, -1);

    return (
      <>
        <StudioLight />
        <Suspense fallback={null}>
          <HeartMesh
            pathology={pathology.id}
            viewPreset={viewPreset}
            clipPlane={clipPlane}
            clippingActive={clippingActive}
            selectedValve={selectedValve}
            onSelectValve={onSelectValve}
          />
          <ConductionSystem3D blockedAV={pathology.id === 'avb3'} showAtrial={viewPreset !== 'valves'} clipPlane={clippingActive ? clipPlane : null} />
        </Suspense>
        <LabelProjector items={labels} elements={labelElements} clipPlane={clippingActive ? clipPlane : null} />
        <CameraRig viewPreset={viewPreset} resetCounter={resetCounter} />
      </>
    );
  }
);

class SceneBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-300">
        No se ha podido cargar el modelo 3D. Comprueba la conexión y que el navegador tenga WebGL activado, y recarga la página.
      </div>
    );
  }
}

function describeStage(s: HeartState, id: Pathology3DId): { label: string; color: string } {
  if (s.ventricularFibrillation) return { label: 'Actividad ventricular caótica, sin gasto cardíaco', color: '#fb7185' };
  if (id === 'avb3' && s.stage !== 'qrs' && s.stage !== 'p') return { label: 'Aurículas y ventrículos disociados', color: '#fb923c' };
  switch (s.stage) {
    case 'p':
      return { label: 'Onda P: despolarización auricular', color: ELECTRIC.sa };
    case 'pr':
      return { label: 'Segmento PR: retraso en el nodo AV', color: ELECTRIC.av };
    case 'qrs':
      return s.ventricularOrigin
        ? { label: 'QRS ancho: escape ventricular', color: ELECTRIC.his }
        : { label: 'QRS: His, ramas y Purkinje', color: ELECTRIC.his };
    case 'st_t':
      return id === 'ischemia'
        ? { label: 'ST elevado: corriente de lesión', color: '#c084fc' }
        : { label: 'ST y onda T: sístole y repolarización', color: ELECTRIC.repol };
    default:
      return s.atrialFibrillation
        ? { label: 'Ondas f: actividad auricular caótica', color: ELECTRIC.sa }
        : { label: 'Diástole: llenado ventricular', color: '#94a3b8' };
  }
}

/** Reloj de la simulación. Vive aquí para que solo la tira de ECG se actualice en cada fotograma. */
const SyncedECG: React.FC<{
  simTimeRef: React.MutableRefObject<number>;
  pathology: Pathology3DConfig;
  speed: number;
  paused: boolean;
}> = ({ simTimeRef, pathology, speed, paused }) => {
  const [time, setTime] = useState(simTimeRef.current);

  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      simTimeRef.current += Math.min(0.05, Math.max(0, (now - last) / 1000)) * speed;
      last = now;
      setTime(simTimeRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, speed, simTimeRef]);

  const stage = describeStage(getHeartState(time, pathology.ecgParams), pathology.id);

  return (
    <div className="border-t border-slate-800 bg-slate-950 px-3.5 pb-3 pt-2.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-2 font-semibold text-slate-200">
          <Activity className="h-4 w-4 text-emerald-400" />
          ECG sincronizado
          <span className="font-normal text-slate-400">{pathology.shortName}</span>
        </span>
        <span className="inline-flex items-center gap-2 font-medium" style={{ color: stage.color }}>
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stage.color }} />
          {stage.label}
        </span>
      </div>
      <ECGCanvas
        params={pathology.ecgParams}
        displayMode="monitor"
        speedMmPerSec={25}
        leadLabel={`DII · ${pathology.bpm} lpm`}
        height={124}
        externalTimeSec={time}
        compact
      />
    </div>
  );
};

type LabelMode = 'all' | 'conduction' | 'off';

const LEGEND = [
  [ELECTRIC.sa, 'Aurículas (P)'],
  [ELECTRIC.av, 'Nodo AV (PR)'],
  [ELECTRIC.his, 'Ventrículos (QRS)'],
  [ELECTRIC.repol, 'Repolarización (T)'],
] as const;

export const AnatomyLab3DModule: React.FC = () => {
  const [pathologyId, setPathologyId] = useState<Pathology3DId>('normal');
  const [viewPreset, setViewPreset] = useState<ViewPreset3D>('four_chambers');
  const [cutDepth, setCutDepth] = useState<number>(CUT_RANGE[2]);
  const [clippingActive, setClippingActive] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(0.25);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [labelMode, setLabelMode] = useState<LabelMode>('all');
  const [showWave, setShowWave] = useState<boolean>(true);
  const [selected, setSelected] = useState<Structure | null>(null);
  const [rightTab, setRightTab] = useState<'pathology' | 'valves'>('pathology');
  const [resetCounter, setResetCounter] = useState(0);

  const simTimeRef = useRef<number>(0.2);
  const [labelElements] = useState(createLabelElements);

  const activePathology = useMemo(
    () => PATHOLOGY_3D_CONFIGS.find((p) => p.id === pathologyId) ?? PATHOLOGY_3D_CONFIGS[0],
    [pathologyId]
  );
  const selectedValve = selected?.valve ?? null;
  const activeValveInfo = useMemo(
    () => VALVES_INFO.find((v) => v.id === selectedValve) ?? VALVES_INFO[3],
    [selectedValve]
  );
  const labels = useMemo(
    () =>
      labelMode === 'off'
        ? []
        : STRUCTURES.filter((s) => s.views.includes(viewPreset) && (labelMode === 'all' || s.group === 'conduction')),
    [labelMode, viewPreset]
  );

  const handlePreset = (preset: ViewPreset3D) => {
    setViewPreset(preset);
    setSelected(null);
    setClippingActive(preset === 'four_chambers');
    setCutDepth(CUT_RANGE[2]);
    setResetCounter((c) => c + 1);
    if (preset === 'valves') setRightTab('valves');
  };

  const selectStructure = useCallback((s: Structure) => {
    setSelected((cur) => (cur?.id === s.id ? null : s));
    if (s.valve) setRightTab('valves');
  }, []);

  const selectValve = useCallback((id: ValveId) => {
    setSelected(STRUCTURES.find((s) => s.valve === id) ?? null);
    setRightTab('valves');
  }, []);

  const toolButton = 'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors';
  const idle = 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800';

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 text-slate-900 dark:text-slate-100">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Corazón y conducción eléctrica</h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Gira el modelo, corta y toca una etiqueta para ver qué hace cada estructura y qué deja en el ECG.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setIsPaused((p) => !p)} className={`${toolButton} border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-500`}>
            {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {isPaused ? 'Reanudar' : 'Pausar'}
          </button>
          <div className="inline-flex h-9 overflow-hidden rounded-lg border border-slate-700 bg-slate-950 text-xs font-semibold" role="group" aria-label="Velocidad">
            {([[0.1, '0,1×'], [0.25, '0,25×'], [0.5, '0,5×'], [1, '1×']] as const).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => setSpeed(v)}
                aria-pressed={speed === v}
                className={`px-2.5 ${speed === v ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowWave((w) => !w)}
            aria-pressed={showWave}
            className={`${toolButton} ${showWave ? 'border-yellow-500/60 bg-slate-950 text-yellow-300' : idle}`}
          >
            <Zap className="h-3.5 w-3.5" />
            Onda eléctrica
          </button>
          <label className={`${toolButton} ${idle}`}>
            <Tag className="h-3.5 w-3.5" />
            <span className="sr-only">Etiquetas</span>
            <select
              value={labelMode}
              onChange={(e) => setLabelMode(e.target.value as LabelMode)}
              className="bg-slate-950 text-xs font-semibold text-slate-200 outline-none"
            >
              <option value="all">Todas las etiquetas</option>
              <option value="conduction">Solo conducción</option>
              <option value="off">Sin etiquetas</option>
            </select>
          </label>
          <button type="button" onClick={() => setResetCounter((c) => c + 1)} title="Centrar cámara" aria-label="Centrar cámara" className={`${toolButton} ${idle} px-2.5`}>
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <section className="xl:col-span-8 min-w-0">
          <div className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-800 bg-slate-900/90 px-3 py-2">
              <div className="flex flex-wrap gap-1">
                {VIEWS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handlePreset(id)}
                    aria-pressed={viewPreset === id}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      viewPreset === id ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
              {viewPreset !== 'valves' && viewPreset !== 'xray' && (
                <div className="flex items-center gap-2 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-slate-300">
                    <input type="checkbox" checked={clippingActive} onChange={(e) => setClippingActive(e.target.checked)} className="accent-emerald-500" />
                    Corte
                  </label>
                  <input
                    type="range"
                    aria-label="Profundidad del corte"
                    min={CUT_RANGE[0]}
                    max={CUT_RANGE[1]}
                    step={0.01}
                    disabled={!clippingActive}
                    value={cutDepth}
                    onChange={(e) => setCutDepth(Number(e.target.value))}
                    className="w-32 accent-emerald-500 disabled:opacity-40"
                  />
                </div>
              )}
            </div>

            <div
              className="relative w-full h-[420px] lg:h-[clamp(380px,calc(100vh-445px),680px)]"
              style={{ background: 'radial-gradient(ellipse at 50% 45%, #1b2638 0%, #0b1220 55%, #060a13 100%)' }}
            >
              <SceneBoundary>
                <Canvas
                  camera={{ position: PRESETS.four_chambers.pos, fov: 32 }}
                  gl={{ antialias: true, alpha: true, localClippingEnabled: true, toneMappingExposure: 1.05 }}
                  dpr={[1, 2]}
                >
                  <Scene
                    simTimeRef={simTimeRef}
                    pathology={activePathology}
                    viewPreset={viewPreset}
                    cutDepth={cutDepth}
                    clippingActive={clippingActive}
                    selectedValve={selectedValve}
                    onSelectValve={selectValve}
                    showWave={showWave}
                    resetCounter={resetCounter}
                    labels={labels}
                    labelElements={labelElements}
                  />
                </Canvas>
                <LabelOverlay items={labels} elements={labelElements} activeId={selected?.id ?? null} onSelect={selectStructure} />
              </SceneBoundary>
              <div className="pointer-events-none absolute inset-x-0 bottom-1.5 text-center text-[10px] text-slate-500">
                BodyParts3D, © DBCLS, CC BY 4.0. Conducción: reconstrucción didáctica
              </div>
            </div>

            <div className="border-t border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs min-h-[3.75rem] flex items-center">
              {selected ? (
                <div className="flex w-full items-start justify-between gap-3">
                  <p className="leading-relaxed text-slate-300">
                    <strong className="mr-1.5 font-semibold" style={{ color: GROUP_COLOR[selected.group] }}>
                      {selected.label}
                    </strong>
                    {selected.info}
                    {selected.ecg && (
                      <span className="text-slate-100">
                        {' '}
                        <strong className="font-semibold text-emerald-400">En el ECG:</strong> {selected.ecg}
                      </span>
                    )}
                  </p>
                  <button type="button" onClick={() => setSelected(null)} aria-label="Cerrar ficha" className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-slate-300">
                  {LEGEND.map(([color, text]) => (
                    <span key={text} className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                      {text}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <SyncedECG simTimeRef={simTimeRef} pathology={activePathology} speed={speed} paused={isPaused} />
          </div>
        </section>

        {/* Right Side Panel */}
        <aside className="xl:col-span-4 flex flex-col rounded-2xl border border-slate-800 bg-slate-900 text-slate-100 overflow-hidden xl:max-h-[calc(100vh-6.5rem)]">
          <div className="grid grid-cols-2 border-b border-slate-800 bg-slate-950/70 p-1.5 gap-1.5">
            <button
              type="button"
              onClick={() => setRightTab('pathology')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
                rightTab === 'pathology'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Patologías 3D ↔ ECG
            </button>
            <button
              type="button"
              onClick={() => setRightTab('valves')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
                rightTab === 'valves'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Válvulas (4)
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {rightTab === 'pathology' ? (
              <>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Selecciona Escenario Fisiopatológico (6)
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {PATHOLOGY_3D_CONFIGS.map((p) => {
                      const active = p.id === pathologyId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPathologyId(p.id)}
                          className={`rounded-xl border px-3 py-2.5 text-left transition-all flex items-center justify-between gap-2 ${
                            active
                              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200 shadow-sm'
                              : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:bg-slate-800/50'
                          }`}
                        >
                          <span className="text-xs font-bold">{p.name}</span>
                          <span className="clinical-mono shrink-0 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                            {p.bpm} lpm
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-800 pt-3.5">
                  <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      Conducción Eléctrica 3D
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activePathology.conductionBehavior}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      Efecto Mecánico y Hemodinámico
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activePathology.mechanicalEffect}
                    </p>
                  </div>

                  <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                      Correlación en el ECG
                    </div>
                    <p className="text-xs text-sky-100 leading-relaxed">
                      {activePathology.ecgCorrelation}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Haz clic en una válvula en 3D o selecciónala aquí:
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {VALVES_INFO.map((v) => {
                    const active = activeValveInfo.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => selectValve(v.id)}
                        className={`rounded-xl border p-2.5 text-left transition-all ${
                          active
                            ? 'border-sky-500 bg-sky-500/15 text-white ring-1 ring-sky-500/40'
                            : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full shrink-0"
                            style={{ backgroundColor: v.color }}
                          />
                          <span className="text-xs font-bold truncate">
                            {v.name.replace('Válvula ', '')}
                          </span>
                        </div>
                        <div className="mt-1 text-[10px] text-slate-400 truncate">{v.type}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-950/85 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-white">{activeValveInfo.name}</h4>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-slate-950"
                      style={{ backgroundColor: activeValveInfo.color }}
                    >
                      {activeValveInfo.type}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="font-bold text-slate-400">Anatomía / Valvas: </span>
                      <span className="text-slate-200">{activeValveInfo.leaflets}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-400">Localización: </span>
                      <span className="text-slate-200">{activeValveInfo.location}</span>
                    </div>
                    <div className="rounded-lg bg-slate-900 p-2.5 border border-slate-800 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                        <Stethoscope className="h-3.5 w-3.5" />
                        Auscultación
                      </div>
                      <p className="text-slate-300">{activeValveInfo.auscultationFocus}</p>
                    </div>
                    <div className="grid grid-cols-1 gap-2 pt-1">
                      <div className="rounded-lg bg-rose-500/10 border border-rose-500/25 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-rose-300">
                          En Sístole Ventricular
                        </div>
                        <div className="mt-0.5 text-slate-200">{activeValveInfo.systoleState}</div>
                      </div>
                      <div className="rounded-lg bg-sky-500/10 border border-sky-500/25 p-2.5">
                        <div className="text-[10px] font-bold uppercase text-sky-300">
                          En Diástole Ventricular
                        </div>
                        <div className="mt-0.5 text-slate-200">{activeValveInfo.diastoleState}</div>
                      </div>
                    </div>
                    <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 p-2.5">
                      <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-amber-300">
                        <Info className="h-3 w-3" />
                        Perla Clínica de Enfermería
                      </div>
                      <p className="mt-0.5 text-amber-100/90 leading-relaxed">
                        {activeValveInfo.nursingPearl}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
