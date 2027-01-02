import { Reference, RefId } from './types';

const doi = (d: string) => ({ url: `https://doi.org/${d}`, urlLabel: `doi:${d}` });
const erc = (id: RefId, author: string, title: string, n: string): Reference => ({
  id,
  org: 'ERC 2025',
  text: `${author}, et al. European Resuscitation Council Guidelines 2025: ${title}. Resuscitation. 2025;215(Suppl 1):${n}.`,
  ...doi(`10.1016/j.resuscitation.2025.${n}`),
});
const aha = (id: RefId, author: string, part: string, pages: string, n: string): Reference => ({
  id,
  org: 'AHA 2025',
  text: `${author}, et al. ${part}: 2025 American Heart Association Guidelines for CPR and Emergency Cardiovascular Care. Circulation. 2025;152(16 Suppl 2):${pages}.`,
  ...doi(`10.1161/CIR.000000000000${n}`),
});

export const REFERENCES: Reference[] = [
  erc('ercExec', 'Greif R', 'Executive Summary', '110770'),
  erc('ercBls', 'Smyth MA', 'Adult Basic Life Support', '110771'),
  erc('ercAls', 'Soar J', 'Adult Advanced Life Support', '110769'),
  erc('ercPls', 'Djakow J', 'Paediatric Life Support', '110767'),
  erc('ercNls', 'Hogeveen M', 'Newborn Resuscitation and Support of Transition of Infants at Birth', '110766'),
  erc('ercSpecial', 'Lott C', 'Special Circumstances in Resuscitation', '110753'),
  erc('ercFirstAid', 'Djärv T', 'First Aid', '110752'),
  aha('ahaExec', 'Del Rios M', 'Part 1: Executive Summary', 'S284-S312', '1372'),
  aha('ahaNeo', 'Lee HC', 'Part 5: Neonatal Resuscitation (AHA/AAP)', 'S385-S423', '1367'),
  aha('ahaPbls', 'Joyner BL Jr', 'Part 6: Pediatric Basic Life Support (AHA/AAP)', 'S424-S447', '1370'),
  aha('ahaBls', 'Kleinman ME', 'Part 7: Adult Basic Life Support', 'S448-S478', '1369'),
  aha('ahaPals', 'Lasa JJ', 'Part 8: Pediatric Advanced Life Support (AHA/AAP)', 'S479-S537', '1368'),
  aha('ahaAls', 'Wigginton JG', 'Part 9: Adult Advanced Life Support', 'S538-S577', '1376'),
  aha('ahaSpecial', 'Cao D', 'Part 10: Adult and Pediatric Special Circumstances of Resuscitation', 'S578-S672', '1380'),
  aha('ahaPost', 'Hirsch KG', 'Part 11: Post-Cardiac Arrest Care', 'S673-S718', '1375'),
  {
    id: 'ilcor2026',
    org: 'ILCOR 2026',
    text: 'Bray JE, et al. 2026 International Liaison Committee on Resuscitation Consensus on Science With Treatment Recommendations (CoSTR). Circulation. 2026;154(23):e801-e883. Publicado a la vez en Resuscitation. 2026;229:111328.',
    ...doi('10.1161/CIR.0000000000001473'),
  },
  {
    id: 'ebook',
    org: 'Fuente secundaria',
    text: 'Plaza Moreno E. Ebook Soporte vital cardiovascular básico y avanzado. Urgencias y Emergencias; v1.0, diciembre de 2026.',
    url: 'https://www.urgenciasyemergen.com/',
    urlLabel: 'urgenciasyemergen.com',
  },
  {
    id: 'antidotosEs',
    org: 'Consenso español 2016',
    text: 'Aguilar-Salmerón R, et al. Recomendaciones de disponibilidad y utilización de antídotos en los hospitales según su nivel de complejidad asistencial. Emergencias. 2016;28(1):45-54.',
    url: 'https://revistaemergencias.org/wp-content/uploads/2023/08/Emergencias-2016_28_1_45-54-54.pdf',
    urlLabel: 'revistaemergencias.org',
  },
  {
    id: 'cima',
    org: 'AEMPS',
    text: 'Fichas técnicas del Centro de Información de Medicamentos (CIMA): acetilcisteína, azul de metileno, carbón activado, dantroleno, deferoxamina, fitomenadiona, flumazenilo, hidroxocobalamina, idarucizumab, protamina y andexanet alfa. Consulta: enero de 2027.',
    url: 'https://cima.aemps.es/',
    urlLabel: 'cima.aemps.es',
  },
  {
    id: 'apap',
    org: 'Consenso EE. UU. y Canadá 2023',
    text: 'Dart RC, et al. Management of Acetaminophen Poisoning in the US and Canada: A Consensus Statement. JAMA Netw Open. 2023;6(8):e2327739.',
    ...doi('10.1001/jamanetworkopen.2023.27739'),
  },
  {
    id: 'octreotido',
    org: 'Revisión 2012',
    text: 'Glatstein M, et al. Octreotide for the treatment of sulfonylurea poisoning. Clin Toxicol (Phila). 2012;50(9):795-804.',
    ...doi('10.3109/15563650.2012.734626'),
  },
  {
    id: 'metanol',
    org: 'AACT 2002',
    text: 'Barceloux DG, et al. American Academy of Clinical Toxicology practice guidelines on the treatment of methanol poisoning. J Toxicol Clin Toxicol. 2002;40(4):415-446.',
    ...doi('10.1081/clt-120006745'),
  },
  {
    id: 'acepCo',
    org: 'ACEP 2017',
    text: 'Wolf SJ, et al. Clinical Policy: Critical Issues in the Evaluation and Management of Adult Patients Presenting to the Emergency Department With Acute Carbon Monoxide Poisoning. Ann Emerg Med. 2017;69(1):98-107.e6. Hay una revisión aprobada en 2025.',
    ...doi('10.1016/j.annemergmed.2016.11.003'),
  },
];

export const REF_BY_ID = Object.fromEntries(REFERENCES.map((r, i) => [r.id, { ...r, n: i + 1 }])) as Record<
  RefId,
  Reference & { n: number }
>;
