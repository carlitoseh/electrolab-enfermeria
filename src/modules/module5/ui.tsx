import React from 'react';
import { REF_BY_ID } from './references';
import { RefId } from './types';

export const CARD = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm';

export const Cites: React.FC<{ ids: RefId[] }> = ({ ids }) => (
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
