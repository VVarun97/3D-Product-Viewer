import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const ENVIRONMENT_PRESETS = [
  {
    id: 'studio',
    name: 'Softbox',
    description: 'Clean studio light',
    swatch: 'linear-gradient(135deg, #f8fafc 0%, #cbd5e1 100%)',
    defaultBg: '#eef1f5',
    defaultExposure: 1.0,
    ambient: 0.55,
    directional: 1.65,
    keyColor: 0xffffff,
  },
  {
    id: 'daylight',
    name: 'Daylight',
    description: 'Natural sky dome',
    swatch: 'linear-gradient(135deg, #dbeafe 0%, #93c5fd 100%)',
    defaultBg: '#e8eff7',
    defaultExposure: 1.05,
    ambient: 0.65,
    directional: 1.8,
    keyColor: 0xf0f7ff,
  },
  {
    id: 'sunset',
    name: 'Sunset',
    description: 'Warm rim light',
    swatch: 'linear-gradient(135deg, #fed7aa 0%, #fb923c 100%)',
    defaultBg: '#f3ebe4',
    defaultExposure: 1.0,
    ambient: 0.5,
    directional: 2.0,
    keyColor: 0xffd9b3,
  },
  {
    id: 'showroom',
    name: 'Showroom',
    description: 'Dark gallery',
    swatch: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)',
    defaultBg: '#11161f',
    defaultExposure: 1.15,
    ambient: 0.35,
    directional: 2.2,
    keyColor: 0xf8fbff,
  },
];

/**
 * Generates a procedural HDR-like environment scene (no external CDN dependency)
 * and bakes it through PMREMGenerator for crisp PBR reflections.
 */
export function buildProceduralEnvironment(pmremGenerator, presetId = 'studio') {
  if (presetId === 'studio') {
    const roomEnv = new RoomEnvironment();
    const target = pmremGenerator.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    return target;
  }

  const envScene = new THREE.Scene();
  const makePanel = (color, intensity, pos, rot, size) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    envScene.add(mesh);
  };

  if (presetId === 'sunset') {
    envScene.background = new THREE.Color(0x2d2438);
    makePanel(0xff9a5a, 4.0, [8, 3, 5], [0, -Math.PI / 3, 0], [10, 8]);
    makePanel(0xffcf99, 2.2, [-7, 6, 4], [0.4, Math.PI / 3, 0], [10, 6]);
    makePanel(0x6d7aa8, 1.4, [0, 10, 0], [Math.PI / 2, 0, 0], [18, 18]);
    makePanel(0x4a342e, 0.8, [0, -4, 0], [-Math.PI / 2, 0, 0], [18, 18]);
  } else if (presetId === 'daylight') {
    envScene.background = new THREE.Color(0xc5dcf5);
    makePanel(0xffffff, 3.6, [6, 10, 6], [Math.PI / 3, -Math.PI / 4, 0], [12, 12]);
    makePanel(0xe0f2fe, 2.0, [-8, 5, 2], [0, Math.PI / 2, 0], [14, 10]);
    makePanel(0x93c5fd, 1.5, [0, 9, -8], [0.4, 0, 0], [16, 10]);
    makePanel(0xe2e8f0, 0.9, [0, -5, 0], [-Math.PI / 2, 0, 0], [20, 20]);
  } else {
    // showroom
    envScene.background = new THREE.Color(0x090d14);
    makePanel(0xffffff, 4.8, [0, 9, 2], [Math.PI / 2.2, 0, 0], [10, 2.5]);
    makePanel(0xdbeafe, 2.6, [9, 3, -3], [0, -Math.PI / 2, 0], [2.5, 10]);
    makePanel(0xfde68a, 2.1, [-9, 2.5, 4], [0, Math.PI / 2, 0], [2.5, 9]);
    makePanel(0x1e293b, 0.5, [0, -4, 0], [-Math.PI / 2, 0, 0], [20, 20]);
  }

  const target = pmremGenerator.fromScene(envScene, 0.04);

  envScene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  });

  return target;
}
