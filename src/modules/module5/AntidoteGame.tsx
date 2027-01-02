import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eye, RotateCcw, Timer, XCircle } from 'lucide-react';
import { POISONINGS, Poisoning } from './poisonings';
import { CARD } from './ui';

type Prompt = 'toxic' | 'case';
type Side = 'left' | 'right';

interface Round {
  left: Poisoning[];
  right: Poisoning[];
}

const SIZES = [5, 8];

const shuffle = <T,>(list: T[]): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Primero las que hay que repasar, luego las que aún no han salido. Nunca junta dos con la misma respuesta válida. */
const buildRound = (size: number, seen: Set<string>, review: Set<string>): Round => {
  const rank = (p: Poisoning) => (review.has(p.id) ? 0 : seen.has(p.id) ? 2 : 1);
  const queue = shuffle(POISONINGS).sort((a, b) => rank(a) - rank(b));
  const picked: Poisoning[] = [];
  for (const p of queue) {
    if (picked.length === size) break;
    if (!p.clash || !picked.some((q) => q.clash === p.clash)) picked.push(p);
  }
  return { left: shuffle(picked), right: shuffle(picked) };
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export const AntidoteGame: React.FC = () => {
  const [prompt, setPrompt] = useState<Prompt>('toxic');
  const [size, setSize] = useState(SIZES[0]);
  const [round, setRound] = useState<Round>(() => buildRound(SIZES[0], new Set(), new Set()));
  const [selected, setSelected] = useState<{ side: Side; id: string } | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<{ left: string; right: string } | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const seen = useRef<Set<string>>(new Set());
  const result = useRef<HTMLDivElement>(null);

  const total = round.left.length;
  const done = matched.length === total;
  const lastPair = round.left.find((p) => p.id === last);
  const wrongPair = wrong && round.left.find((p) => p.id === wrong.left);

  useEffect(() => {
    if (done) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [done, round]);

  useEffect(() => {
    if (done) result.current?.scrollIntoView({ block: 'nearest' });
  }, [done]);

  const start = (nextSize = size, review: Set<string> = new Set()) => {
    round.left.forEach((p) => seen.current.add(p.id));
    if (seen.current.size === POISONINGS.length) seen.current = new Set();
    setRound(buildRound(nextSize, seen.current, review));
    setSelected(null);
    setMatched([]);
    setMissed(new Set());
    setWrong(null);
    setLast(null);
    setSeconds(0);
  };

  const pick = (side: Side, id: string) => {
    setWrong(null);
    if (!selected || selected.side === side) {
      setSelected(selected?.id === id ? null : { side, id });
      return;
    }
    const left = side === 'left' ? id : selected.id;
    const right = side === 'right' ? id : selected.id;
    setSelected(null);
    if (left === right) {
      setMatched((m) => [...m, left]);
      setLast(left);
    } else {
      setMissed((m) => new Set(m).add(left));
      setWrong({ left, right });
      setLast(null);
    }
  };

  const reveal = () => {
    const rest = round.left.filter((p) => !matched.includes(p.id)).map((p) => p.id);
    setMissed((m) => new Set([...m, ...rest]));
    setMatched((m) => [...m, ...rest]);
    setSelected(null);
    setWrong(null);
    setLast(null);
  };

  const tile = (side: Side, p: Poisoning) => {
    const order = matched.indexOf(p.id);
    const isMatched = order >= 0;
    const isSelected = selected?.side === side && selected.id === p.id;
    const isWrong = wrong?.[side] === p.id;
    const look = isMatched
      ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
      : isSelected
        ? 'border-sky-600 dark:border-sky-400 bg-sky-50 dark:bg-sky-500/15 text-sky-900 dark:text-sky-100 ring-2 ring-sky-600/30 dark:ring-sky-400/40'
        : isWrong
          ? 'border-rose-400 dark:border-rose-500/60 bg-rose-50 dark:bg-rose-500/10 text-rose-900 dark:text-rose-200'
          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800';
    return (
      <li key={p.id}>
        <button
          type="button"
          disabled={isMatched}
          aria-pressed={isSelected}
          onClick={() => pick(side, p.id)}
          className={`flex min-h-14 w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] leading-snug transition-colors sm:text-sm ${
            side === 'left' && prompt === 'case' ? 'font-medium' : 'font-semibold'
          } ${look}`}
        >
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{side === 'right' ? p.antidote : prompt === 'toxic' ? p.toxic : p.clue}</span>
          {isMatched && (
            <span aria-label={`Pareja ${order + 1}`} className="clinical-mono flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-[11px] font-bold text-white">
              {order + 1}
            </span>
          )}
        </button>
      </li>
    );
  };

  const choice = (active: boolean) =>
    `rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
      active ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
    }`;

  const primary = 'inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800';
  const secondary =
    'inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';

  return (
    <div className="space-y-4">
      <div className={`${CARD} flex flex-wrap items-center gap-x-5 gap-y-3 p-4`}>
        <div role="group" aria-label="Qué se muestra" className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
          <button type="button" aria-pressed={prompt === 'toxic'} onClick={() => { setPrompt('toxic'); start(); }} className={choice(prompt === 'toxic')}>Tóxico</button>
          <button type="button" aria-pressed={prompt === 'case'} onClick={() => { setPrompt('case'); start(); }} className={choice(prompt === 'case')}>Caso clínico</button>
        </div>
        <div role="group" aria-label="Número de parejas" className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
          {SIZES.map((n) => (
            <button key={n} type="button" aria-pressed={size === n} onClick={() => { setSize(n); start(n); }} className={choice(size === n)}>{n} parejas</button>
          ))}
        </div>
        <p className="ml-auto flex items-center gap-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
          <span>{matched.length} de {total}</span>
          <span className="clinical-mono inline-flex items-center gap-1.5"><Timer className="h-4 w-4 text-slate-500" />{clock(seconds)}</span>
        </p>
      </div>

      <p className="px-1 text-sm text-slate-700 dark:text-slate-300">
        Toca {prompt === 'toxic' ? 'un tóxico' : 'un caso'} y después su antídoto. También puedes empezar por el antídoto.
      </p>

      <div className={`grid gap-2.5 sm:gap-5 ${prompt === 'case' ? 'grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]' : 'grid-cols-2'}`}>
        <ul aria-label={prompt === 'toxic' ? 'Tóxicos' : 'Casos clínicos'} className="space-y-2">{round.left.map((p) => tile('left', p))}</ul>
        <ul aria-label="Antídotos" className="space-y-2">{round.right.map((p) => tile('right', p))}</ul>
      </div>

      <div ref={result} aria-live="polite" className={done ? 'scroll-mt-28' : 'sticky bottom-3 z-10 rounded-xl bg-white dark:bg-slate-950 shadow-lg'}>
        {wrong && wrongPair && (
          <div className="flex gap-2.5 rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-sm text-rose-900 dark:text-rose-200">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p><strong>No es esa pareja.</strong> Pista: {prompt === 'toxic' ? wrongPair.clue : `el tóxico es ${wrongPair.toxic}.`}</p>
          </div>
        )}
        {lastPair && !done && (
          <div className="flex gap-2.5 rounded-xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <p><strong>{lastPair.toxic}: {lastPair.antidote}.</strong> Adulto: {lastPair.adult}. {lastPair.watch}</p>
          </div>
        )}
        {done && (
          <section className={`${CARD} p-5`}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {total - missed.size} de {total} a la primera, en {clock(seconds)}
            </h3>
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {round.left.map((p) => (
                <li key={p.id} className="flex gap-2.5 py-2.5 text-sm leading-snug text-slate-700 dark:text-slate-300">
                  {missed.has(p.id) ? (
                    <XCircle aria-label="Para repasar" className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  ) : (
                    <CheckCircle2 aria-label="A la primera" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <span className="min-w-0"><strong className="text-slate-900 dark:text-white">{p.toxic}: {p.antidote}.</strong> {p.watch}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {done ? (
          <>
            <button type="button" onClick={() => start()} className={primary}><RotateCcw className="h-4 w-4" />Otra ronda</button>
            {missed.size > 0 && <button type="button" onClick={() => start(size, missed)} className={secondary}>Repetir las falladas</button>}
          </>
        ) : (
          <>
            <button type="button" onClick={reveal} className={secondary}><Eye className="h-4 w-4" />Ver la solución</button>
            <button type="button" onClick={() => start()} className={secondary}><RotateCcw className="h-4 w-4" />Cambiar de ronda</button>
          </>
        )}
      </div>
    </div>
  );
};
