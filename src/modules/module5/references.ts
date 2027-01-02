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
];

export const REF_BY_ID = Object.fromEntries(REFERENCES.map((r, i) => [r.id, { ...r, n: i + 1 }])) as Record<
  RefId,
  Reference & { n: number }
>;
