import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  HelpCircle,
  LifeBuoy,
  PlayCircle,
  Siren,
  Stethoscope,
  Syringe,
  Zap,
} from 'lucide-react';
import { ADULT, REVERSIBLE_CAUSES } from './adult';
import { NEONATAL } from './neonatal';
import { PAEDIATRIC } from './paediatric';
import { REFERENCES, REF_BY_ID } from './references';
import { ANTIDOTES, COMPARISON, ILCOR_2026, SPECIAL } from './topics';
import { FlowBranch, FlowItem, FlowStep, FlowVariant, Guideline, Population, RefId, StepKind } from './types';

const ALGORITHMS = [...ADULT, ...PAEDIATRIC, ...NEONATAL];

const POPULATIONS: { id: Population; label: string }[] = [
  { id: 'adulto', label: 'Adulto' },
  { id: 'pediatrico', label: 'Pediátrico' },
  { id: 'neonatal', label: 'Neonatal' },
];

const GUIDE_LABEL: Record<Guideline, string> = { erc: 'ERC 2025', aha: 'AHA 2025' };

type GuideView = Guideline | 'both';
type Section = 'algorithms' | 'compare' | 'special' | 'antidotes' | 'ilcor' | 'refs';

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'algorithms', label: 'Algoritmos' },
  { id: 'compare', label: 'AHA frente a ERC' },
  { id: 'special', label: 'Situaciones especiales' },
  { id: 'antidotes', label: 'Antídotos' },
  { id: 'ilcor', label: 'Novedades ILCOR 2026' },
  { id: 'refs', label: 'Referencias' },
];

const CARD = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm';

const KIND: Record<StepKind, { icon: React.ComponentType<{ className?: string }>; box: string; ink: string }> = {
  start: { icon: PlayCircle, box: 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50', ink: 'text-slate-500 dark:text-slate-400' },
  action: { icon: ClipboardList, box: 'border-sky-300 dark:border-sky-500/40 bg-sky-50 dark:bg-sky-500/10', ink: 'text-sky-700 dark:text-sky-300' },
  decision: { icon: HelpCircle, box: 'border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10', ink: 'text-amber-700 dark:text-amber-300' },
  shock: { icon: Zap, box: 'border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10', ink: 'text-rose-700 dark:text-rose-300' },
  drug: { icon: Syringe, box: 'border-violet-300 dark:border-violet-500/40 bg-violet-50 dark:bg-violet-500/10', ink: 'text-violet-700 dark:text-violet-300' },
  alert: { icon: Siren, box: 'border-orange-300 dark:border-orange-500/40 bg-orange-50 dark:bg-orange-500/10', ink: 'text-orange-700 dark:text-orange-300' },
  ok: { icon: CheckCircle2, box: 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10', ink: 'text-emerald-700 dark:text-emerald-300' },
};

const LEGEND: [StepKind, string][] = [
  ['decision', 'Decisión'],
  ['action', 'Acción'],
  ['shock', 'Descarga'],
  ['drug', 'Fármaco'],
  ['alert', 'Alerta'],
  ['ok', 'Resuelto o estable'],
];

const TONE: Record<FlowBranch['tone'], string> = {
  rose: 'bg-rose-600 text-white',
  sky: 'bg-sky-700 text-white',
  amber: 'bg-amber-400 text-amber-950',
  emerald: 'bg-emerald-700 text-white',
  slate: 'bg-slate-600 text-white',
};

const Cites: React.FC<{ ids: RefId[] }> = ({ ids }) => (
  <span className="inline-flex flex-wrap gap-1 align-middle">
    {ids.map((id) => (
      <a
        key={id}
        href={REF_BY_ID[id].url}
        target="_blank"
        rel="noreferrer"
        title={REF_BY_ID[id].text}
        aria-label={`Referencia ${REF_BY_ID[id].n}: ${REF_BY_ID[id].org}`}
        className="clinical-mono rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:underline"
      >
        [{REF_BY_ID[id].n}]
      </a>
    ))}
  </span>
);

const Step: React.FC<{ step: FlowStep }> = ({ step }) => {
  const { icon: Icon, box, ink } = KIND[step.kind];
  return (
    <div className={`rounded-xl border px-3.5 py-3 ${box}`}>
      <div className="flex items-start gap-2.5">
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${ink}`} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-slate-900 dark:text-white">{step.title}</div>
          {step.items && (
            <ul className="mt-1 space-y-0.5 text-[13px] leading-snug text-slate-700 dark:text-slate-300">
              {step.items.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          {step.more && (
            <details className="group mt-2">
              <summary className={`inline-flex cursor-pointer list-none items-center gap-1 text-xs font-semibold ${ink} [&::-webkit-details-marker]:hidden`}>
                <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                Más detalle
              </summary>
              <ul className="mt-1.5 space-y-1.5 text-[13px] leading-snug text-slate-700 dark:text-slate-300">
                {step.more.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </div>
  );
};

const Flow: React.FC<{ steps: FlowItem[] }> = ({ steps }) => (
  <ol>
    {steps.map((s, i) => (
      <li key={i}>
        {i > 0 && <ArrowDown aria-hidden className="mx-auto my-1 h-4 w-4 text-slate-400 dark:text-slate-600" />}
        {'branches' in s ? (
          <div className="grid items-start gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 215px), 1fr))' }}>
            {s.branches.map((b) => (
              <section key={b.label} className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-2">
                <h4 className={`mb-2 rounded-lg px-2.5 py-1.5 text-center text-xs font-bold ${TONE[b.tone]}`}>{b.label}</h4>
                <Flow steps={b.steps} />
              </section>
            ))}
          </div>
        ) : (
          <Step step={s} />
        )}
      </li>
    ))}
  </ol>
);

const Variant: React.FC<{ guide: Guideline; variant: FlowVariant }> = ({ guide, variant }) => (
  <section className={`${CARD} p-4 sm:p-5`}>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{GUIDE_LABEL[guide]}</h3>
      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        Fuentes <Cites ids={variant.refs} />
      </div>
    </div>
    <Flow steps={variant.steps} />
  </section>
);

const Select: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { id: string; label: string }[];
}> = ({ label, value, onChange, options }) => (
  <label className="block min-w-0">
    <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</span>
    <span className="relative block">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none truncate rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2.5 pl-3 pr-9 text-base sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </span>
  </label>
);

const Table: React.FC<{ caption: string; head: string[]; rows: string[][] }> = ({ caption, head, rows }) => (
  <div className={`${CARD} overflow-x-auto`}>
    <table className="w-full min-w-[520px] text-left text-sm">
      <caption className="px-4 py-3 text-left text-sm font-bold text-slate-900 dark:text-white">{caption}</caption>
      <thead>
        <tr className="border-y border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-600 dark:text-slate-300">
          {head.map((h) => (
            <th key={h} scope="col" className="px-4 py-2 font-semibold">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]} className="border-b border-slate-100 dark:border-slate-800/70 last:border-0 align-top">
            <th scope="row" className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white">{r[0]}</th>
            {r.slice(1).map((c, i) => (
              <td key={i} className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const NoteList: React.FC<{ title: string; icon: React.ComponentType<{ className?: string }>; ink: string; items: string[] }> = ({
  title,
  icon: Icon,
  ink,
  items,
}) => (
  <section className={`${CARD} p-4`}>
    <h3 className={`flex items-center gap-2 text-sm font-bold ${ink}`}>
      <Icon className="h-4 w-4" />
      {title}
    </h3>
    <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[13px] leading-snug text-slate-700 dark:text-slate-300 marker:text-slate-400">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  </section>
);

const AlgorithmsView: React.FC = () => {
  const [population, setPopulation] = useState<Population>('adulto');
  const [algorithmId, setAlgorithmId] = useState('adulto-sva');
  const [view, setView] = useState<GuideView>('erc');

  const options = useMemo(() => ALGORITHMS.filter((a) => a.population === population), [population]);
  const algorithm = options.find((a) => a.id === algorithmId) ?? options[0];
  const available = (['erc', 'aha'] as Guideline[]).filter((g) => algorithm.variants[g]);
  const only = available.length === 1 ? available[0] : null;
  const shown = only ? [only] : view === 'both' ? available : [view as Guideline];

  // Al cambiar de población, mantiene el mismo tema si existe
  const changePopulation = (p: Population) => {
    const topic = algorithm.id.split('-')[1];
    const next = ALGORITHMS.filter((a) => a.population === p);
    setPopulation(p);
    setAlgorithmId((next.find((a) => a.id === `${p}-${topic}`) ?? next[0]).id);
  };

  return (
    <div className="space-y-4">
      <div className={`${CARD} grid gap-3 p-4 sm:grid-cols-[1fr_2fr_1fr]`}>
        <Select label="Población" value={population} onChange={(v) => changePopulation(v as Population)} options={POPULATIONS} />
        <Select
          label="Algoritmo"
          value={algorithm.id}
          onChange={setAlgorithmId}
          options={options.map((a) => ({ id: a.id, label: a.title }))}
        />
        <Select
          label="Guía"
          value={only ?? view}
          onChange={(v) => setView(v as GuideView)}
          options={only ? [{ id: only, label: GUIDE_LABEL[only] }] : [
            { id: 'erc', label: 'ERC 2025 (Europa)' },
            { id: 'aha', label: 'AHA 2025 (EE. UU.)' },
            { id: 'both', label: 'Ver las dos' },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-1">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{algorithm.title}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{algorithm.summary}</p>
          {only && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Este tema solo está desarrollado con {GUIDE_LABEL[only]}.</p>
          )}
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400" aria-label="Leyenda">
          {LEGEND.map(([k, label]) => {
            const { icon: Icon, ink } = KIND[k];
            return (
              <li key={k} className="inline-flex items-center gap-1">
                <Icon className={`h-3.5 w-3.5 ${ink}`} />
                {label}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <div key={`${algorithm.id}-${shown.join()}`} className={`grid items-start gap-4 ${shown.length > 1 ? 'md:grid-cols-2' : ''}`}>
            {shown.map((g) => (
              <Variant key={g} guide={g} variant={algorithm.variants[g]!} />
            ))}
          </div>
          {algorithm.doses && (
            <Table
              caption="Dosis, energías y objetivos"
              head={['', 'ERC 2025', 'AHA 2025']}
              rows={algorithm.doses.map((d) => [d.name, d.erc, d.aha])}
            />
          )}
        </div>
        <aside className="space-y-4">
          <NoteList title="Papel de enfermería" icon={Stethoscope} ink="text-emerald-700 dark:text-emerald-300" items={algorithm.nursing} />
          <NoteList title="Errores frecuentes" icon={AlertTriangle} ink="text-rose-700 dark:text-rose-300" items={algorithm.pitfalls} />
          {algorithm.id.endsWith('-sva') && (
            <NoteList title="Causas reversibles (4H y 4T)" icon={ClipboardList} ink="text-sky-700 dark:text-sky-300" items={REVERSIBLE_CAUSES} />
          )}
        </aside>
      </div>
    </div>
  );
};

const SpecialView: React.FC = () => (
  <div className="grid items-start gap-3 md:grid-cols-2">
    {SPECIAL.map((s) => (
      <details key={s.title} className={`${CARD} group`}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-bold text-slate-900 dark:text-white [&::-webkit-details-marker]:hidden">
          {s.title}
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-slate-200 dark:border-slate-800 px-4 py-3">
          <ul className="list-disc space-y-1.5 pl-4 text-sm leading-snug text-slate-700 dark:text-slate-300 marker:text-slate-400">
            {s.items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Fuentes <Cites ids={s.refs} />
          </p>
        </div>
      </details>
    ))}
  </div>
);

const Source: React.FC<{ ids: RefId[]; children?: React.ReactNode }> = ({ ids, children }) => (
  <p className="px-1 text-xs text-slate-500 dark:text-slate-400">
    {children} Fuentes <Cites ids={ids} />
  </p>
);

export const LifeSupportModule: React.FC = () => {
  const [section, setSection] = useState<Section>('algorithms');

  return (
    <div className="space-y-5">
      <header className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <LifeBuoy className="h-3.5 w-3.5" />
          Módulo 5 · Soporte vital
        </span>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white">Algoritmos de soporte vital AHA y ERC</h2>
        <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-400">
          Elige la población y el algoritmo. Puedes ver la guía europea, la americana o las dos a la vez. La AHA y el ERC escriben las guías a partir de la
          evidencia que revisa el ILCOR.
        </p>
      </header>

      <nav aria-label="Apartados de soporte vital" className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSection(s.id)}
            aria-current={section === s.id ? 'true' : undefined}
            className={`shrink-0 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
              section === s.id
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      {section === 'algorithms' && <AlgorithmsView />}

      {section === 'compare' && (
        <div className="space-y-3">
          <Table caption="En qué se diferencian" head={['', 'ERC 2025', 'AHA 2025']} rows={COMPARISON.map((c) => [c.topic, c.erc, c.aha])} />
          <Source ids={['ercExec', 'ercAls', 'ercPls', 'ercNls', 'ahaExec', 'ahaAls', 'ahaPals', 'ahaPost', 'ahaNeo', 'ebook']}>
            Coinciden en lo esencial: 100–120 compresiones por minuto, 5–6 cm en el adulto, pocas pausas y adrenalina precoz si el ritmo no es desfibrilable.
          </Source>
        </div>
      )}

      {section === 'special' && <SpecialView />}

      {section === 'antidotes' && (
        <div className="space-y-3">
          <Table caption="Antídotos en la intoxicación grave (AHA 2025)" head={['Antídoto', 'Indicación', 'Adulto', 'Niño']} rows={ANTIDOTES.map((a) => [a.name, a.use, a.adult, a.child])} />
          <Source ids={['ahaSpecial', 'ebook']}>
            Vía IV o IO salvo que se indique otra. La dosis pediátrica no supera la del adulto. Consulta siempre con toxicología: 91 562 04 20 (España, 24 h).
          </Source>
        </div>
      )}

      {section === 'ilcor' && (
        <div className="space-y-3">
          <p className="px-1 text-sm text-slate-700 dark:text-slate-300">
            El ILCOR resume la evidencia cada año. El consenso de 2026 no cambia los algoritmos: siguen vigentes las guías de 2025.
          </p>
          <dl className={`${CARD} divide-y divide-slate-100 dark:divide-slate-800`}>
            {ILCOR_2026.map((i) => (
              <div key={i.title} className="grid gap-1 px-4 py-3 sm:grid-cols-[240px_1fr] sm:gap-4">
                <dt className="text-sm font-semibold text-slate-900 dark:text-white">{i.title}</dt>
                <dd className="text-sm text-slate-700 dark:text-slate-300">{i.text}</dd>
              </div>
            ))}
          </dl>
          <Source ids={['ilcor2026', 'ebook']} />
        </div>
      )}

      {section === 'refs' && (
        <section className={`${CARD} p-5`}>
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <BookMarked className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Referencias
          </h3>
          <ol className="mt-3 space-y-3">
            {REFERENCES.map((r, i) => (
              <li key={r.id} className="flex gap-3 text-sm text-slate-700 dark:text-slate-300">
                <span className="clinical-mono shrink-0 font-semibold text-emerald-700 dark:text-emerald-300">[{i + 1}]</span>
                <span className="min-w-0">
                  <strong className="text-slate-900 dark:text-white">{r.org}.</strong> {r.text}{' '}
                  <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 break-all font-medium text-emerald-700 dark:text-emerald-300 hover:underline">
                    {r.urlLabel}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Datos bibliográficos de las guías AHA y ERC obtenidos de PubMed. Los textos y esquemas son un resumen docente propio, no una traducción oficial.
          </p>
        </section>
      )}

      <p className="rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
        Material docente. Antes de aplicar una dosis o una energía, comprueba la guía original, el protocolo de tu centro y las instrucciones de tu desfibrilador.
      </p>
    </div>
  );
};
