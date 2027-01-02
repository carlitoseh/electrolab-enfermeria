import { Algorithm } from './types';

export const REVERSIBLE_CAUSES = [
  'Hipoxia',
  'Hipovolemia',
  'Hipo/hiperpotasemia y otras alteraciones metabólicas',
  'Hipo/hipertermia',
  'Neumotórax a tensión',
  'Taponamiento cardíaco',
  'Tóxicos',
  'Trombosis coronaria o pulmonar',
];

export const ADULT: Algorithm[] = [
  {
    id: 'adulto-svb',
    population: 'adulto',
    title: 'Soporte vital básico',
    summary: 'Reconocer la parada, avisar, comprimir y conectar el DEA.',
    variants: {
      erc: {
        refs: ['ercBls', 'ercExec', 'ebook'],
        steps: [
          { kind: 'start', title: 'Comprueba', items: ['¿La escena es segura?', '¿Responde la persona?'] },
          {
            kind: 'alert',
            title: 'Llama al 112 sin demora',
            items: ['Teléfono en altavoz y valora la respiración mientras hablas'],
            more: ['Ante la duda sobre si respira bien, el operador te ayuda a decidir. La respiración agónica (boqueo) cuenta como parada.'],
          },
          { kind: 'decision', title: '¿Respiración ausente o anormal?' },
          {
            kind: 'action',
            title: 'Inicia la RCP',
            items: ['Con formación: 30 compresiones y 2 ventilaciones', 'Sin formación: solo compresiones'],
            more: ['100–120 por minuto, 5–6 cm de profundidad, en el centro del pecho y con reexpansión completa.', 'Cambia de reanimador cada 2 minutos para que no baje la calidad.'],
          },
          { kind: 'shock', title: 'Conecta el DEA en cuanto llegue', items: ['Sigue sus instrucciones', 'Reanuda las compresiones justo después de la descarga'] },
          { kind: 'ok', title: 'Continúa hasta que llegue el equipo o aparezcan signos de vida' },
        ],
      },
      aha: {
        refs: ['ahaBls', 'ebook'],
        steps: [
          { kind: 'start', title: 'Escena segura y respuesta', items: ['Grita pidiendo ayuda, activa el sistema de emergencias y pide un DEA'] },
          { kind: 'decision', title: 'Respiración y pulso a la vez, en menos de 10 segundos' },
          {
            branches: [
              { label: 'Respira bien y tiene pulso', tone: 'emerald', steps: [{ kind: 'ok', title: 'Vigila hasta que llegue el equipo avanzado' }] },
              {
                label: 'Respira mal y tiene pulso',
                tone: 'amber',
                steps: [
                  { kind: 'action', title: '1 ventilación cada 6 segundos', items: ['Comprueba el pulso cada 2 minutos', 'Naloxona si sospechas opioides'] },
                ],
              },
              {
                label: 'No respira (o boquea) y no hay pulso',
                tone: 'rose',
                steps: [
                  { kind: 'action', title: 'RCP 30:2', items: ['DEA en cuanto esté disponible'] },
                  { kind: 'decision', title: '¿Ritmo desfibrilable?' },
                  { kind: 'shock', title: 'Sí: 1 descarga y RCP 2 minutos' },
                  { kind: 'action', title: 'No: RCP 2 minutos y nuevo análisis' },
                ],
              },
            ],
          },
        ],
      },
    },
    nursing: [
      'En el hospital: avisa al equipo de parada y lleva el desfibrilador en el mismo viaje.',
      'Quita el oxígeno de la zona (al menos 1 m) antes de descargar.',
      'Cuenta en voz alta y avisa del cambio de reanimador.',
    ],
    pitfalls: ['Confundir el boqueo con respiración.', 'Buscar el pulso más de 10 segundos.', 'Apoyarse en el pecho entre compresiones.'],
  },
  {
    id: 'adulto-sva',
    population: 'adulto',
    title: 'Soporte vital avanzado (parada)',
    summary: 'Dos ramas según el ritmo, ciclos de 2 minutos y búsqueda de la causa.',
    variants: {
      erc: {
        refs: ['ercAls', 'ebook'],
        steps: [
          { kind: 'start', title: 'Inconsciente y sin respiración normal', items: ['Avisa al equipo de parada', 'RCP 30:2 y monitor/desfibrilador'] },
          {
            kind: 'decision',
            title: 'Evalúa el ritmo',
            more: ['Si dudas entre FV fina y asistolia, el ERC 2025 indica dar la descarga. Si no lo decides en 5 segundos, usa el modo DEA.'],
          },
          {
            branches: [
              {
                label: 'Desfibrilable: FV / TV sin pulso',
                tone: 'rose',
                steps: [
                  {
                    kind: 'shock',
                    title: '1 descarga, al menos 150 J bifásicos',
                    items: ['Pausa menor de 5 segundos', 'Si no conoces el equipo, energía máxima'],
                    more: ['Con onda bifásica pulsada, 130–150 J. Si la primera falla, es razonable subir la energía.', 'Hasta 3 descargas seguidas solo en parada presenciada, monitorizada y con desfibrilador inmediato. Cuentan como la primera.'],
                  },
                  { kind: 'action', title: 'RCP 2 minutos sin palpar el pulso' },
                  {
                    kind: 'drug',
                    title: 'Tras la 3.ª descarga',
                    items: ['Adrenalina 1 mg IV/IO y después cada 3–5 min', 'Amiodarona 300 mg IV/IO', 'Valora parches en posición anteroposterior'],
                    more: ['Lidocaína 100 mg si no hay amiodarona (50 mg tras la 5.ª descarga).', 'La doble descarga secuencial no se recomienda de rutina.'],
                  },
                  { kind: 'drug', title: 'Tras la 5.ª descarga', items: ['Amiodarona 150 mg IV/IO'] },
                ],
              },
              {
                label: 'No desfibrilable: AESP / asistolia',
                tone: 'sky',
                steps: [
                  { kind: 'drug', title: 'Adrenalina 1 mg IV/IO lo antes posible', items: ['Repite cada 3–5 minutos'] },
                  { kind: 'action', title: 'RCP 2 minutos', items: ['Reevalúa el ritmo al terminar'] },
                  { kind: 'action', title: 'Busca y trata la causa', items: ['Las 4H y 4T explican muchas AESP'] },
                ],
              },
            ],
          },
          {
            kind: 'action',
            title: 'Durante toda la RCP',
            items: ['Oxígeno al máximo posible', 'Capnografía con forma de onda', 'Con vía aérea avanzada: compresiones continuas y 10 ventilaciones/min', 'IO si fallan dos intentos de vía venosa'],
            more: ['Si guías la RCP con fisiología, busca ETCO₂ ≥ 25 mmHg y presión diastólica ≥ 30 mmHg.', 'Ecografía en la pausa del ritmo, compresor mecánico si hay traslado y RCP extracorpórea en casos seleccionados.'],
          },
          { kind: 'ok', title: 'Recupera circulación', items: ['ABCDE, SpO₂ 94–98 %, PAS > 100 mmHg, ECG de 12 derivaciones'] },
        ],
      },
      aha: {
        refs: ['ahaAls', 'ebook'],
        steps: [
          { kind: 'start', title: 'Inicia la RCP', items: ['Bolsa-mascarilla con oxígeno y monitor/desfibrilador'] },
          { kind: 'decision', title: '¿Ritmo desfibrilable?' },
          {
            branches: [
              {
                label: 'Sí: FV / TV sin pulso',
                tone: 'rose',
                steps: [
                  { kind: 'shock', title: '1.ª descarga', items: ['Según fabricante (120–200 J); si no la conoces, máxima'] },
                  { kind: 'action', title: 'RCP 2 min y acceso IV/IO' },
                  { kind: 'shock', title: '2.ª descarga' },
                  { kind: 'drug', title: 'RCP 2 min y adrenalina 1 mg', items: ['Cada 3–5 minutos', 'Valora vía aérea avanzada y capnografía'] },
                  { kind: 'shock', title: '3.ª descarga' },
                  { kind: 'drug', title: 'RCP 2 min y amiodarona o lidocaína', items: ['Amiodarona 300 mg y luego 150 mg', 'Lidocaína 1–1,5 mg/kg y luego 0,5–0,75 mg/kg'] },
                ],
              },
              {
                label: 'No: asistolia / AESP',
                tone: 'sky',
                steps: [
                  { kind: 'drug', title: 'Adrenalina 1 mg lo antes posible', items: ['Cada 3–5 minutos'] },
                  { kind: 'action', title: 'RCP 2 min y acceso IV/IO' },
                  { kind: 'decision', title: '¿Ha cambiado a desfibrilable?', items: ['Sí: pasa a la otra rama', 'No: sigue y trata las causas'] },
                ],
              },
            ],
          },
          {
            kind: 'action',
            title: 'Durante toda la RCP',
            items: ['Al menos 5 cm y 100–120/min', '1 ventilación cada 6 s con vía aérea avanzada', 'Si el ETCO₂ es bajo o cae, revisa la calidad de la RCP'],
            more: ['Intenta primero la vía IV; la IO es razonable si la IV no es posible o se retrasa.', 'Calcio, bicarbonato y magnesio no se dan de rutina.', 'El cambio de vector y la doble descarga secuencial no tienen utilidad demostrada.'],
          },
          { kind: 'ok', title: 'Recupera circulación: cuidados posparada' },
        ],
      },
    },
    doses: [
      { name: 'Primera descarga (FV/TVSP)', erc: '≥ 150 J (pulsada 130–150 J)', aha: '120–200 J según fabricante' },
      { name: 'Adrenalina, no desfibrilable', erc: '1 mg cuanto antes, cada 3–5 min', aha: '1 mg cuanto antes, cada 3–5 min' },
      { name: 'Adrenalina, desfibrilable', erc: '1 mg tras la 3.ª descarga', aha: '1 mg tras fallar las primeras (2.ª en su algoritmo)' },
      { name: 'Amiodarona', erc: '300 mg tras la 3.ª y 150 mg tras la 5.ª', aha: '300 mg y luego 150 mg' },
      { name: 'Lidocaína (alternativa)', erc: '100 mg y luego 50 mg', aha: '1–1,5 mg/kg y luego 0,5–0,75 mg/kg' },
    ],
    nursing: [
      'Anota la hora de cada descarga y de cada fármaco: marca el momento de la siguiente adrenalina.',
      'Tras cada bolo, lava con 20 ml de suero.',
      'Comprueba que el parche lateral está bajo la axila, en la línea axilar media.',
      'Carga el desfibrilador sin parar las compresiones y ten lista la amiodarona desde la 2.ª descarga.',
    ],
    pitfalls: ['Comprobar el pulso justo después de la descarga.', 'Dar adrenalina en FV antes de las primeras descargas.', 'Hiperventilar con la bolsa.'],
  },
  {
    id: 'adulto-bradicardia',
    population: 'adulto',
    title: 'Bradicardia con pulso',
    summary: 'Decide la clínica, no el número: trata si hay signos de riesgo vital.',
    variants: {
      erc: {
        refs: ['ercAls', 'ebook'],
        steps: [
          { kind: 'start', title: 'ABCDE', items: ['Monitor, acceso IV y ECG de 12 derivaciones', 'Oxígeno si SpO₂ < 94 %', 'Trata causas reversibles'] },
          { kind: 'decision', title: '¿Signos de riesgo vital?', items: ['Shock', 'Síncope', 'Isquemia miocárdica', 'Insuficiencia cardíaca grave'] },
          {
            branches: [
              {
                label: 'Sí',
                tone: 'rose',
                steps: [
                  { kind: 'drug', title: 'Atropina 500 mcg IV', more: ['No la des si hay bloqueo avanzado con QRS ancho: no funciona y puede empeorarlo.', 'En el corazón trasplantado está contraindicada: usa aminofilina 100–200 mg IV lenta.'] },
                  {
                    kind: 'action',
                    title: 'Si no responde, medidas puente',
                    items: ['Repite atropina hasta 3 mg', 'Isoprenalina 5 mcg/min', 'Adrenalina 2–10 mcg/min', 'Marcapasos transcutáneo'],
                    more: ['Alternativas: aminofilina, dopamina, glucagón (betabloqueantes o calcioantagonistas) o glicopirrolato.'],
                  },
                  { kind: 'alert', title: 'Ayuda experta y marcapasos transvenoso' },
                ],
              },
              {
                label: 'No',
                tone: 'emerald',
                steps: [
                  {
                    kind: 'decision',
                    title: '¿Riesgo de asistolia?',
                    items: ['Asistolia reciente', 'Mobitz II', 'Bloqueo completo con QRS ancho', 'Pausa ventricular > 3 s'],
                  },
                  { kind: 'alert', title: 'Sí: medidas puente y ayuda experta' },
                  { kind: 'ok', title: 'No: observa' },
                ],
              },
            ],
          },
        ],
      },
      aha: {
        refs: ['ahaAls', 'ebook'],
        steps: [
          { kind: 'start', title: 'FC baja para la situación (suele ser < 50 lpm)', items: ['Vía aérea, oxígeno si hace falta, monitor, IV y ECG', 'Busca la causa'] },
          { kind: 'decision', title: '¿Compromiso cardiorrespiratorio?', items: ['Hipotensión o shock', 'Alteración aguda del estado mental', 'Dolor torácico isquémico', 'Insuficiencia cardíaca aguda'] },
          {
            branches: [
              {
                label: 'Sí',
                tone: 'rose',
                steps: [
                  { kind: 'drug', title: 'Atropina 1 mg IV', items: ['Cada 3–5 min, máximo 3 mg'] },
                  { kind: 'action', title: 'Si no es eficaz', items: ['Marcapasos transcutáneo', 'y/o dopamina 5–20 mcg/kg/min', 'o adrenalina 2–10 mcg/min'] },
                  { kind: 'alert', title: 'Experto y marcapasos transvenoso' },
                ],
              },
              { label: 'No', tone: 'emerald', steps: [{ kind: 'ok', title: 'Apoya, observa y registra un ECG' }] },
            ],
          },
        ],
      },
    },
    doses: [
      { name: 'Atropina', erc: '500 mcg, hasta 3 mg', aha: '1 mg cada 3–5 min, hasta 3 mg' },
      { name: 'Adrenalina en perfusión', erc: '2–10 mcg/min', aha: '2–10 mcg/min' },
      { name: 'Isoprenalina', erc: '5 mcg/min de inicio', aha: 'No figura en el algoritmo' },
      { name: 'Dopamina', erc: 'Alternativa', aha: '5–20 mcg/kg/min' },
    ],
    nursing: [
      'Con marcapasos transcutáneo, confirma captura eléctrica (QRS ancho tras cada espiga) y mecánica (pulso o pletismografía).',
      'Seda y da analgesia: la estimulación duele.',
      'Deja los parches puestos si hay riesgo de asistolia, aunque el paciente esté estable.',
    ],
    pitfalls: ['Retrasar el marcapasos por insistir con atropina en un bloqueo infranodal.', 'Dar por buena la captura mirando solo el monitor.'],
  },
  {
    id: 'adulto-taquicardia',
    population: 'adulto',
    title: 'Taquicardia con pulso',
    summary: 'Primero la estabilidad; después, anchura y regularidad del QRS.',
    variants: {
      erc: {
        refs: ['ercAls', 'ebook'],
        steps: [
          { kind: 'start', title: 'ABCDE', items: ['Monitor, acceso IV, ECG de 12 derivaciones', 'Oxígeno si SpO₂ < 94 %', 'Corrige causas: K⁺, Mg²⁺, volumen'] },
          { kind: 'decision', title: '¿Signos de riesgo vital?', items: ['Shock', 'Síncope', 'Isquemia miocárdica', 'Insuficiencia cardíaca grave'] },
          {
            branches: [
              {
                label: 'Inestable',
                tone: 'rose',
                steps: [
                  { kind: 'shock', title: 'Cardioversión sincronizada', items: ['Hasta 3 intentos, con sedación si está consciente', 'FA: energía máxima', 'Flutter y TSV: 70–120 J', 'TV con pulso: 120–150 J'] },
                  { kind: 'drug', title: 'Si falla', items: ['Amiodarona 300 mg en 10–20 min, o procainamida 10–15 mg/kg en 20 min', 'Repite la descarga sincronizada'] },
                ],
              },
              {
                label: 'Estable, QRS ancho (≥ 0,12 s)',
                tone: 'amber',
                steps: [
                  {
                    kind: 'drug',
                    title: 'Regular: TV o mecanismo dudoso',
                    items: ['Procainamida 10–15 mg/kg en 20 min', 'Alternativa: amiodarona 300 mg en 10–60 min', 'Cardioversión si el riesgo de sedar es asumible'],
                    more: ['Con cardiopatía estructural o duda sobre daño miocárdico, el ERC recomienda la cardioversión también en el paciente estable.', 'Si es una TSV con bloqueo de rama confirmada, trátala como QRS estrecho.'],
                  },
                  {
                    kind: 'drug',
                    title: 'Irregular',
                    items: ['FA con preexcitación: procainamida o cardioversión', 'TV polimórfica con QT largo: magnesio 2 g (8 mmol) en 10 min, sin amiodarona'],
                  },
                ],
              },
              {
                label: 'Estable, QRS estrecho',
                tone: 'sky',
                steps: [
                  {
                    kind: 'action',
                    title: 'Regular',
                    items: ['1.º Maniobras vagales (Valsalva modificado)', '2.º Adenosina 6, 12 y 18 mg en bolo rápido', '3.º Verapamilo, diltiazem o betabloqueante'],
                    more: ['No uses adenosina si el ECG basal muestra preexcitación.', 'Evita verapamilo y diltiazem con FEVI < 40 %.'],
                  },
                  {
                    kind: 'action',
                    title: 'Irregular: probable FA',
                    items: ['FEVI > 40 %: betabloqueante, verapamilo, diltiazem o digoxina', 'FEVI < 40 %: betabloqueante a dosis mínima o digoxina', 'Anticoagula si dura más de 24 h'],
                  },
                ],
              },
            ],
          },
        ],
      },
      aha: {
        refs: ['ahaAls', 'ebook'],
        steps: [
          { kind: 'start', title: 'FC alta para la situación (suele ser ≥ 150 lpm)', items: ['Vía aérea, oxígeno si hace falta, monitor, IV y ECG'] },
          { kind: 'decision', title: '¿La arritmia causa compromiso?', items: ['Hipotensión o shock', 'Alteración mental aguda', 'Dolor isquémico', 'Insuficiencia cardíaca aguda'] },
          {
            branches: [
              {
                label: 'Sí',
                tone: 'rose',
                steps: [
                  {
                    kind: 'shock',
                    title: 'Cardioversión sincronizada',
                    items: ['FA y flutter: 200 J', 'QRS estrecho regular: 100 J', 'TV monomórfica: 100 J', 'TV polimórfica: desfibrila, sin sincronizar'],
                    more: ['Si no conoces la energía de tu equipo, usa la máxima.', 'Con QRS estrecho regular puede probarse adenosina mientras se prepara.'],
                  },
                ],
              },
              {
                label: 'No, QRS ancho',
                tone: 'amber',
                steps: [
                  {
                    kind: 'drug',
                    title: 'Antiarrítmico y consulta experta',
                    items: ['Procainamida 20–50 mg/min (máx. 17 mg/kg)', 'Amiodarona 150 mg en 10 min y 1 mg/min durante 6 h', 'Adenosina solo si es regular y monomórfica'],
                    more: ['Evita procainamida con QT largo o insuficiencia cardíaca.'],
                  },
                ],
              },
              {
                label: 'No, QRS estrecho',
                tone: 'sky',
                steps: [{ kind: 'action', title: 'Vagales y adenosina si es regular', items: ['Adenosina 6 mg y luego 12 mg', 'Betabloqueante o calcioantagonista'] }],
              },
            ],
          },
        ],
      },
    },
    doses: [
      { name: 'Fibrilación auricular', erc: 'Energía máxima del equipo', aha: '≥ 200 J' },
      { name: 'Flutter auricular', erc: '70–120 J', aha: '200 J' },
      { name: 'TSV regular', erc: '70–120 J', aha: '100 J' },
      { name: 'TV monomórfica con pulso', erc: '120–150 J', aha: '100 J' },
      { name: 'Adenosina', erc: '6, 12 y 18 mg', aha: '6 y 12 mg' },
      { name: 'Amiodarona', erc: '300 mg en 10–60 min, luego 900 mg/24 h', aha: '150 mg en 10 min, luego 1 mg/min 6 h' },
    ],
    nursing: [
      'Activa el modo SYNC y comprueba la marca sobre cada R. Vuelve a activarlo antes de cada descarga.',
      'Mantén pulsado el botón de descarga hasta que salga el choque sincronizado.',
      'Adenosina: vena gruesa y proximal, lavado inmediato de 20 ml y tira de ritmo en marcha. Avisa al paciente del malestar breve.',
    ],
    pitfalls: ['Tratar una taquicardia sinusal como si fuera una arritmia.', 'Dar frenadores del nodo AV o amiodarona en la FA con preexcitación.'],
  },
  {
    id: 'adulto-posparada',
    population: 'adulto',
    title: 'Cuidados posresucitación',
    summary: 'Estabilizar, encontrar la causa y proteger el cerebro.',
    variants: {
      erc: {
        refs: ['ercExec', 'ercAls', 'ebook'],
        steps: [
          { kind: 'start', title: 'Recupera circulación' },
          { kind: 'action', title: 'Vía aérea y respiración', items: ['SpO₂ 94–98 %', 'Capnografía y normocapnia (35–45 mmHg)'] },
          { kind: 'action', title: 'Circulación', items: ['ECG de 12 derivaciones', 'PAS > 100 mmHg; PAM > 60–65 mmHg en UCI', 'Cristaloides, vasopresor o inotrópico'] },
          { kind: 'decision', title: '¿Causa cardíaca probable?', items: ['Elevación del ST o inestabilidad: coronariografía', 'Si no: TC de cabeza a pelvis'] },
          { kind: 'action', title: 'Cuidados en UCI', items: ['Evita la fiebre (≤ 37,5 °C) al menos 72 h', 'Normoglucemia', 'EEG y tratamiento de convulsiones'] },
          { kind: 'ok', title: 'Recuperación', items: ['No decidas el pronóstico antes de 72 h', 'Rehabilitación y prevención secundaria'] },
        ],
      },
      aha: {
        refs: ['ahaPost', 'ebook'],
        steps: [
          { kind: 'start', title: 'Recupera circulación' },
          { kind: 'action', title: 'A. Vía aérea', items: ['Confirma la posición con capnografía'] },
          { kind: 'action', title: 'B. Oxigenación y ventilación', items: ['FiO₂ 100 % hasta medir bien la SpO₂', 'SpO₂ 90–98 %, PaCO₂ 35–45 mmHg'] },
          { kind: 'action', title: 'C. Hemodinámica', items: ['PAM ≥ 65 mmHg', 'ECG de 12 derivaciones y TC según sospecha'] },
          { kind: 'decision', title: '¿Intervención cardíaca urgente?', items: ['ST elevado persistente, shock cardiogénico o arritmias recurrentes'] },
          { kind: 'action', title: 'Si no obedece órdenes', items: ['Temperatura controlada entre 32 y 37,5 °C al menos 36 h', 'EEG', 'Glucemia 70–180 mg/dL'] },
          { kind: 'ok', title: 'Pronóstico multimodal, desde las 72 h' },
        ],
      },
    },
    doses: [
      { name: 'SpO₂', erc: '94–98 %', aha: '90–98 %' },
      { name: 'PaCO₂', erc: '35–45 mmHg', aha: '35–45 mmHg' },
      { name: 'Presión arterial', erc: 'PAS > 100, PAM > 60–65 mmHg', aha: 'PAM ≥ 65 mmHg' },
      { name: 'Temperatura', erc: '≤ 37,5 °C al menos 72 h', aha: '32–37,5 °C al menos 36 h' },
    ],
    nursing: [
      'Temperatura central continua y aviso antes de llegar a 37,5 °C.',
      'No bajes el oxígeno hasta tener una SpO₂ fiable o una gasometría.',
      'Deja los parches puestos: la parada puede repetirse.',
      'Informa y acompaña a la familia.',
    ],
    pitfalls: ['Hiperoxia e hiperventilación tras recuperar pulso.', 'Retirar cuidados por un pronóstico precoz.'],
  },
  {
    id: 'adulto-ovace',
    population: 'adulto',
    title: 'Atragantamiento',
    summary: 'Tos eficaz: anima. Tos ineficaz: 5 golpes y 5 compresiones.',
    variants: {
      erc: {
        refs: ['ercBls', 'ercExec', 'ebook'],
        steps: [
          { kind: 'start', title: 'Sospecha obstrucción', items: ['No puede hablar, se lleva las manos al cuello'] },
          { kind: 'decision', title: '¿Tose con eficacia?' },
          {
            branches: [
              { label: 'Sí', tone: 'emerald', steps: [{ kind: 'ok', title: 'Anima a toser y vigila' }] },
              {
                label: 'No, consciente',
                tone: 'amber',
                steps: [
                  { kind: 'action', title: 'Hasta 5 golpes en la espalda', items: ['Inclinado hacia delante, entre las escápulas'] },
                  { kind: 'action', title: 'Hasta 5 compresiones abdominales', items: ['Alterna 5 y 5 hasta resolver'] },
                ],
              },
              { label: 'Inconsciente', tone: 'rose', steps: [{ kind: 'alert', title: 'Llama al 112 e inicia la RCP' }] },
            ],
          },
        ],
      },
      aha: {
        refs: ['ahaBls', 'ebook'],
        steps: [
          { kind: 'start', title: 'Obstrucción grave', items: ['Tos ineficaz o ausente, no habla'] },
          { kind: 'action', title: 'Ciclos de 5 golpes en la espalda y 5 compresiones abdominales', items: ['Hasta expulsar el objeto o perder la consciencia'], more: ['Novedad 2025: la AHA incorpora los golpes en la espalda.', 'En el embarazo avanzado o si no puedes rodear el abdomen, compresiones torácicas.'] },
          { kind: 'alert', title: 'Si pierde la consciencia: emergencias y RCP', items: ['Mira la boca antes de ventilar y retira solo lo que veas'] },
        ],
      },
    },
    nursing: ['Tras compresiones abdominales, valora una posible lesión interna.', 'Revisa la disfagia y la textura de la dieta tras el episodio.'],
    pitfalls: ['Meter el dedo a ciegas en la boca.', 'Golpear la espalda a quien tose con fuerza.', 'Retrasar las maniobras por buscar un dispositivo de succión: no hay evidencia suficiente.'],
  },
];
