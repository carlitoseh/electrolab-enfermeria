import { ValveId, ViewPreset3D } from '../types3d';

export type StructureGroup = 'conduction' | 'chamber' | 'vessel' | 'coronary' | 'valve';

export interface Structure {
  id: string;
  /** Texto de la etiqueta; el corto se usa en pantallas estrechas. */
  label: string;
  short: string;
  group: StructureGroup;
  views: ViewPreset3D[];
  info: string;
  ecg?: string;
  valve?: ValveId;
}

export const GROUP_COLOR: Record<StructureGroup, string> = {
  conduction: '#fde047',
  chamber: '#fda4af',
  vessel: '#93c5fd',
  coronary: '#fb7185',
  valve: '#d8b4fe',
};

const CUT: ViewPreset3D[] = ['four_chambers'];
const ELEC: ViewPreset3D[] = ['four_chambers', 'xray'];
const OUT: ViewPreset3D[] = ['full', 'posterior'];

export const STRUCTURES: Structure[] = [
  // Sistema de conducción
  {
    id: 'sa', label: 'Nodo sinusal', short: 'N. SA', group: 'conduction', views: ['full', ...ELEC],
    info: 'Marcapasos natural (60–100 lpm), en la unión de la vena cava superior con la aurícula derecha.',
    ecg: 'Su impulso inicia la onda P. No se ve directamente en el ECG de superficie.',
  },
  {
    id: 'bachmann', label: 'Haz de Bachmann', short: 'Bachmann', group: 'conduction', views: ['xray'],
    info: 'Vía preferente de la aurícula derecha a la izquierda por el techo auricular anterior.',
    ecg: 'Su retraso ensancha la onda P (≥ 120 ms): bloqueo interauricular.',
  },
  {
    id: 'internodal', label: 'Vías internodales', short: 'Internod.', group: 'conduction', views: ['xray'],
    info: 'Rutas preferentes de conducción (anterior, media y posterior) desde el nodo sinusal al nodo AV.',
    ecg: 'La activación auricular dibuja la onda P.',
  },
  {
    id: 'av', label: 'Nodo AV', short: 'N. AV', group: 'conduction', views: ELEC,
    info: 'En el triángulo de Koch. Frena el impulso para que los ventrículos terminen de llenarse. Escape propio a 40–60 lpm.',
    ecg: 'Su retraso ocupa la mayor parte del segmento PR. PR normal: 120–200 ms.',
  },
  {
    id: 'his', label: 'Haz de His', short: 'His', group: 'conduction', views: ELEC,
    info: 'Única conexión eléctrica normal entre aurículas y ventrículos. Atraviesa el septo membranoso.',
    ecg: 'Se activa al final del segmento PR, justo antes del QRS.',
  },
  {
    id: 'rbb', label: 'Rama derecha', short: 'R. dcha.', group: 'conduction', views: ELEC,
    info: 'Baja por el lado derecho del septo hasta el músculo papilar anterior del ventrículo derecho.',
    ecg: 'Su bloqueo: QRS ≥ 120 ms, rSR′ en V1 y S ancha en DI y V6.',
  },
  {
    id: 'lbb', label: 'Rama izquierda', short: 'R. izda.', group: 'conduction', views: ['xray'],
    info: 'Se reparte por el lado izquierdo del septo en los fascículos anterior y posterior.',
    ecg: 'Su bloqueo: QRS ≥ 120 ms, QS o rS en V1 y R ancha y mellada en DI y V6.',
  },
  {
    id: 'laf', label: 'Fascículo anterior', short: 'Fasc. ant.', group: 'conduction', views: ELEC,
    info: 'Fino y con riego de la descendente anterior: es el fascículo que se bloquea con más frecuencia.',
    ecg: 'Su bloqueo desvía el eje a la izquierda (−45° a −90°).',
  },
  {
    id: 'lpf', label: 'Fascículo posterior', short: 'Fasc. post.', group: 'conduction', views: ['xray'],
    info: 'Grueso y con doble riego: rara vez se bloquea de forma aislada.',
    ecg: 'Su bloqueo desvía el eje a la derecha (≥ +90°).',
  },
  {
    id: 'purkinje', label: 'Red de Purkinje', short: 'Purkinje', group: 'conduction', views: ELEC,
    info: 'Red subendocárdica que activa los ventrículos de dentro afuera y casi a la vez. Escape a 20–40 lpm.',
    ecg: 'Gracias a ella el QRS es estrecho (< 120 ms).',
  },
  // Cámaras
  { id: 'ra', label: 'Aurícula derecha', short: 'AD', group: 'chamber', views: [...CUT, 'full'], info: 'Recibe la sangre venosa de las cavas y del seno coronario.', ecg: 'Genera la primera mitad de la onda P.' },
  { id: 'la', label: 'Aurícula izquierda', short: 'AI', group: 'chamber', views: [...CUT, 'posterior'], info: 'Recibe sangre oxigenada de las venas pulmonares. En su orejuela se forman la mayoría de los trombos de la FA.', ecg: 'Genera la segunda mitad de la onda P.' },
  { id: 'rv', label: 'Ventrículo derecho', short: 'VD', group: 'chamber', views: [...CUT, 'full'], info: 'De pared fina, es la cámara más anterior. Bombea a baja presión hacia los pulmones.', ecg: 'Se valora mejor en V1 y en las derechas (V3R–V4R).' },
  { id: 'lv', label: 'Ventrículo izquierdo', short: 'VI', group: 'chamber', views: [...CUT, 'full', 'posterior'], info: 'De pared gruesa. Mantiene la circulación sistémica.', ecg: 'Domina el QRS por su mayor masa muscular.' },
  { id: 'septum', label: 'Septo interventricular', short: 'Septo', group: 'chamber', views: CUT, info: 'Separa ambos ventrículos y aloja las ramas del haz de His.', ecg: 'Se despolariza primero, de izquierda a derecha: r en V1 y q septal en V6.' },
  // Grandes vasos
  { id: 'aorta', label: 'Aorta', short: 'Ao', group: 'vessel', views: OUT, info: 'Sale del ventrículo izquierdo. De su raíz nacen las arterias coronarias.' },
  { id: 'pulmonary_artery', label: 'Tronco pulmonar', short: 'TP', group: 'vessel', views: ['full'], info: 'Lleva sangre venosa del ventrículo derecho a los pulmones.' },
  { id: 'svc', label: 'Vena cava superior', short: 'VCS', group: 'vessel', views: ['full'], info: 'Drena cabeza y brazos. Vía de entrada de catéteres centrales y electrodos de marcapasos.' },
  { id: 'ivc', label: 'Vena cava inferior', short: 'VCI', group: 'vessel', views: OUT, info: 'Drena el abdomen y las piernas en la aurícula derecha.' },
  { id: 'pulmonary_veins', label: 'Venas pulmonares', short: 'VVPP', group: 'vessel', views: ['posterior'], info: 'Llevan sangre oxigenada a la aurícula izquierda.', ecg: 'Origen de la mayoría de los focos que inician la fibrilación auricular.' },
  { id: 'cs', label: 'Seno coronario', short: 'SC', group: 'vessel', views: ['posterior'], info: 'Recoge la sangre venosa del miocardio y desemboca en la aurícula derecha, junto al nodo AV.' },
  // Coronarias
  { id: 'lad', label: 'Descendente anterior', short: 'DA', group: 'coronary', views: ['full'], info: 'Riega la cara anterior, gran parte del septo y las ramas del haz de His.', ecg: 'Oclusión: ST elevado en V1–V4.' },
  { id: 'rca', label: 'Coronaria derecha', short: 'CD', group: 'coronary', views: ['full'], info: 'Riega el ventrículo derecho y, en la mayoría de las personas, la cara inferior y el nodo AV.', ecg: 'Oclusión: ST elevado en DII, DIII y aVF. Registra también las derivaciones derechas.' },
  { id: 'lcx', label: 'Circunfleja', short: 'Cx', group: 'coronary', views: ['posterior'], info: 'Rodea el surco auriculoventricular izquierdo. Riega las caras lateral y posterior.', ecg: 'Oclusión: ST elevado en DI, aVL, V5–V6 o descenso en V1–V3 si es posterior.' },
  // Válvulas
  { id: 'tricuspid', label: 'V. tricúspide', short: 'Tric.', group: 'valve', valve: 'tricuspid', views: [...CUT, 'valves'], info: 'Tres valvas entre la aurícula y el ventrículo derechos.' },
  { id: 'mitral', label: 'V. mitral', short: 'Mitral', group: 'valve', valve: 'mitral', views: [...CUT, 'valves'], info: 'Dos valvas entre la aurícula y el ventrículo izquierdos.' },
  { id: 'aortic', label: 'V. aórtica', short: 'Aórtica', group: 'valve', valve: 'aortic', views: ['valves'], info: 'Tres cúspides a la salida del ventrículo izquierdo.' },
  { id: 'pulmonary', label: 'V. pulmonar', short: 'Pulm.', group: 'valve', valve: 'pulmonary', views: ['valves'], info: 'Tres cúspides a la salida del ventrículo derecho.' },
];
