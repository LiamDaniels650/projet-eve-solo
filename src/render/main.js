import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// 1. Scène, Caméra et Moteur de rendu
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  4000
);
camera.position.set(0, 45, 95);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

// 2. Contrôles tactiles (Caméra orbitale à la EVE Online)
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 15;
controls.maxDistance = 400;

// 3. Lumières (Ambiance spatiale + Soleil)
const ambientLight = new THREE.AmbientLight(0x334155, 1.4);
scene.add(ambientLight);

const sunLight = new THREE.PointLight(0xfff1d6, 3.5, 1000, 0.4);
sunLight.position.set(0, 0, 0);
scene.add(sunLight);

// 4. Fond étoilé (1500 étoiles)
const starGeo = new THREE.BufferGeometry();
const starCount = 1500;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount * 3; i++) {
  starPositions[i] = (Math.random() - 0.5) * 2000;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.5 });
scene.add(new THREE.Points(starGeo, starMat));

// 5. Le Soleil
const sunGeo = new THREE.SphereGeometry(12, 32, 32);
const sunMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
const sun = new THREE.Mesh(sunGeo, sunMat);
scene.add(sun);

// 6. Station Spatiale (Cylindre central + Anneau)
const stationGroup = new THREE.Group();
const coreGeo = new THREE.CylinderGeometry(2, 2, 10, 12);
const stationMat = new THREE.MeshStandardMaterial({
  color: 0x94a3b8,
  metalness: 0.7,
  roughness: 0.3
});
const core = new THREE.Mesh(coreGeo, stationMat);
stationGroup.add(core);

const ringGeo = new THREE.TorusGeometry(6, 0.8, 12, 32);
const ring = new THREE.Mesh(ringGeo, stationMat);
ring.rotation.x = Math.PI / 2;
stationGroup.add(ring);

stationGroup.position.set(45, 5, 25);
scene.add(stationGroup);

// 7. Ceinture d'astéroïdes (120 rochers en orbite)
const asteroidGroup = new THREE.Group();
const rockGeo = new THREE.DodecahedronGeometry(1.2, 0);
const rockMat = new THREE.MeshStandardMaterial({
  color: 0x64748b,
  roughness: 0.9,
  metalness: 0.1
});

for (let i = 0; i < 120; i++) {
  const rock = new THREE.Mesh(rockGeo, rockMat);
  const angle = Math.random() * Math.PI * 2;
  const radius = 65 + Math.random() * 25;
  rock.position.set(
    Math.cos(angle) * radius,
    (Math.random() - 0.5) * 8,
    Math.sin(angle) * radius
  );
  const scale = 0.5 + Math.random() * 1.8;
  rock.scale.set(scale, scale, scale);
  rock.rotation.set(Math.random() * 3, Math.random() * 3, 0);
  asteroidGroup.add(rock);
}
scene.add(asteroidGroup);

// 8. Adaptation si tu tournes ton iPhone en paysage
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 9. Boucle d'animation (60 images par seconde)
function animate() {
  requestAnimationFrame(animate);
  stationGroup.rotation.y += 0.004;
  asteroidGroup.rotation.y += 0.0005;
  controls.update();
  renderer.render(scene, camera);
}

animate();
