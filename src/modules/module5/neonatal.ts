import { Algorithm } from './types';

export const NEONATAL: Algorithm[] = [
  {
    id: 'neonatal-valoracion',
    population: 'neonatal',
    title: 'Valoración inicial al nacer',
    summary: 'Respiración, frecuencia cardíaca y tono deciden si hay que intervenir.',
    variants: {
      erc: {
        refs: ['ercNls', 'ercExec', 'ebook'],
        steps: [
          { kind: 'start', title: 'Nacimiento: pon el cronómetro', items: ['Pinzamiento tardío del cordón', 'Seca, envuelve, gorro y estimulación suave'] },
          { kind: 'decision', title: 'Respiración, frecuencia cardíaca y tono' },
          {
            branches: [
              {
                label: 'FC > 100, respira y buen tono',
                tone: 'emerald',
                steps: [{ kind: 'ok', title: 'Transición satisfactoria', items: ['Piel con piel y observación'] }],
              },
              {
                label: 'FC 60–100, respira mal o poco tono',
                tone: 'amber',
                steps: [{ kind: 'action', title: 'Transición incompleta', items: ['Estimula, insufla y ventila', 'Monitoriza'] }],
              },
              {
                label: 'FC < 60, no respira o flácido',
                tone: 'rose',
                steps: [{ kind: 'alert', title: 'Transición fallida', items: ['Insufla, ventila y pide ayuda', 'Monitoriza'] }],
              },
            ],
          },
        ],
      },
      aha: {
        refs: ['ahaNeo'],
        steps: [
          { kind: 'start', title: 'Nacimiento', items: ['Retrasa el pinzamiento al menos 60 s si no necesita reanimación inmediata'] },
          { kind: 'decision', title: '¿A término, respira o llora y buen tono?' },
          {
            branches: [
              { label: 'Sí', tone: 'emerald', steps: [{ kind: 'ok', title: 'Piel con piel al menos 1 hora', items: ['Temperatura 36,5–37,5 °C'] }] },
              {
                label: 'No',
                tone: 'rose',
                steps: [
                  { kind: 'action', title: 'Pasos iniciales', items: ['Calor, secado, posición y estímulo', 'Aspira solo si parece obstruida'] },
                  { kind: 'alert', title: 'Apnea, boqueo o FC < 100: ventila antes de 60 s' },
                ],
              },
            ],
          },
        ],
      },
    },
    nursing: [
      'Comprueba el material y calienta la cuna antes del parto.',
      'El pulsioxímetro va en la mano derecha (preductal).',
      'No aspires de rutina, tampoco con líquido meconial.',
    ],
    pitfalls: ['Valorar el color de la piel para decidir el oxígeno: usa la pulsioximetría.', 'Dejar que el recién nacido se enfríe.'],
  },
  {
    id: 'neonatal-reanimacion',
    population: 'neonatal',
    title: 'Reanimación neonatal',
    summary: 'Ventilar bien es lo que salva: la FC que sube es la prueba.',
    variants: {
      erc: {
        refs: ['ercNls', 'ercExec', 'ebook'],
        steps: [
          { kind: 'start', title: 'Respiración inadecuada', items: ['Abre la vía aérea, cabeza en posición neutra'] },
          { kind: 'action', title: '5 insuflaciones', items: ['30 cmH₂O, PEEP 6 cmH₂O y O₂ al 21 %', 'Coloca SpO₂ y valora ECG'] },
          {
            kind: 'decision',
            title: '¿Se mueve el pecho?',
            items: ['No: corrige y repite las 5 insuflaciones'],
            more: ['Revisa mascarilla, posición de la cabeza y tracción mandibular; prueba a dos personas o dispositivo supraglótico, y sube la presión si hace falta.'],
          },
          { kind: 'action', title: 'Sí: ventila 30 segundos y reevalúa la FC' },
          { kind: 'decision', title: '¿FC < 60 tras 30 s de ventilación eficaz?' },
          { kind: 'alert', title: 'Sí: compresiones 3:1', items: ['O₂ al 100 %', 'Valora supraglótico o tubo', 'Reevalúa cada 30 s'] },
          {
            kind: 'drug',
            title: 'Sigue < 60: acceso umbilical o IO',
            items: ['Adrenalina 10–30 mcg/kg cada 4 min', 'Volumen 10 ml/kg si hay pérdidas', 'Glucosa al 10 % 2 ml/kg si hay hipoglucemia'],
          },
          { kind: 'ok', title: 'Busca otras causas', items: ['Neumotórax, hipovolemia, malformación o fallo del equipo', 'Informa a la familia'] },
        ],
      },
      aha: {
        refs: ['ahaNeo'],
        steps: [
          { kind: 'start', title: 'Apnea, boqueo o FC < 100', items: ['Ventila antes de los 60 segundos de vida'] },
          { kind: 'action', title: 'Ventilación con presión positiva', items: ['20–30 cmH₂O, 30–60 por minuto', 'O₂ al 21 % desde la semana 35', 'SpO₂ y, si puedes, ECG'] },
          {
            kind: 'decision',
            title: '¿Sube la FC?',
            items: ['No: corrige la ventilación o usa una vía aérea alternativa'],
            more: ['Recoloca la mascarilla y la cabeza, aspira si hay obstrucción, abre la boca y ajusta la presión. La mascarilla laríngea sirve desde la semana 34.'],
          },
          { kind: 'decision', title: '¿FC < 60 tras 30 s con el pecho moviéndose?' },
          { kind: 'alert', title: 'Sí: compresiones 3:1 con dos pulgares', items: ['Mejor con tubo traqueal', 'O₂ al 100 %', 'FC por ECG'] },
          {
            kind: 'drug',
            title: 'Sigue < 60: adrenalina',
            items: ['IV 0,01–0,03 mg/kg cada 3–5 min', 'Traqueal 0,05–0,1 mg/kg solo mientras consigues la vía', 'Vena umbilical de elección'],
          },
          { kind: 'action', title: 'Si sospechas hipovolemia', items: ['Suero salino o sangre 10–20 ml/kg'] },
        ],
      },
    },
    doses: [
      { name: 'Primera ventilación', erc: '5 insuflaciones a 30 cmH₂O, PEEP 6', aha: '20–30 cmH₂O, 30–60/min' },
      { name: 'Oxígeno inicial, a término', erc: '21 %', aha: '21 % (≥ 35 semanas)' },
      { name: 'Compresiones', erc: '3:1, O₂ 100 %', aha: '3:1, O₂ 100 %' },
      { name: 'Adrenalina IV', erc: '10–30 mcg/kg cada 4 min', aha: '10–30 mcg/kg cada 3–5 min' },
      { name: 'Volumen', erc: '10 ml/kg', aha: '10–20 ml/kg' },
      { name: 'SpO₂ preductal', erc: '3 min 70–75 %, 5 min 80–85 %, 10 min 85–95 %', aha: 'Ajusta a la SpO₂ objetivo por minuto de vida' },
    ],
    nursing: [
      'Di en voz alta la FC y el minuto de vida en cada reevaluación.',
      'Ten preparado el catéter umbilical en cuanto empiecen las compresiones.',
      'Baja el oxígeno cuando la FC se recupere y la SpO₂ alcance su objetivo.',
    ],
    pitfalls: ['Comprimir antes de lograr una ventilación eficaz.', 'Usar la relación 15:2 en el paritorio.'],
  },
  {
    id: 'neonatal-prematuro',
    population: 'neonatal',
    title: 'Prematuro (menos de 32 semanas)',
    summary: 'Evitar el frío y dar presión suave antes que intubar.',
    variants: {
      erc: {
        refs: ['ercNls', 'ercExec', 'ebook'],
        steps: [
          { kind: 'start', title: 'Calor desde el primer segundo', items: ['Cuerpo sin secar dentro de bolsa de plástico, gorro', 'Fuente de calor externa'] },
          { kind: 'decision', title: '¿Respira?' },
          {
            branches: [
              { label: 'Sí', tone: 'emerald', steps: [{ kind: 'action', title: 'CPAP 6 cmH₂O', items: ['O₂ ≥ 30 %'] }] },
              { label: 'No', tone: 'rose', steps: [{ kind: 'action', title: 'Insufla desde 25 cmH₂O', items: ['O₂ ≥ 30 %', 'Después, mismo algoritmo'] }] },
            ],
          },
          { kind: 'ok', title: 'Ajusta el oxígeno a la SpO₂ preductal' },
        ],
      },
      aha: {
        refs: ['ahaNeo'],
        steps: [
          { kind: 'start', title: 'Prevén la hipotermia', items: ['Bolsa o film, gorro, calor radiante y sala caliente'] },
          {
            kind: 'action',
            title: 'Oxígeno inicial según la edad gestacional',
            items: ['32 a 34+6 semanas: 21–30 %', 'Menos de 32 semanas: 30–100 %'],
          },
          { kind: 'decision', title: '¿Respira pero necesita apoyo?', items: ['CPAP mejor que intubar de entrada'] },
          { kind: 'alert', title: 'Menos de 28 semanas: sin insuflaciones sostenidas', items: ['Más de 5 segundos puede ser dañino'] },
        ],
      },
    },
    nursing: ['Sube la temperatura del paritorio antes del nacimiento.', 'Comprueba la temperatura al ingreso: con varias medidas a la vez también hay riesgo de hipertermia.'],
    pitfalls: ['Secar al gran prematuro antes de meterlo en la bolsa.'],
  },
  {
    id: 'neonatal-posterior',
    population: 'neonatal',
    title: 'Tras la reanimación',
    summary: 'Temperatura, glucemia y vigilancia neurológica.',
    variants: {
      aha: {
        refs: ['ahaNeo'],
        steps: [
          { kind: 'start', title: 'FC recuperada' },
          { kind: 'action', title: 'Vigila de cerca', items: ['Glucemia precoz y repetida hasta que sea normal', 'Temperatura: recalienta si baja de 36 °C'] },
          { kind: 'decision', title: '¿Encefalopatía moderada o grave y más de 36 semanas?', items: ['Sí: hipotermia terapéutica con protocolo definido'] },
          { kind: 'alert', title: 'Sin frecuencia cardíaca a pesar de todas las medidas', items: ['Hacia los 20 minutos, valora con el equipo y la familia los objetivos'] },
          { kind: 'ok', title: 'Informa a la familia y haz debriefing' },
        ],
      },
    },
    nursing: ['Registra los tiempos de ventilación, compresiones y fármacos.', 'Facilita el contacto con la familia en cuanto sea seguro.'],
    pitfalls: ['Enfriar sin protocolo ni criterios.'],
  },
];
