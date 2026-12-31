# Atribución de los modelos 3D

**Archivos:** `heart-atlas.glb` y `torso-atlas.glb`

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

- **Origen:** BodyParts3D 4.0, <https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html>
- **Licencia:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Cambios respecto al original

### Corazón

Generado con `tools/build_heart.py`. Se han seleccionado las piezas cardíacas, se han unido, centrado y escalado, se han suavizado los vasos, se ha acortado la vena cava inferior y se han añadido colores por región, el desplazamiento de apertura de las valvas y el tiempo de activación de cada vértice.

**El sistema de conducción no forma parte de BodyParts3D.** Es una reconstrucción didáctica propia: caminos calculados sobre la superficie de las cavidades a partir de referencias anatómicas. Los tiempos de activación y el territorio isquémico también son aproximaciones docentes, no datos clínicos.

### Torso

Generado con `tools/build_torso.py`. El esqueleto es el del atlas, simplificado. La piel se ha remallado sin brazos y con la pared lateral cerrada, porque en el original los brazos tapan la línea axilar: **ese contorno es una reconstrucción didáctica**. Las posiciones de electrodos y parches son propias, calculadas a partir de costillas, esternón y clavículas; no forman parte de BodyParts3D.
