import React, { useMemo, useState } from 'react';
import { ArrowRight, Gamepad2, Search } from 'lucide-react';
import { POISONINGS, POISON_GROUPS, POISON_NOTES, PoisonGroup, Poisoning } from './poisonings';
import { CARD, Cites } from './ui';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const PoisonCard: React.FC<{ p: Poisoning }> = ({ p }) => (
  <article className={`${CARD} flex flex-col p-4`}>
    <h4 className="text-sm font-bold leading-snug text-slate-900 dark:text-white">{p.toxic}</h4>
    <p className="mt-1 flex items-start gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
      <ArrowRight className="mt-0.5 h-4 w-4 shrink-0" />
      {p.antidote}
    </p>
    <p className="mt-2.5 text-sm leading-snug text-slate-600 dark:text-slate-400">{p.clue}</p>
    <dl className="mt-3 space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-3 text-sm leading-snug text-slate-700 dark:text-slate-300">
      {[
        ['Adulto', p.adult],
        ['Niño', p.child],
        ['Vigila', p.watch],
      ].map(([label, text]) => (
        <div key={label} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-2">
          <dt className="text-xs font-semibold leading-5 text-slate-500 dark:text-slate-400">{label}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
    <p className="mt-auto pt-3 text-xs text-slate-500 dark:text-slate-400">
      Fuentes <Cites ids={p.refs} />
    </p>
  </article>
);

export const PoisoningsView: React.FC<{ onPlay: () => void }> = ({ onPlay }) => {
  const [group, setGroup] = useState<PoisonGroup | 'all'>('all');
  const [query, setQuery] = useState('');

  const found = useMemo(() => {
    const q = plain(query.trim());
    return POISONINGS.filter((p) => (group === 'all' || p.group === group) && (!q || plain(`${p.toxic} ${p.antidote} ${p.clue}`).includes(q)));
  }, [group, query]);

  const field =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2.5 text-sm font-semibold text-slate-900 dark:text-white';

  return (
    <div className="space-y-5">
      <div className={`${CARD} grid items-end gap-3 p-4 sm:grid-cols-[1fr_1fr_auto]`}>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Buscar tóxico o antídoto
          <span className="relative mt-1 block">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Por ejemplo, naloxona" className={`${field} pl-9 pr-3`} />
          </span>
        </label>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Grupo
          <select value={group} onChange={(e) => setGroup(e.target.value as PoisonGroup | 'all')} className={`${field} mt-1 px-3`}>
            <option value="all">Todos ({POISONINGS.length})</option>
            {POISON_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>{g.label}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={onPlay} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
          <Gamepad2 className="h-4 w-4" />
          Practicar jugando
        </button>
      </div>

      {found.length === 0 && <p className="px-1 text-sm text-slate-600 dark:text-slate-400">No hay resultados. Prueba con otra palabra o elige «Todos».</p>}

      {POISON_GROUPS.map((g) => {
        const items = found.filter((p) => p.group === g.id);
        return (
          items.length > 0 && (
            <section key={g.id}>
              <h3 className="mb-2 px-1 text-base font-bold text-slate-900 dark:text-white">{g.label}</h3>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {items.map((p) => (
                  <PoisonCard key={p.id} p={p} />
                ))}
              </div>
            </section>
          )
        );
      })}

      <section className="grid gap-3 md:grid-cols-2">
        {POISON_NOTES.map((n) => (
          <div key={n.title} className={`${CARD} p-4`}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm leading-snug text-slate-700 dark:text-slate-300 marker:text-slate-400">
              {n.items.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Fuentes <Cites ids={n.refs} />
            </p>
          </div>
        ))}
      </section>

      <p className="px-1 text-sm text-slate-700 dark:text-slate-300">
        Vía IV salvo que se indique otra. Consulta siempre con el Servicio de Información Toxicológica: 91 562 04 20 (España, 24 h).
      </p>
    </div>
  );
};
