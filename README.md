# ElectroLab Enfermería

Aplicación web educativa interactiva de alto nivel para estudiantes de Enfermería centrada en el dominio de la electrocardiografía clínica, la colocación de electrodos y parches, la fisiopatología cardíaca 3D y la actuación en urgencias basada en las guías de 2025 (**ERC** y **AHA**).

## Stack Tecnológico
- **Frontend:** React 18 + Vite + TypeScript + Tailwind CSS v4 + Lucide React
- **Motor ECG (60 FPS):** HTML5 Canvas (`src/engine/ecgEngine.ts` + `src/components/ecg/ECGCanvas.tsx`) con barrido continuo tipo monitor hospitalario, modo papel milimetrado estándar (25/50 mm/s, 10 mm/mV) y compás/caliper digital arrastrable.
- **Motor 3D (WebGL):** Three.js + `@react-three/fiber` + `@react-three/drei` con soporte de `ClippingPlanes` para disección interactiva en tiempo real.

## Módulos Integrados
1. **Módulo 1 — Sistemática de Lectura del ECG (`src/modules/module1/SystematicReadingModule.tsx`):** 7 pasos clínicos sincronizados sobre el trazado con calculadoras de FC (300/1500/6 s), eje eléctrico DI–aVF, QTc (Bazett) y compás digital arrastrable.
2. **Módulo 2 — Colocación de Electrodos y Parches (`src/modules/module2/ElectrodePlacementModule.tsx`):** Torso 3D giratorio de BodyParts3D con esqueleto y corazón visibles, referencias óseas (Ángulo de Louis, 4.º y 5.º EIC, líneas LMC/LAA/LAM), práctica de 12 derivaciones (código IEC europeo), derivaciones derechas (V3R–V6R) y posteriores (V7–V9) y parches de desfibrilación/marcapasos (Anterolateral y Anteroposterior) con corrección inmediata en centímetros sobre la piel y alertas de errores clínicos.
3. **Módulo 3 — Simulador Clínico de Ritmos (`src/modules/module3/RhythmSimulatorModule.tsx` + `src/data/rhythmsDatabase.ts`):** 58 escenarios clínicos completos (desfibrilables, no desfibrilables, sinusales/bradiarritmias, taquiarritmias supraventriculares, bloqueos AV/rama, ventriculares/marcapasos e isquemia/electrolitos) con Modo Estudio y Modo Evaluación (Quiz Clínico ERC de 3 decisiones).
4. **Módulo 4 — Laboratorio 3D (`src/modules/module4/`):** corazón anatómico de BodyParts3D con cámaras, septo, valvas, papilares, coronarias y grandes vasos por separado. Cinco vistas (cuatro cámaras, conducción, anterior, posterior y válvulas), corte ajustable, onda de despolarización sobre el miocardio sincronizada latido a latido con el ECG, fichas de cada estructura con su correlación electrocardiográfica y 6 patologías.
5. **Módulo 5 — Soporte Vital (`src/modules/module5/`):** algoritmos ERC 2025 y AHA 2025 por población (adulto, pediátrica y neonatal), comparación entre guías, situaciones especiales, intoxicaciones y antídotos, juego para relacionarlos, novedades ILCOR 2026 y referencias con DOI.

## Fuentes clínicas
Guías ERC 2025, AHA 2025 y consenso ILCOR 2026. La lista completa, con DOI, está en `src/modules/module5/references.ts`. Como fuente secundaria: Plaza Moreno E. *Ebook Soporte vital cardiovascular básico y avanzado* (Urgencias y Emergencias, 2026). Los textos y esquemas son resúmenes propios.

## Modelos 3D
BodyParts3D, © The Database Center for Life Science, CC BY 4.0. Detalles y cambios en [`public/models/ATTRIBUTION.md`](public/models/ATTRIBUTION.md). El sistema de conducción y el contorno sin brazos del torso son reconstrucciones didácticas.

Para regenerar los modelos hacen falta los `.obj` de BodyParts3D 4.0 sueltos en una carpeta, además de `numpy` y `scipy`:
```bash
python tools/build_heart.py <carpeta-obj-corazon>
python tools/build_torso.py <carpeta-obj-torso> <carpeta-obj-corazon>
```

## Publicación
`.github/workflows/deploy.yml` compila y publica en GitHub Pages con cada `push` a `main`.

## Aviso
Material docente. No es un producto sanitario ni sustituye los protocolos de tu centro.

## Ejecución Local
> **Nota sobre Google Drive Streaming en Windows:** `npm install` extrae miles de archivos pequeños que el sistema de archivos virtual de Google Drive Streaming no maneja de forma óptima. Para desarrollo local con `npm run dev`, se recomienda copiar la carpeta del proyecto a una ruta local NTFS (por ejemplo `C:\Proyectos\electrolab-enfermeria`) o servir directamente la carpeta ya compilada `dist/`.

```bash
npm install
npm run dev
```

Compilación de producción:
```bash
npm run build
npm run preview
```
