import { Algorithm } from './types';

export const PAEDIATRIC: Algorithm[] = [
  {
    id: 'pediatrico-svb',
    population: 'pediatrico',
    title: 'Soporte vital básico',
    summary: 'La causa suele ser respiratoria: las ventilaciones pesan más que en el adulto.',
    variants: {
      erc: {
        refs: ['ercPls', 'ercExec', 'ebook'],
        steps: [
          { kind: 'start', title: 'Seguridad y respuesta', items: ['Llama al 112 con el altavoz puesto', 'Si sois dos, uno llama y otro empieza'] },
          { kind: 'decision', title: 'Abre la vía aérea: ¿respiración ausente o anormal?' },
          { kind: 'action', title: '5 ventilaciones de rescate', items: ['1 segundo cada una, viendo elevarse el pecho'] },
          {
            kind: 'action',
            title: 'RCP 15:2',
            items: ['30:2 si no tienes formación pediátrica', 'Lactante: dos pulgares abrazando el tórax', 'Mayor de 1 año: una o dos manos'],
            more: ['Al menos un tercio del diámetro del tórax, sin pasar de 6 cm, a 100–120/min.', 'Solo y sin móvil: 1 minuto de RCP antes de ir a buscar ayuda.'],
          },
          {
            kind: 'shock',
            title: 'DEA en cuanto esté',
            items: ['Modo pediátrico si pesa menos de 25 kg (unos 8 años)', 'Menos de 25 kg: parches anteroposteriores'],
            more: ['Si el DEA no tiene modo pediátrico, úsalo en modo adulto.', 'Los parches no deben tocarse entre sí.'],
          },
        ],
      },
      aha: {
        refs: ['ahaPbls', 'ebook'],
        steps: [
          { kind: 'start', title: 'Escena segura, respuesta y ayuda' },
          { kind: 'decision', title: 'Respiración y pulso a la vez, en menos de 10 segundos' },
          {
            branches: [
              {
                label: 'Respira mal y tiene pulso',
                tone: 'amber',
                steps: [
                  { kind: 'action', title: '1 ventilación cada 2–3 segundos', items: ['Reevalúa el pulso cada 2 minutos', 'Si FC < 60 con mala perfusión: RCP'] },
                ],
              },
              {
                label: 'Sin respiración normal ni pulso',
                tone: 'rose',
                steps: [
                  { kind: 'decision', title: '¿Colapso súbito presenciado?', items: ['Sí y estás solo: activa emergencias y busca el DEA primero'] },
                  { kind: 'action', title: 'RCP', items: ['1 reanimador: 30:2', '2 reanimadores: 15:2', 'Solo: tras 2 minutos, avisa y busca el DEA'] },
                  { kind: 'shock', title: 'DEA en cuanto esté disponible' },
                ],
              },
            ],
          },
        ],
      },
    },
    doses: [
      { name: 'Ventilaciones iniciales', erc: '5 de rescate', aha: 'Empieza por compresiones' },
      { name: 'Relación', erc: '15:2 (30:2 sin formación)', aha: '30:2 con 1 reanimador, 15:2 con 2' },
      { name: 'Lactante, técnica', erc: 'Dos pulgares abrazando el tórax', aha: 'Talón de una mano o dos pulgares' },
      { name: 'Profundidad', erc: '≥ 1/3 del tórax, máx. 6 cm', aha: '≥ 1/3 del tórax' },
    ],
    nursing: [
      'Cabeza en posición neutra en el lactante y ligera extensión en el niño.',
      'Elige una mascarilla que cubra boca y nariz sin llegar a los ojos.',
      'A partir de la pubertad se aplican las pautas de adulto.',
    ],
    pitfalls: ['Saltarse las ventilaciones.', 'Retirar los pulgares del pecho entre compresiones.'],
  },
  {
    id: 'pediatrico-sva',
    population: 'pediatrico',
    title: 'Soporte vital avanzado (parada)',
    summary: 'La bradicardia menor de 60 con mala perfusión se trata como una parada.',
    variants: {
      erc: {
        refs: ['ercPls', 'ebook'],
        steps: [
          { kind: 'start', title: 'Sin signos de vida, o FC < 60 con mala perfusión', items: ['5 ventilaciones y RCP 15:2', 'Monitor/desfibrilador con parches'] },
          { kind: 'decision', title: 'Evalúa el ritmo (menos de 5 s)', more: ['Si dudas, el ERC pide considerarlo desfibrilable.'] },
          {
            branches: [
              {
                label: 'Desfibrilable: FV / TVSP',
                tone: 'rose',
                steps: [
                  { kind: 'shock', title: '1 descarga de 4 J/kg', items: ['Sin pasar de la dosis adulta (120–200 J)', 'RCP 2 minutos y reevalúa'] },
                  { kind: 'drug', title: 'Tras la 3.ª descarga', items: ['Adrenalina 10 mcg/kg (máx. 1 mg)', 'Amiodarona 5 mg/kg (máx. 300 mg)'], more: ['Después, adrenalina cada 4 minutos.', 'Lidocaína 1 mg/kg como alternativa.'] },
                  { kind: 'drug', title: 'Tras la 5.ª descarga', items: ['2.ª adrenalina 10 mcg/kg', 'Amiodarona 5 mg/kg (máx. 150 mg)', 'Sube la energía poco a poco hasta 8 J/kg (máx. 360 J)'] },
                ],
              },
              {
                label: 'No desfibrilable',
                tone: 'sky',
                steps: [
                  { kind: 'drug', title: 'Adrenalina 10 mcg/kg IV/IO cuanto antes', items: ['Máximo 1 mg, cada 4 minutos', 'IO directa si la vía venosa se prevé difícil'] },
                  { kind: 'action', title: 'RCP 2 minutos y reevalúa' },
                ],
              },
            ],
          },
          {
            kind: 'action',
            title: 'Con tubo traqueal: compresiones continuas',
            items: ['< 1 año: 25 ventilaciones/min', '1–8 años: 20/min', '8–12 años: 15/min', '> 12 años: 10/min'],
          },
          { kind: 'ok', title: 'Causas reversibles', items: ['4H y 4T; añade hipoglucemia, calcio y magnesio'] },
        ],
      },
      aha: {
        refs: ['ahaPals', 'ebook'],
        steps: [
          { kind: 'start', title: 'RCP con bolsa-mascarilla y oxígeno', items: ['Monitor/desfibrilador'] },
          { kind: 'decision', title: '¿Ritmo desfibrilable?' },
          {
            branches: [
              {
                label: 'Sí: FV / TVSP',
                tone: 'rose',
                steps: [
                  { kind: 'shock', title: '1.ª descarga: 2 J/kg', items: ['RCP 2 min y acceso IV/IO'] },
                  { kind: 'shock', title: '2.ª descarga: 4 J/kg' },
                  { kind: 'drug', title: 'RCP 2 min y adrenalina 0,01 mg/kg', items: ['Cada 3–5 min, máx. 1 mg'] },
                  { kind: 'shock', title: '3.ª y siguientes: ≥ 4 J/kg', items: ['Máximo 10 J/kg o dosis adulta'] },
                  { kind: 'drug', title: 'Amiodarona o lidocaína', items: ['Amiodarona 5 mg/kg, hasta 3 dosis', 'Lidocaína 1 mg/kg'] },
                ],
              },
              {
                label: 'No: asistolia / AESP',
                tone: 'sky',
                steps: [
                  { kind: 'drug', title: 'Adrenalina 0,01 mg/kg cuanto antes', items: ['0,1 ml/kg de la dilución 0,1 mg/ml', 'Cada 3–5 min, máx. 1 mg'] },
                  { kind: 'action', title: 'RCP 2 min y reevalúa' },
                ],
              },
            ],
          },
          { kind: 'action', title: 'Con vía aérea avanzada', items: ['Compresiones continuas', '1 ventilación cada 2–3 segundos'] },
        ],
      },
    },
    doses: [
      { name: 'Descargas', erc: '4 J/kg; hasta 8 J/kg si es refractaria', aha: '2, 4 y luego ≥ 4 J/kg (máx. 10)' },
      { name: 'Adrenalina', erc: '10 mcg/kg cada 4 min (máx. 1 mg)', aha: '10 mcg/kg cada 3–5 min (máx. 1 mg)' },
      { name: 'Amiodarona', erc: '5 mg/kg tras la 3.ª (máx. 300 mg) y la 5.ª (máx. 150 mg)', aha: '5 mg/kg, hasta 3 dosis (máx. 300 y luego 150 mg)' },
      { name: 'Lidocaína', erc: '1 mg/kg', aha: '1 mg/kg' },
    ],
    nursing: [
      'Calcula las dosis por peso real o con cinta de longitud, y dilas en voz alta con miligramos y mililitros.',
      'Adrenalina: 0,1 ml/kg de 0,1 mg/ml (1 mg en 10 ml) equivalen a 10 mcg/kg.',
      'Lava con suero después de cada fármaco y mide la glucemia pronto.',
      'Aparta el oxígeno del tórax al descargar.',
    ],
    pitfalls: ['Error de diez veces en la dosis por confundir la dilución.', 'Esperar a la asistolia para comprimir cuando la FC ya es menor de 60 con mala perfusión.'],
  },
  {
    id: 'pediatrico-abcde',
    population: 'pediatrico',
    title: 'Valoración ABCDE del niño grave',
    summary: 'Detectar el fallo respiratorio o circulatorio antes de la parada.',
    variants: {
      erc: {
        refs: ['ercPls', 'ercExec', 'ebook'],
        steps: [
          { kind: 'start', title: 'Impresión general', items: ['Comportamiento, respiración y color'] },
          { kind: 'action', title: 'A. Vía aérea', items: ['Mira, escucha y siente', 'Posición, aspiración, cánula o dispositivo supraglótico'] },
          { kind: 'action', title: 'B. Respiración', items: ['Frecuencia, trabajo, volumen y SpO₂', 'Oxígeno ajustado a la SpO₂ y bolsa-mascarilla si se agota'], more: ['Riesgo de parada inmediata: tórax silente, tórax inestable o neumotórax a tensión.'] },
          { kind: 'action', title: 'C. Circulación', items: ['Pulso, relleno capilar, presión arterial y diuresis', 'IV o IO, cristaloide isotónico y vasoactivos según el tipo de shock'], more: ['Objetivo: PAS y PAM por encima del percentil 5 para la edad.'] },
          { kind: 'action', title: 'D. Neurológico', items: ['AVDN o Glasgow pediátrico, pupilas y postura', 'Glucemia siempre', 'Trata convulsiones e hipoglucemia'] },
          { kind: 'action', title: 'E. Exposición', items: ['Temperatura, piel y lesiones', 'Anamnesis AMPLE', 'Piensa en maltrato si la historia no encaja'] },
          { kind: 'ok', title: 'Reevalúa tras cada intervención e incluye a la familia' },
        ],
      },
    },
    nursing: ['La hipotensión es un signo tardío: actúa con la taquicardia y el relleno lento.', 'Un niño agotado que respira más despacio empeora, no mejora.'],
    pitfalls: ['Confiar en una SpO₂ normal con mucho trabajo respiratorio.', 'Olvidar la glucemia.'],
  },
  {
    id: 'pediatrico-bradicardia',
    population: 'pediatrico',
    title: 'Bradicardia con pulso',
    summary: 'Casi siempre es hipoxia: oxigena y ventila antes de pensar en fármacos.',
    variants: {
      erc: {
        refs: ['ercPls'],
        steps: [
          { kind: 'start', title: 'Bradicardia con fallo circulatorio', items: ['Avisa pronto a cardiología pediátrica'] },
          { kind: 'action', title: 'Mejora oxigenación, ventilación y circulación' },
          { kind: 'decision', title: '¿Sigue mal perfundido?' },
          { kind: 'alert', title: 'Sí: inicia compresiones torácicas' },
          { kind: 'drug', title: 'Adrenalina en bolos pequeños', items: ['1–2 mcg/kg IV, o perfusión continua'] },
          { kind: 'action', title: 'Solo en casos concretos', items: ['Atropina 20 mcg/kg (máx. 0,5 mg) si es vagal o del sistema de conducción', 'Marcapasos transtorácico en bloqueo completo o disfunción sinusal'] },
        ],
      },
      aha: {
        refs: ['ahaPals'],
        steps: [
          { kind: 'start', title: 'Bradicardia con compromiso cardiorrespiratorio', items: ['Vía aérea, ventilación con oxígeno y monitor'] },
          { kind: 'decision', title: '¿FC < 60 a pesar de oxigenar y ventilar?' },
          { kind: 'alert', title: 'Sí: RCP' },
          { kind: 'drug', title: 'Adrenalina 0,01 mg/kg IV/IO', items: ['Cada 3–5 minutos'] },
          { kind: 'drug', title: 'Atropina 0,02 mg/kg si hay tono vagal o bloqueo AV', items: ['Mínimo 0,1 mg y máximo 0,5 mg por dosis', 'Puede repetirse una vez'] },
          { kind: 'action', title: 'Valora marcapasos y trata la causa', items: ['Si pierde el pulso, algoritmo de parada'] },
        ],
      },
    },
    nursing: ['Recoloca la cabeza, aspira y comprueba que el pecho se eleva: es el tratamiento principal.', 'Revisa hipotermia y fármacos.'],
    pitfalls: ['Dar atropina a un niño hipóxico en lugar de ventilarlo.'],
  },
  {
    id: 'pediatrico-taquicardia',
    population: 'pediatrico',
    title: 'Taquicardia con pulso',
    summary: 'Descarta primero la taquicardia sinusal por fiebre, dolor o hipovolemia.',
    variants: {
      erc: {
        refs: ['ercPls'],
        steps: [
          { kind: 'start', title: 'Taquiarritmia con fallo circulatorio', items: ['ECG de 12 derivaciones y cardiología pediátrica'] },
          { kind: 'decision', title: '¿Fallo circulatorio descompensado?' },
          {
            branches: [
              {
                label: 'Sí',
                tone: 'rose',
                steps: [{ kind: 'shock', title: 'Cardioversión sincronizada 1 J/kg', items: ['Dobla en cada intento, hasta 4 J/kg', 'Analgosedación si no está en coma'] }],
              },
              {
                label: 'No, QRS estrecho (TSV)',
                tone: 'sky',
                steps: [
                  { kind: 'action', title: 'Maniobras vagales', items: ['Valsalva modificado o frío en la cara'] },
                  { kind: 'drug', title: 'Adenosina en bolo rápido', items: ['1.ª: 0,1–0,2 mg/kg (máx. 6 mg)', '2.ª: 0,3 mg/kg (máx. 12–18 mg)'], more: ['Si persiste, sube 0,05–0,1 mg/kg cada 1–2 min hasta 0,5 mg/kg por dosis.', 'Registra un ECG de 12 derivaciones mientras la administras.'] },
                ],
              },
              {
                label: 'No, QRS ancho',
                tone: 'amber',
                steps: [
                  { kind: 'action', title: 'Vagales y experto', items: ['Amiodarona, lidocaína, esmolol, magnesio o procainamida según consejo'] },
                  { kind: 'drug', title: 'Torsades: magnesio 50 mg/kg', items: ['Máximo 2 g'] },
                ],
              },
            ],
          },
        ],
      },
      aha: {
        refs: ['ahaPals'],
        steps: [
          { kind: 'start', title: 'Taquicardia con pulso', items: ['Vía aérea, oxígeno, monitor, acceso y ECG'] },
          { kind: 'decision', title: '¿Compromiso cardiorrespiratorio?' },
          {
            branches: [
              {
                label: 'Sí',
                tone: 'rose',
                steps: [
                  { kind: 'shock', title: 'Cardioversión 0,5–1 J/kg', items: ['Si falla, 2 J/kg', 'Seda sin retrasarla'] },
                  { kind: 'drug', title: 'Adenosina si es TSV y ya hay acceso' },
                ],
              },
              {
                label: 'No',
                tone: 'sky',
                steps: [
                  { kind: 'action', title: 'Maniobras vagales si es TSV' },
                  { kind: 'drug', title: 'Adenosina', items: ['0,1 mg/kg (máx. 6 mg)', 'Luego 0,2 mg/kg (máx. 12 mg)'] },
                  { kind: 'alert', title: 'QRS ancho: consulta experta', items: ['Adenosina solo si es regular y monomórfico'] },
                ],
              },
            ],
          },
        ],
      },
    },
    doses: [
      { name: 'Cardioversión', erc: '1 J/kg, doblando hasta 4 J/kg', aha: '0,5–1 J/kg y luego 2 J/kg' },
      { name: 'Adenosina, 1.ª', erc: '0,1–0,2 mg/kg (máx. 6 mg)', aha: '0,1 mg/kg (máx. 6 mg)' },
      { name: 'Adenosina, 2.ª', erc: '0,3 mg/kg (máx. 12–18 mg)', aha: '0,2 mg/kg (máx. 12 mg)' },
    ],
    nursing: ['Adenosina con dos jeringas en la misma llave: fármaco y lavado seguidos.', 'Controla fiebre, dolor y volumen antes de etiquetarla de arritmia.'],
    pitfalls: ['Retrasar la cardioversión del niño en shock por intentar coger una vía.'],
  },
  {
    id: 'pediatrico-ovace',
    population: 'pediatrico',
    title: 'Atragantamiento',
    summary: 'En el lactante, compresiones torácicas; nunca abdominales.',
    variants: {
      erc: {
        refs: ['ercPls', 'ebook'],
        steps: [
          { kind: 'start', title: 'Sospecha', items: ['Inicio brusco al comer o jugar, sin voz ni llanto'] },
          { kind: 'decision', title: '¿Tos eficaz?' },
          {
            branches: [
              { label: 'Sí', tone: 'emerald', steps: [{ kind: 'ok', title: 'Anima a toser y vigila' }] },
              {
                label: 'No: lactante',
                tone: 'amber',
                steps: [
                  { kind: 'action', title: '5 golpes en la espalda', items: ['Boca abajo en tu antebrazo, cabeza más baja'] },
                  { kind: 'action', title: '5 compresiones torácicas', items: ['Dos pulgares abrazando el tórax, más secas'] },
                ],
              },
              {
                label: 'No: niño',
                tone: 'sky',
                steps: [
                  { kind: 'action', title: '5 golpes en la espalda' },
                  { kind: 'action', title: '5 compresiones abdominales', items: ['Entre el ombligo y el apéndice xifoides'] },
                ],
              },
              { label: 'Inconsciente', tone: 'rose', steps: [{ kind: 'alert', title: '5 ventilaciones y RCP', items: ['Avisa al 112 si aún no lo has hecho'] }] },
            ],
          },
        ],
      },
      aha: {
        refs: ['ahaPbls', 'ebook'],
        steps: [
          { kind: 'start', title: 'Obstrucción grave' },
          {
            branches: [
              { label: 'Lactante', tone: 'amber', steps: [{ kind: 'action', title: '5 golpes en la espalda y 5 compresiones torácicas', items: ['Con el talón de una mano'] }] },
              { label: 'Niño', tone: 'sky', steps: [{ kind: 'action', title: '5 golpes en la espalda y 5 compresiones abdominales' }] },
            ],
          },
          { kind: 'alert', title: 'Si no responde: RCP', items: ['Mira la boca antes de ventilar'] },
        ],
      },
    },
    nursing: ['Educa a la familia: frutos secos enteros, uvas y globos son causas típicas.', 'Revisión médica siempre que se hayan hecho compresiones.'],
    pitfalls: ['Barrido digital a ciegas.', 'Compresiones abdominales en menores de 1 año.'],
  },
  {
    id: 'pediatrico-posparada',
    population: 'pediatrico',
    title: 'Cuidados posresucitación',
    summary: 'Normoxia, normocapnia, presión suficiente y nada de fiebre.',
    variants: {
      erc: {
        refs: ['ercPls', 'ilcor2026', 'ebook'],
        steps: [
          { kind: 'start', title: 'Recupera circulación' },
          { kind: 'action', title: 'Respiración', items: ['SpO₂ 94–98 %', 'PaCO₂ 35–45 mmHg', 'Capnografía continua'] },
          { kind: 'action', title: 'Circulación', items: ['PAS y PAM por encima del percentil 10', 'Líquidos, vasopresores o inotrópicos'] },
          { kind: 'action', title: 'Neurológico', items: ['Trata convulsiones, hipoglucemia y dolor'] },
          { kind: 'action', title: 'Temperatura', items: ['Control activo y evita más de 37,5 °C'], more: ['ILCOR 2026 recomienda el control activo de la temperatura en el niño que sigue en coma.'] },
          { kind: 'ok', title: 'Trata la causa y permite la presencia de la familia' },
        ],
      },
    },
    nursing: ['Baja el oxígeno en cuanto la SpO₂ sea fiable.', 'Temperatura central continua.', 'Repite la glucemia.'],
    pitfalls: ['Hiperventilar.', 'Aceptar una presión en el límite bajo para la edad.'],
  },
];
