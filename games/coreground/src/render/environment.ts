// Ciel nocturne et carte d'environnement pour les reflets (peinture, vitres).

import * as THREE from 'three';

/** Ciel nocturne : dégradé avec halo orangé de la ville à l'horizon. */
export function buildSky(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color('#03040b') },
      mid: { value: new THREE.Color('#15183a') },
      horizon: { value: new THREE.Color('#3b2440') },
    },
    vertexShader: /* glsl */ `varying vec3 vDir;
      void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.18, h));
        c = mix(c, top, smoothstep(0.18, 0.7, h));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), mat);
  sky.renderOrder = -1;
  return sky;
}

/** Carte d'environnement nocturne pour les reflets (peinture, vitres). */
export function buildNightEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const env = new THREE.Scene();
  env.background = new THREE.Color('#05060c');
  const panel = (color: string, intensity: number, x: number, y: number, z: number, w: number, h: number) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
  };
  // Ciel nocturne bleuté et halo de la ville.
  panel('#1c2440', 1.0, 0, 30, 0.01, 80, 80);
  panel('#2a3352', 0.9, 0, -6, 0.01, 40, 40);
  // Bandes lumineuses en hauteur : reflets allongés sur la peinture.
  panel('#dfe8ff', 3.2, 0, 10, 3, 18, 0.5);
  panel('#dfe8ff', 2.4, 0, 10, -5, 18, 0.4);
  // Néons et lampadaires à l'horizon.
  panel('#ff3d7f', 2.6, 12, 2.5, 5, 6, 1.6);
  panel('#38e8ff', 2.4, -11, 3, -6, 7, 1.6);
  panel('#9d6bff', 1.8, 5, 2, -12, 6, 2.5);
  panel('#ffb15c', 2.2, -6, 4, 10, 4, 2);
  panel('#ffb15c', 2.2, 9, 4, -9, 4, 2);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.04).texture;
  pmrem.dispose();
  return tex;
}
