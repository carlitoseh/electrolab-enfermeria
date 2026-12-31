import React, { lazy, Suspense, useEffect, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { SystematicReadingModule } from './modules/module1/SystematicReadingModule';
import { ElectrodePlacementModule } from './modules/module2/ElectrodePlacementModule';
import { RhythmSimulatorModule } from './modules/module3/RhythmSimulatorModule';
import { ModuleId } from './types/ecg';

// Three.js solo se descarga al abrir el laboratorio 3D
const AnatomyLab3DModule = lazy(() =>
  import('./modules/module4/AnatomyLab3DModule').then((m) => ({ default: m.AnatomyLab3DModule }))
);

export const App: React.FC = () => {
  const [activeModule, setActiveModule] = useState<ModuleId>('systematic');
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Default to dark mode when entering simulator or 3D lab for clinical monitor contrast
  const handleSelectModule = (mod: ModuleId) => {
    setActiveModule(mod);
    if (mod === 'simulator' || mod === 'anatomy3d') {
      setIsDark(true);
    }
  };

  return (
    <AppShell
      activeModule={activeModule}
      onSelectModule={handleSelectModule}
      isDark={isDark}
      onToggleTheme={() => setIsDark((d) => !d)}
    >
      {activeModule === 'systematic' && <SystematicReadingModule />}
      {activeModule === 'electrodes' && <ElectrodePlacementModule />}
      {activeModule === 'simulator' && <RhythmSimulatorModule />}
      {activeModule === 'anatomy3d' && (
        <Suspense
          fallback={<p className="py-24 text-center text-sm text-slate-500 dark:text-slate-400">Cargando el corazón 3D…</p>}
        >
          <AnatomyLab3DModule />
        </Suspense>
      )}
    </AppShell>
  );
};

export default App;
