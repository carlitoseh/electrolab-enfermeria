import React, { useEffect, useRef } from 'react';
import {
  Activity,
  BookOpen,
  UserCheck,
  HeartPulse,
  Box,
  LifeBuoy,
  Sun,
  Moon,
  ShieldCheck,
} from 'lucide-react';
import { ModuleId } from '../../types/ecg';

interface AppShellProps {
  activeModule: ModuleId;
  onSelectModule: (m: ModuleId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: ModuleId;
  badge: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'systematic',
    badge: 'M1',
    title: 'Sistemática ECG',
    subtitle: '7 pasos + Caliper',
    icon: BookOpen,
  },
  {
    id: 'electrodes',
    badge: 'M2',
    title: 'Electrodos y Parches',
    subtitle: '12 derivaciones + DESA',
    icon: UserCheck,
  },
  {
    id: 'simulator',
    badge: 'M3',
    title: 'Simulador Clínico',
    subtitle: '58 ritmos + Quiz',
    icon: HeartPulse,
  },
  {
    id: 'anatomy3d',
    badge: 'M4',
    title: 'Laboratorio 3D',
    subtitle: 'Corazón 360° + Conducción',
    icon: Box,
  },
  {
    id: 'lifesupport',
    badge: 'M5',
    title: 'Soporte Vital',
    subtitle: 'AHA, ERC e ILCOR',
    icon: LifeBuoy,
  },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeModule,
  onSelectModule,
  isDark,
  onToggleTheme,
  children,
}) => {
  const mobileNavRef = useRef<HTMLDivElement>(null);

  // En móvil, mantiene a la vista la pestaña del módulo abierto
  useEffect(() => {
    const nav = mobileNavRef.current;
    const tab = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && tab) nav.scrollTo({ left: tab.offsetLeft - nav.offsetLeft - 16, behavior: 'smooth' });
  }, [activeModule]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      {/* Top Clinical Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/90 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto max-w-[1520px] px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Brand */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20">
                <Activity className="h-5 w-5" />
              </div>
              <div className="truncate">
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
                    ElectroLab <span className="text-emerald-600 dark:text-emerald-400">Enfermería</span>
                  </h1>
                  <span className="hidden 2xl:inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <ShieldCheck className="h-3 w-3" />
                    Guías 2025
                  </span>
                </div>
                <p className="hidden sm:block xl:hidden 2xl:block text-xs text-slate-500 dark:text-slate-400 truncate">
                  Entrenamiento en Electrocardiografía Clínica, Fisiopatología 3D y Soporte Vital
                </p>
              </div>
            </div>

            {/* Desktop Module Tabs */}
            <nav className="hidden xl:flex items-center gap-1 rounded-xl bg-slate-100/90 dark:bg-slate-900/90 p-1 border border-slate-200 dark:border-slate-800">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectModule(item.id)}
                  aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left transition-all ${
                      active
                        ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-sm ring-1 ring-slate-200 dark:ring-emerald-500/30'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-500' : ''}`} />
                    <div className="leading-tight">
                      <div className="whitespace-nowrap text-xs font-semibold">{item.title}</div>
                      <div className="hidden 2xl:block whitespace-nowrap text-[10px] opacity-75">{item.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleTheme}
                title={isDark ? 'Cambiar a modo claro (teoría)' : 'Cambiar a modo oscuro (monitor)'}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
              >
                {isDark ? (
                  <>
                    <Sun className="h-4 w-4 text-amber-400" />
                    <span className="hidden sm:inline">Modo Claro</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4 text-indigo-500" />
                    <span className="hidden sm:inline">Modo Oscuro</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Module Selector */}
          <div ref={mobileNavRef} className="flex xl:hidden gap-1.5 overflow-x-auto pb-2.5 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectModule(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.badge}: {item.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-[1520px] px-4 sm:px-6 py-5">
        {children}
      </main>
    </div>
  );
};
