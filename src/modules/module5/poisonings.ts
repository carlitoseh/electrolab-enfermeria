import { RefId } from './types';

export type PoisonGroup = 'farmacos' | 'sedantes' | 'sangre' | 'gases' | 'otros';

export interface Poisoning {
  id: string;
  group: PoisonGroup;
  toxic: string;
  antidote: string;
  /** Viñeta clínica: no nombra el antídoto */
  clue: string;
  adult: string;
  child: string;
  watch: string;
  refs: RefId[];
  /** Dos entradas con la misma marca no salen en la misma ronda: comparten tratamiento y habría dos respuestas válidas */
  clash?: string;
}

export const POISON_GROUPS: { id: PoisonGroup; label: string }[] = [
  { id: 'farmacos', label: 'Fármacos' },
  { id: 'sedantes', label: 'Opioides, sedantes y anestesia' },
  { id: 'sangre', label: 'Anticoagulantes' },
  { id: 'gases', label: 'Gases y sangre' },
  { id: 'otros', label: 'Domésticos, plaguicidas y naturaleza' },
];

export const POISONINGS: Poisoning[] = [
  // Fármacos
  {
    id: 'paracetamol', group: 'farmacos', toxic: 'Paracetamol', antidote: 'N-acetilcisteína',
    clue: 'Tomó 20 g de un analgésico hace 5 horas. Náuseas leves y exploración normal; las transaminasas subirán después.',
    adult: '150 mg/kg en 1 h, 50 mg/kg en 4 h y 100 mg/kg en 16 h (21 h en total)',
    child: 'Mismas dosis por kg, con menos volumen de suero',
    watch: 'Es más eficaz en las primeras 8 h. Vigila la reacción anafilactoide en la primera perfusión.',
    refs: ['antidotosEs', 'cima', 'apap'],
  },
  {
    id: 'triciclicos', group: 'farmacos', toxic: 'Antidepresivos tricíclicos', antidote: 'Bicarbonato sódico',
    clue: 'Sobredosis de amitriptilina: convulsión, hipotensión y QRS de 140 ms.',
    adult: '1–2 mEq/kg en bolo (50–100 mEq)', child: '1–2 mEq/kg en bolo; repetible a los 5 min',
    watch: 'Indicado si QRS > 100 ms, arritmia ventricular o hipotensión. Objetivo: pH 7,45–7,55.',
    refs: ['ahaSpecial', 'antidotosEs'],
  },
  {
    id: 'betabloqueantes', group: 'farmacos', toxic: 'Betabloqueantes', antidote: 'Glucagón',
    clue: 'Sobredosis de propranolol: 35 lpm, TA 70/40 y glucemia baja.',
    adult: '2–10 mg en bolo y después perfusión', child: '0,05–0,15 mg/kg en bolo y después perfusión',
    watch: 'Provoca vómitos: protege la vía aérea. En el shock grave la AHA prioriza vasopresores e insulina a dosis altas.',
    refs: ['ahaSpecial', 'ebook'], clash: 'inotropos',
  },
  {
    id: 'calcioantagonistas', group: 'farmacos', toxic: 'Calcioantagonistas', antidote: 'Insulina a dosis altas y calcio',
    clue: 'Sobredosis de verapamilo: bradicardia, shock y glucemia alta.',
    adult: 'Insulina rápida 1 UI/kg y 1–10 UI/kg/h. Cloruro cálcico 2.000 mg',
    child: 'Insulina rápida 1 UI/kg y 1–10 UI/kg/h. Cloruro cálcico 20 mg/kg',
    watch: 'Acompaña la insulina de glucosa. Controla glucemia y potasio muy a menudo. Calcio, mejor por vía central.',
    refs: ['ahaSpecial', 'ebook', 'antidotosEs'], clash: 'inotropos',
  },
  {
    id: 'digoxina', group: 'farmacos', toxic: 'Digoxina', antidote: 'Anticuerpos antidigoxina (Fab)',
    clue: 'Persona mayor con insuficiencia renal: náuseas, ve halos amarillos, bradicardia, extrasístoles y potasio alto.',
    adult: 'Parada o arritmia grave: 400 mg (10 viales). Si no, según digoxinemia',
    child: 'Parada o arritmia grave: 200 mg si < 20 kg, 400 mg si > 20 kg',
    watch: 'La AHA llega a 20 viales si la dosis es desconocida. Vigila la hipopotasemia posterior.',
    refs: ['ahaSpecial', 'antidotosEs', 'ebook'],
  },
  {
    id: 'sulfonilureas', group: 'farmacos', toxic: 'Sulfonilureas', antidote: 'Octreótido',
    clue: 'Toma glibenclamida. La hipoglucemia vuelve una y otra vez, aunque ya se ha corregido con glucosa.',
    adult: '50 mcg SC o IV cada 6 h', child: '1–1,5 mcg/kg SC o IV cada 6 h',
    watch: 'Primero corrige la hipoglucemia con glucosa IV. Observación prolongada con glucemias seriadas.',
    refs: ['octreotido'], clash: 'hipoglucemia',
  },
  {
    id: 'insulina', group: 'farmacos', toxic: 'Insulina', antidote: 'Glucosa IV',
    clue: 'Se ha inyectado una pluma entera: sudoración, confusión y glucemia de 28 mg/dl.',
    adult: '2–3 ampollas de 10 ml de glucosa al 33 % y perfusión al 10–20 %', child: '0,5–1 g/kg (5 ml/kg de glucosa al 10 % = 0,5 g/kg)',
    watch: 'Repite la glucemia y vigila el potasio. Glucagón 1 mg IM si no hay vía.',
    refs: ['antidotosEs'], clash: 'hipoglucemia',
  },
  {
    id: 'isoniazida', group: 'farmacos', toxic: 'Isoniazida', antidote: 'Piridoxina (vitamina B6)',
    clue: 'En tratamiento de tuberculosis: convulsiones que no ceden con benzodiacepinas y acidosis láctica.',
    adult: '1 g por cada gramo ingerido. Dosis desconocida: 5 g', child: 'Dosis desconocida: 70 mg/kg (máx. 5 g)',
    watch: 'Mantén también las benzodiacepinas. Hacen falta muchas ampollas: avisa pronto a farmacia.',
    refs: ['antidotosEs'],
  },
  {
    id: 'hierro', group: 'farmacos', toxic: 'Hierro', antidote: 'Deferoxamina',
    clue: 'Niña de 2 años que comió los comprimidos del embarazo de su madre: vómitos con sangre, acidosis y opacidades en la radiografía.',
    adult: '15 mg/kg/h en perfusión (máx. 80 mg/kg/día)', child: '15 mg/kg/h en perfusión (máx. 80 mg/kg/día)',
    watch: 'La infusión rápida causa hipotensión. Tiñe la orina de rojizo. El carbón activado no adsorbe el hierro.',
    refs: ['antidotosEs', 'cima'],
  },
  {
    id: 'valproico', group: 'farmacos', toxic: 'Ácido valproico', antidote: 'L-carnitina',
    clue: 'Persona con epilepsia, en coma tras una sobredosis de su tratamiento y con el amonio muy alto.',
    adult: '100 mg/kg en 30 min (máx. 6 g) y 50 mg/kg cada 8 h (máx. 3 g)', child: 'Mismas dosis por kg y mismos máximos',
    watch: 'Uso fuera de ficha técnica. Sigue hasta que baje el amonio o mejore la clínica.',
    refs: ['antidotosEs'],
  },
  {
    id: 'extrapiramidal', group: 'farmacos', toxic: 'Haloperidol o metoclopramida (distonía aguda)', antidote: 'Biperideno',
    clue: 'Tras un antiemético IV: cuello torcido, ojos desviados hacia arriba y mandíbula rígida. Está consciente.',
    adult: '5 mg IV muy lento o IM; repetible a los 20 min (máx. 20 mg/día)', child: '0,04–0,1 mg/kg IV lento o IM (máx. 5 mg/día)',
    watch: 'Asusta mucho: explica que es reversible. Vigila los efectos anticolinérgicos.',
    refs: ['antidotosEs'],
  },
  // Opioides, sedantes y anestesia
  {
    id: 'opioides', group: 'sedantes', toxic: 'Opioides', antidote: 'Naloxona',
    clue: 'Coma, 6 respiraciones por minuto y pupilas puntiformes.',
    adult: '0,2–2 mg IV/IO/IM o 2–4 mg intranasal', child: '0,1 mg/kg (máx. 2 mg)',
    watch: 'Ventila primero. Busca que respire, no que despierte. Dura menos que muchos opioides: puede recaer.',
    refs: ['ahaSpecial', 'ebook', 'antidotosEs'],
  },
  {
    id: 'benzodiacepinas', group: 'sedantes', toxic: 'Benzodiacepinas', antidote: 'Flumazenilo',
    clue: 'Sedación excesiva con midazolam en una endoscopia. No toma otros fármacos ni tiene epilepsia.',
    adult: '0,2–0,3 mg IV; después 0,1 mg cada minuto (máx. 2 mg)', child: '0,01 mg/kg IV (máx. 0,2 mg por dosis)',
    watch: 'Evítalo si hay epilepsia, consumo crónico o tricíclicos: puede causar convulsiones. Sin papel en la parada.',
    refs: ['ahaSpecial', 'cima', 'antidotosEs'],
  },
  {
    id: 'anestesicos', group: 'sedantes', toxic: 'Anestésicos locales', antidote: 'Emulsión lipídica al 20 %',
    clue: 'Minutos después de un bloqueo nervioso con bupivacaína: sabor metálico, convulsión y arritmia.',
    adult: '1,5 ml/kg en bolo (100 ml si > 70 kg)', child: '1,5 ml/kg en bolo',
    watch: 'Para la infiltración. Trata la convulsión con benzodiacepinas. Altera las analíticas posteriores.',
    refs: ['ahaSpecial', 'ebook'],
  },
  {
    id: 'hipertermiaMaligna', group: 'sedantes', toxic: 'Anestésicos volátiles o succinilcolina (hipertermia maligna)', antidote: 'Dantroleno',
    clue: 'En plena anestesia general: EtCO₂ que no para de subir, rigidez, taquicardia y 40 °C.',
    adult: '2,5 mg/kg IV; repetir cada 10 min si persiste', child: '2,5 mg/kg IV; repetir cada 10 min si persiste',
    watch: 'Retira el desencadenante y enfría. Preparar los viales lleva tiempo: pide ayuda. Puede recidivar en 24 h.',
    refs: ['cima', 'antidotosEs'],
  },
  // Anticoagulantes
  {
    id: 'heparina', group: 'sangre', toxic: 'Heparina', antidote: 'Protamina',
    clue: 'Sangra durante una perfusión IV de un anticoagulante. TTPa muy alargado.',
    adult: '1 mg por cada 100 UI si han pasado < 15 min; 0,5 mg si más (máx. 50 mg)', child: 'Misma proporción (máx. 50 mg)',
    watch: 'Lenta, 5 mg/min como máximo: hipotensión y anafilaxia. Solo revierte en parte las heparinas de bajo peso molecular.',
    refs: ['antidotosEs', 'cima'],
  },
  {
    id: 'avk', group: 'sangre', toxic: 'Acenocumarol o warfarina', antidote: 'Vitamina K',
    clue: 'Anticoagulado por una válvula mecánica: hemorragia digestiva e INR de 9.',
    adult: 'Hemorragia grave: 5–10 mg IV lento', child: 'Hemorragia grave: 1–5 mg/día IV',
    watch: 'Tarda horas. Si la hemorragia es grave, añade complejo protrombínico o plasma.',
    refs: ['cima', 'antidotosEs'],
  },
  {
    id: 'dabigatran', group: 'sangre', toxic: 'Dabigatrán', antidote: 'Idarucizumab',
    clue: 'Toma un anticoagulante oral directo que inhibe la trombina y necesita cirugía urgente.',
    adult: '5 g IV (2 viales de 2,5 g)', child: 'Sin dosis establecida en < 18 años',
    watch: 'Solo revierte este anticoagulante. El efecto anticoagulante puede reaparecer en 24 h.',
    refs: ['cima'],
  },
  // Gases y sangre
  {
    id: 'monoxido', group: 'gases', toxic: 'Monóxido de carbono', antidote: 'Oxígeno al 100 %',
    clue: 'Una familia con cefalea, mareo y náuseas en una casa con brasero. SpO₂ de 99 %.',
    adult: 'Mascarilla con reservorio a alto flujo o tubo con FiO₂ 1,0', child: 'Igual que en el adulto',
    watch: 'El pulsioxímetro engaña: pide carboxihemoglobina en sangre. Valora cámara hiperbárica con toxicología.',
    refs: ['acepCo'],
  },
  {
    id: 'cianuro', group: 'gases', toxic: 'Cianuro (humo de incendio)', antidote: 'Hidroxocobalamina',
    clue: 'Rescatado de un incendio en un local cerrado: hollín en la boca, coma, shock y lactato de 14 mmol/l.',
    adult: '5 g IV en 15 min; repetible (máx. 10 g)', child: '70 mg/kg IV en 15 min (máx. 5 g por dosis)',
    watch: 'Saca la analítica antes: tiñe la sangre y la piel de rojo y altera resultados.',
    refs: ['ahaSpecial', 'cima', 'antidotosEs'],
  },
  {
    id: 'metahemoglobina', group: 'gases', toxic: 'Nitritos, «poppers» o anilinas (metahemoglobinemia)', antidote: 'Azul de metileno',
    clue: 'Cianosis gris que no mejora con oxígeno, SpO₂ clavada en 85 % y sangre color chocolate.',
    adult: '1–2 mg/kg IV en 5 min; repetible a la hora', child: '1–2 mg/kg IV (0,3–0,5 mg/kg si ≤ 3 meses)',
    watch: 'Contraindicado en el déficit de G6PD. Riesgo de síndrome serotoninérgico con ISRS.',
    refs: ['ahaSpecial', 'cima', 'antidotosEs'],
  },
  // Domésticos, plaguicidas y naturaleza
  {
    id: 'metanol', group: 'otros', toxic: 'Metanol o etilenglicol (anticongelante)', antidote: 'Fomepizol',
    clue: 'Bebió alcohol adulterado: visión borrosa «como nieve» y acidosis metabólica grave con anión gap alto.',
    adult: '15 mg/kg IV en 30 min y 10 mg/kg cada 12 h', child: '15 mg/kg IV en 30 min y 10 mg/kg cada 12 h',
    watch: 'La alternativa es el etanol IV. Corrige la acidosis y avisa a nefrología: puede necesitar hemodiálisis.',
    refs: ['antidotosEs', 'metanol'],
  },
  {
    id: 'organofosforados', group: 'otros', toxic: 'Organofosforados', antidote: 'Atropina y pralidoxima',
    clue: 'Fumigaba el huerto: sudor, lagrimeo, babeo, miosis, bradicardia y bronquios llenos de secreciones.',
    adult: 'Atropina 1–2 mg, doblando cada 5 min. Pralidoxima 30 mg/kg (máx. 2 g)',
    child: 'Atropina 0,02 mg/kg, doblando cada 5 min. Pralidoxima 25–50 mg/kg (máx. 2 g)',
    watch: 'Protégete y retira la ropa. La atropina se ajusta a las secreciones bronquiales, no a las pupilas.',
    refs: ['ahaSpecial', 'ebook', 'antidotosEs'],
  },
  {
    id: 'anticolinergicos', group: 'otros', toxic: 'Estramonio, belladona y otros anticolinérgicos', antidote: 'Fisostigmina',
    clue: 'Tras una infusión de plantas: alucinaciones, piel roja y seca, midriasis, fiebre y retención de orina.',
    adult: '1–2 mg IV lento, en 2 min o más', child: '0,02–0,03 mg/kg IV lento (máx. 0,5 mg)',
    watch: 'Solo si hay delirio o agitación importantes. Evítala si el QRS es ancho o hay tricíclicos. Ten atropina a mano.',
    refs: ['antidotosEs'],
  },
  {
    id: 'amanita', group: 'otros', toxic: 'Setas: Amanita phalloides', antidote: 'Silibinina',
    clue: 'Cenó setas recogidas en el campo. Diarrea intensa a las 10 horas; al tercer día, fallo hepático.',
    adult: '5 mg/kg IV en 2 h, cada 6 h (3–4 días)', child: '5 mg/kg IV en 2 h; después 20–50 mg/kg/día repartidos',
    watch: 'Una latencia mayor de 6 h orienta a seta hepatotóxica. Guarda restos para identificarla. Repón líquidos.',
    refs: ['antidotosEs'],
  },
  {
    id: 'vibora', group: 'otros', toxic: 'Mordedura de víbora', antidote: 'Suero antiofídico',
    clue: 'Senderismo: dos puntos de punción en el tobillo y edema que avanza hacia la rodilla.',
    adult: '1 vial (4 ml) en 100 ml de suero, a 50 ml/h', child: 'Misma dosis que el adulto',
    watch: 'Sin torniquete, cortes ni succión. Inmoviliza, marca el borde del edema y ten adrenalina preparada.',
    refs: ['antidotosEs'],
  },
];

export const POISON_NOTES: { title: string; items: string[]; refs: RefId[] }[] = [
  {
    title: 'Antes del antídoto',
    items: [
      'ABCDE, monitor, ECG de 12 derivaciones y glucemia capilar en todos los casos.',
      'Muchas intoxicaciones no tienen antídoto: el soporte es lo que salva.',
      'Apunta qué, cuánto, cuándo y por qué vía. Guarda los envases.',
      'Si sospechas opioides y benzodiacepinas a la vez, la naloxona va primero.',
    ],
    refs: ['ahaSpecial'],
  },
  {
    title: 'Carbón activado',
    items: [
      'Adulto 50 g y niño 1 g/kg por vía oral, mejor en la primera hora.',
      'No sirve para cianuro, alcohol, etilenglicol, hierro, litio, ácidos ni bases.',
      'Nunca en cáusticos. Con bajo nivel de conciencia, solo si la vía aérea está protegida.',
    ],
    refs: ['cima'],
  },
  {
    title: 'Sin antídoto específico: cocaína y anfetaminas',
    items: [
      'Sedación si hay agitación grave; suelen usarse benzodiacepinas.',
      'Enfriamiento rápido con agua helada si supera los 40 °C.',
      'Cocaína con QRS ancho: bicarbonato o lidocaína.',
      'Cocaína con espasmo coronario o crisis hipertensiva: vasodilatadores. No betabloqueantes.',
    ],
    refs: ['ahaSpecial'],
  },
  {
    title: 'Apixabán y rivaroxabán',
    items: [
      'Su antídoto, andexanet alfa, está autorizado, pero la AEMPS no lo da como comercializado en España (consulta de enero de 2027).',
      'Sigue el protocolo de hemorragia grave de tu centro.',
    ],
    refs: ['cima'],
  },
];
