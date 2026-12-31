import React, { useEffect, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { SystematicReadingModule } from './modules/module1/SystematicReadingModule';
import { ElectrodePlacementModule } from './modules/module2/ElectrodePlacementModule';
import { RhythmSimulatorModule } from './modules/module3/RhythmSimulatorModule';
import { AnatomyLab3DModule } from './modules/module4/AnatomyLab3DModule';
import { ModuleId } from './types/ecg';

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
      {activeModule === 'anatomy3d' && <AnatomyLab3DModule />}
    </AppShell>
  );
};

export default App;
