import { RefId } from './types';

export const COMPARISON: { topic: string; erc: string; aha: string }[] = [
  { topic: 'Adrenalina en FV/TVSP', erc: 'Tras la 3.ª descarga', aha: 'Tras fallar las primeras (2.ª en su algoritmo)' },
  { topic: 'Vía intraósea', erc: 'Tras dos intentos IV fallidos', aha: 'Si la IV no es posible o se retrasa' },
  { topic: 'FV refractaria', erc: 'Valorar parches anteroposteriores tras 3 descargas', aha: 'Utilidad no establecida' },
  { topic: 'Cardioversión de la FA', erc: 'Energía máxima', aha: '≥ 200 J' },
  { topic: 'Atropina', erc: '500 mcg por dosis', aha: '1 mg por dosis' },
  { topic: 'SpO₂ tras la parada', erc: '94–98 %', aha: '90–98 %' },
  { topic: 'Temperatura tras la parada', erc: 'Evitar fiebre al menos 72 h', aha: '32–37,5 °C al menos 36 h' },
  { topic: 'RCP pediátrica', erc: '5 ventilaciones y 15:2', aha: '30:2 con 1 reanimador, 15:2 con 2' },
  { topic: 'Primera descarga pediátrica', erc: '4 J/kg', aha: '2 J/kg' },
  { topic: 'Lactante, compresiones', erc: 'Dos pulgares abrazando el tórax', aha: 'Una mano o dos pulgares' },
  { topic: 'Inicio de la ventilación neonatal', erc: '5 insuflaciones a 30 cmH₂O', aha: 'Ventilar a 20–30 cmH₂O, 30–60/min' },
];

export const ILCOR_2026: { title: string; text: string }[] = [
  { title: 'Ventilación en el adulto', text: 'Sugiere 30:2 o 10 ventilaciones por minuto con compresiones continuas, con o sin vía aérea avanzada.' },
  { title: 'Desfibrilador', text: 'Sugiere cargarlo durante las compresiones, antes o después del análisis. Requiere formación del equipo.' },
  { title: 'Trombolíticos', text: 'No se recomiendan de rutina en la parada.' },
  { title: 'Niños en coma tras la parada', text: 'Control activo de la temperatura y evitar más de 37,5 °C.' },
  { title: 'Recién nacidos', text: 'Catéter venoso umbilical como primera opción y vía intraósea como alternativa.' },
];

export const SPECIAL: { title: string; items: string[]; refs: RefId[] }[] = [
  {
    title: 'Hiperpotasemia',
    refs: ['ercSpecial', 'ahaSpecial', 'ebook'],
    items: [
      'Moderada: K⁺ 6,0–6,4 mmol/L. Grave: ≥ 6,5 mmol/L o cambios en el ECG.',
      'ECG: T picudas, P plana o ausente, QRS ancho, bradicardia, onda sinusoidal o TV.',
      'Si hay cambios: 30 ml de gluconato cálcico al 10 % en 10 min.',
      'Insulina rápida 10 U con 25 g de glucosa en 15–30 min. Si la glucemia previa es < 126 mg/dL, glucosa al 10 % a 50 ml/h durante 5 h.',
      'Salbutamol nebulizado 10–20 mg, quelante de potasio y valorar diálisis.',
      'En la parada (ERC): cloruro cálcico al 10 % 10 ml y bicarbonato 50 mmol. La AHA considera incierta su utilidad.',
    ],
  },
  {
    title: 'Hipotermia accidental',
    refs: ['ercSpecial', 'ercExec', 'ebook'],
    items: [
      'Busca signos de vida durante 1 minuto.',
      'Por debajo de 30 °C: máximo 3 descargas y sin adrenalina hasta recalentar.',
      'Movimientos cuidadosos: el paciente frío fibrila con facilidad.',
      'Traslado a un centro con soporte extracorpóreo; la escala HOPE ayuda a decidir.',
    ],
  },
  {
    title: 'Golpe de calor',
    refs: ['ercExec', 'ercFirstAid', 'ebook'],
    items: [
      'Temperatura central > 40,5 °C: inmersión en agua fría de inmediato.',
      'Enfría primero y traslada después. Detén el enfriamiento por debajo de 39 °C.',
      'Mide el sodio antes de forzar líquidos.',
    ],
  },
  {
    title: 'Parada traumática',
    refs: ['ercSpecial', 'ercExec', 'ebook'],
    items: [
      'Trata las causas reversibles a la vez y con prioridad sobre las compresiones.',
      'Hemorragia externa, vía aérea, descompresión torácica bilateral, taponamiento y cinturón pélvico.',
      'Toracotomía resucitadora solo con experiencia, equipo, entorno y menos de 15 minutos.',
    ],
  },
  {
    title: 'Tras cirugía cardíaca',
    refs: ['ercSpecial', 'ercExec', 'ebook'],
    items: [
      'FV/TVSP: hasta 3 descargas consecutivas.',
      'Asistolia o bradicardia extrema: marcapasos si hay cables.',
      'Con marcapasos y AESP: apágalo un momento para descartar una FV oculta.',
      'Sin respuesta: reesternotomía antes de 5 minutos.',
    ],
  },
  {
    title: 'Opioides y otros tóxicos',
    refs: ['ahaSpecial', 'ercSpecial', 'ebook'],
    items: [
      'Protégete antes de tocar al paciente.',
      'Con pulso y respiración anormal: ventila y administra naloxona.',
      'En la parada, la naloxona no debe retrasar la RCP.',
      'Servicio de Información Toxicológica (España, 24 h): 91 562 04 20.',
    ],
  },
  {
    title: 'Ahogamiento',
    refs: ['ercFirstAid', 'ercExec', 'ebook'],
    items: [
      'No entres al agua sin formación: lanza un objeto que flote.',
      'Saca a la persona y valora la respiración de inmediato.',
      'La causa es la hipoxia: las ventilaciones son prioritarias.',
      'Si respira: posición de recuperación y abrigo.',
    ],
  },
];

/** AHA 2025, parte 10. Vía IV/IO salvo que se indique otra. */
export const ANTIDOTES: { name: string; use: string; adult: string; child: string }[] = [
  { name: 'Atropina', use: 'Organofosforados, carbamatos', adult: '1–2 mg, doblar cada 5 min', child: '0,02 mg/kg, doblar cada 5 min' },
  { name: 'Azul de metileno', use: 'Metahemoglobinemia', adult: '1–2 mg/kg, repetible cada hora', child: '1–2 mg/kg, repetible cada hora' },
  { name: 'Bicarbonato sódico', use: 'Bloqueantes de canales de sodio, cocaína', adult: '50–150 mEq', child: '1–3 mEq/kg' },
  { name: 'Cloruro cálcico', use: 'Betabloqueantes, calcioantagonistas', adult: '2.000 mg (20 ml al 10 %)', child: '20 mg/kg' },
  { name: 'Emulsión lipídica 20 %', use: 'Anestésicos locales', adult: '< 70 kg: 1,5 ml/kg. > 70 kg: 100 ml', child: '1,5 ml/kg' },
  { name: 'Fab antidigoxina', use: 'Digoxina', adult: 'Grave y dosis desconocida: 10–20 viales', child: 'Según dosis ingerida o niveles' },
  { name: 'Glucagón', use: 'Betabloqueantes, calcioantagonistas', adult: '2–10 mg', child: '0,05–0,15 mg/kg' },
  { name: 'Hidroxocobalamina', use: 'Cianuro (humo de incendio)', adult: '5 g', child: '70 mg/kg' },
  { name: 'Insulina rápida', use: 'Betabloqueantes, calcioantagonistas', adult: '1 UI/kg y 1–10 UI/kg/h', child: '1 UI/kg y 1–10 UI/kg/h' },
  { name: 'Naloxona', use: 'Opioides', adult: '0,2–2 mg IV/IO/IM o 2–4 mg intranasal', child: '0,1 mg/kg' },
];
