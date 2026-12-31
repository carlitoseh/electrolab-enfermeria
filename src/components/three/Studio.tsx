import React, { useEffect } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Iluminación de estudio generada en local (sin descargar ningún HDR). */
export const StudioLight: React.FC = () => {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return (
    <>
      <directionalLight position={[2.5, 4, 5]} intensity={1.35} color="#fff4e8" />
      <directionalLight position={[-4, 1.5, -4]} intensity={0.9} color="#a9c8ff" />
      <directionalLight position={[-3, -1, 3]} intensity={0.3} color="#ffd9d2" />
    </>
  );
};

/** Si falla WebGL o la descarga del modelo, muestra un aviso en vez de romper el módulo. */
export class SceneBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-300">
        No se ha podido cargar el modelo 3D. Comprueba la conexión y que el navegador tenga WebGL activado, y recarga la página.
      </div>
    );
  }
}
