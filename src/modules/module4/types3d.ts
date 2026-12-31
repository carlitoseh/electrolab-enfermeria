import { ECGParams } from '../../types/ecg';

export type Pathology3DId =
  | 'normal'
  | 'afib'
  | 'avb3'
  | 'vt_vf'
  | 'ischemia'
  | 'aortic_stenosis';

export type ViewPreset3D = 'full' | 'four_chambers' | 'valves' | 'xray';

export type ValveId = 'tricuspid' | 'pulmonary' | 'mitral' | 'aortic';

export type HeartModelSource = 'glb' | 'procedural';

export interface Pathology3DConfig {
  id: Pathology3DId;
  name: string;
  shortName: string;
  bpm: number;
  ecgParams: ECGParams;
  summary: string;
  conductionBehavior: string;
  mechanicalEffect: string;
  ecgCorrelation: string;
  badgeColor: string;
}

export interface ValveInfo {
  id: ValveId;
  name: string;
  glbMeshName: string;
  type: 'Auriculoventricular (AV)' | 'Semilunar (Sigmoidea)';
  leaflets: string;
  location: string;
  auscultationFocus: string;
  systoleState: string;
  diastoleState: string;
  nursingPearl: string;
  /** Position aligned to the real NIH Visible Human GLB model (centered & scaled ×24) */
  glbPosition: [number, number, number];
  /** Position aligned to the procedural schematic heart fallback */
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
}

export const NIH_GLB_MODEL_URL = '/models/anatomical-heart.glb';
export const NIH_GLB_CENTER: [number, number, number] = [0.01872734, 0.47608878, 0.0375809];
export const NIH_GLB_SCALE = 24;

export const PATHOLOGY_3D_CONFIGS: Pathology3DConfig[] = [
  {
    id: 'normal',
    name: 'Ritmo Sinusal Normal',
    shortName: 'Sinusal Normal',
    bpm: 72,
    ecgParams: { mode: 'sinus', heartRate: 72, prMs: 160, qrsMs: 88, pAmp: 0.15, tAmp: 0.32 },
    summary:
      'Conducción fisiológica ordenada desde el Nodo SA → Haces internodales → retraso en Nodo AV → Haz de His → Ramas y Red de Purkinje.',
    conductionBehavior:
      'El impulso nace a 72 lpm en el Nodo SA (Onda P), hace una pausa fisiológica de ~160 ms en el Nodo AV (Segmento PR) y despolariza ambos ventrículos de forma simultánea (< 100 ms, QRS estrecho).',
    mechanicalEffect:
      'Contracción auricular previa ("patada auricular" = 20% del llenado ventricular) seguida de sístole ventricular enérgica y coordinada con apertura limpia de válvulas semilunares.',
    ecgCorrelation:
      'Onda P positiva 1:1, PR normal (160 ms), QRS estrecho, ST isoeléctrico y onda T concordante.',
    badgeColor: 'emerald',
  },
  {
    id: 'afib',
    name: 'Fibrilación Auricular (FA)',
    shortName: 'Fibrilación Auricular',
    bpm: 132,
    ecgParams: { mode: 'afib', heartRate: 132, seed: 88 },
    summary:
      'Múltiples microrreentradas caóticas en ambas aurículas (350–600/min) con paso errático por el Nodo AV.',
    conductionBehavior:
      'El Nodo SA pierde el control; múltiples focos ectópicos parpadean desordenadamente alrededor de las venas pulmonares y aurículas. El Nodo AV filtra los impulsos dejando pasar latidos de forma completamente irregular.',
    mechanicalEffect:
      'Las aurículas tiemblan sin contraerse (se pierde la patada auricular y aumenta la estasis sanguínea en la orejuela izquierda → riesgo de trombos e ictus).',
    ecgCorrelation:
      'Ausencia de ondas P, línea base ondulante con ondas "f" e intervalos R-R irregularmente irregulares.',
    badgeColor: 'amber',
  },
  {
    id: 'avb3',
    name: 'Bloqueo AV de 3.º Grado (Completo)',
    shortName: 'Bloqueo AV 3.º Grado',
    bpm: 36,
    ecgParams: { mode: 'avb3', heartRate: 36, atrialRate: 82, qrsMs: 148, rAmp: 1.15 },
    summary:
      'Interrupción total de la conducción en el Nodo AV / Haz de His: aurículas y ventrículos laten completamente disociados.',
    conductionBehavior:
      'El impulso sinusal recorre las aurículas a 82 lpm pero se detiene en seco en la zona bloqueada (halo rojo en el Nodo AV). Un foco de escape ventricular rescata a los ventrículos a solo 36 lpm.',
    mechanicalEffect:
      'Pérdida total de sincronía AV y bradicardia extrema con caída del gasto cardíaco (síncope, hipotensión y riesgo de asistolia).',
    ecgCorrelation:
      'Ondas P regulares a 82/min totalmente independientes de complejos QRS anchos lentos a 36 lpm (PR variable).',
    badgeColor: 'orange',
  },
  {
    id: 'vt_vf',
    name: 'Taquicardia / Fibrilación Ventricular',
    shortName: 'TV / FV (Parada)',
    bpm: 220,
    ecgParams: { mode: 'vf_coarse', heartRate: 260, amplitudeScale: 1.0 },
    summary:
      'Circuitos de reentrada caóticos de altísima frecuencia dentro del miocardio ventricular con colapso mecánico total.',
    conductionBehavior:
      'Frentes eléctricos desorganizados giran a gran velocidad por las paredes ventriculares ignorando el sistema normal SA–AV.',
    mechanicalEffect:
      'Temblor ventricular ineficaz ("bolsa de gusanos"): el ventrículo no se vacía, el gasto cardíaco es CERO (ausencia de pulso) y las válvulas aórtica/pulmonar apenas se abren.',
    ecgCorrelation:
      'Ondulaciones caóticas de FV sin ondas P ni QRS identificables → Ritmo DESFIBRILABLE (choque inmediato ERC).',
    badgeColor: 'rose',
  },
  {
    id: 'ischemia',
    name: 'IAM Anterior / Isquemia Miocárdica (SCACEST)',
    shortName: 'IAM / Isquemia (ST↑)',
    bpm: 94,
    ecgParams: {
      mode: 'sinus',
      heartRate: 94,
      qAmp: -0.22,
      rAmp: 0.78,
      stElevationMv: 0.4,
      stSlope: 'convex',
      tAmp: 0.46,
    },
    summary:
      'Oclusión coronaria aguda (descendente anterior) que provoca lesión transmural e hipocinesia en la cara anterolateral del VI.',
    conductionBehavior:
      'El impulso eléctrico nace normal en el Nodo SA, pero al llegar a la zona ventricular isquémica (marcada en tono violáceo/ámbar) sufre enlentecimiento y corrientes de lesión durante la fase de meseta.',
    mechanicalEffect:
      'La pared anterolateral del ventrículo izquierdo muestra hipocinesia/acinesia focal (menor contracción local), reduciendo la fracción de eyección y favoreciendo arritmias ventriculares.',
    ecgCorrelation:
      'Elevación convexa del segmento ST ("lomo de delfín") con ondas T hiperagudas → Código Infarto urgente.',
    badgeColor: 'red',
  },
  {
    id: 'aortic_stenosis',
    name: 'Estenosis Aórtica y Sobrecarga (HVI)',
    shortName: 'Estenosis Aórtica (HVI)',
    bpm: 74,
    ecgParams: {
      mode: 'sinus',
      heartRate: 74,
      rAmp: 1.55,
      sAmp: -0.45,
      qrsMs: 104,
      stElevationMv: -0.16,
      stSlope: 'downsloping',
      tAmp: -0.34,
    },
    summary:
      'Calcificación y rigidez de la válvula aórtica que obstruye la eyección, causando hipertrofia concéntrica del ventrículo izquierdo.',
    conductionBehavior:
      'La conducción sigue la vía normal, pero al atravesar una masa muscular izquierda muy engrosada genera voltajes QRS elevados y alteración secundaria de la repolarización (patrón de sobrecarga).',
    mechanicalEffect:
      'Observa la válvula aórtica rígida/calcificada con apertura reducida (< 40%) y la pared muscular del VI engrosada luchando contra una poscarga elevada.',
    ecgCorrelation:
      'QRS de gran voltaje (criterios de HVI: Sokolow-Lyon/Cornell) con descenso descendente del ST y T invertida asimétrica ("strain").',
    badgeColor: 'purple',
  },
];

export const VALVES_INFO: ValveInfo[] = [
  {
    id: 'tricuspid',
    name: 'Válvula Tricúspide',
    glbMeshName: 'VH_M_tricuspid_valve',
    type: 'Auriculoventricular (AV)',
    leaflets: '3 valvas (anterior, posterior y septal) ancladas por cuerdas tendinosas',
    location: 'Entre Aurícula Derecha (AD) y Ventrículo Derecho (VD)',
    auscultationFocus: 'Foco tricuspídeo: 4.º–5.º EIC borde esternal izquierdo bajo',
    systoleState: 'CERRADA (impide reflujo hacia AD durante el 1.er ruido R1)',
    diastoleState: 'ABIERTA (permite llenado pasivo y patada auricular hacia VD)',
    nursingPearl:
      'Su insuficiencia severa produce ingurgitación yugular pulsátil, hepatomegalia y edemas periféricos.',
    glbPosition: [-0.58, -0.39, 0.19],
    position: [-0.46, 0.16, 0.18],
    rotation: [0.35, 0.15, -0.22],
    color: '#38bdf8',
  },
  {
    id: 'pulmonary',
    name: 'Válvula Pulmonar',
    glbMeshName: 'VH_M_pulmonary_valve',
    type: 'Semilunar (Sigmoidea)',
    leaflets: '3 cúspides semilunares en nido de golondrina',
    location: 'Tracto de salida del Ventrículo Derecho hacia la Arteria Pulmonar',
    auscultationFocus: 'Foco pulmonar: 2.º EIC borde esternal izquierdo',
    systoleState: 'ABIERTA (eyección de sangre venosa hacia los pulmones)',
    diastoleState: 'CERRADA (genera componente P2 del 2.º ruido R2)',
    nursingPearl:
      'El desdoblamiento fisiológico de R2 en inspiración se debe al ligero retraso del cierre pulmonar.',
    glbPosition: [-0.04, 0.78, 0.11],
    position: [-0.14, 0.62, 0.42],
    rotation: [-0.45, 0.1, 0.25],
    color: '#818cf8',
  },
  {
    id: 'mitral',
    name: 'Válvula Mitral (Bicúspide)',
    glbMeshName: 'VH_M_mitral_valve',
    type: 'Auriculoventricular (AV)',
    leaflets: '2 valvas (anterior mayor y posterior) con músculos papilares',
    location: 'Entre Aurícula Izquierda (AI) y Ventrículo Izquierdo (VI)',
    auscultationFocus: 'Foco mitral (ápex): 5.º EIC línea medioclavicular izquierda',
    systoleState: 'CERRADA (soporta presiones sistólicas > 120 mmHg; componente M1 de R1)',
    diastoleState: 'ABIERTA (llenado del ventrículo izquierdo)',
    nursingPearl:
      'La estenosis mitral dilata la AI y es una causa clásica de Fibrilación Auricular y edema pulmonar.',
    glbPosition: [0.09, 0.02, -0.62],
    position: [0.46, 0.2, -0.06],
    rotation: [0.38, -0.2, 0.26],
    color: '#f472b6',
  },
  {
    id: 'aortic',
    name: 'Válvula Aórtica',
    glbMeshName: 'VH_M_aortic_valve',
    type: 'Semilunar (Sigmoidea)',
    leaflets: '3 cúspides semilunares (coronaria derecha, izquierda y no coronaria)',
    location: 'Tracto de salida del Ventrículo Izquierdo hacia la Aorta ascendente',
    auscultationFocus: 'Foco aórtico: 2.º EIC borde esternal derecho',
    systoleState: 'ABIERTA (eyección hacia circulación sistémica)',
    diastoleState: 'CERRADA (componente A2 de R2; en diástole se llenan las arterias coronarias)',
    nursingPearl:
      'En estenosis aórtica severa vigilar tríada clínica de alarma: angina, síncope de esfuerzo y disnea (evitar vasodilatadores bruscos).',
    glbPosition: [-0.29, 0.56, -0.21],
    position: [0.1, 0.56, 0.08],
    rotation: [-0.25, -0.1, -0.15],
    color: '#fbbf24',
  },
];
