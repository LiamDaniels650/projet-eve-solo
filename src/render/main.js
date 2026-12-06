import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PlayerShip } from '../sim/ship.js';

// 1. Scène, Caméra et Moteur de rendu
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 4000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

// 2. Simulation du vaisseau joueur
const player = new PlayerShip();
camera.position.set(player.x + 15, player.y + 12, player.z + 24);

// Contrôles tactiles centrés sur le vaisseau
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 8;
controls.maxDistance = 300;
controls.target.set(player.x, player.y, player.z);

// 3. Lumières
scene.add(new THREE.AmbientLight(0x334155, 1.6));
const sunLight = new THREE.PointLight(0xfff1d6, 3.5, 1000, 0.4);
scene.add(sunLight);

// 4. Fond étoilé
const starGeo = new THREE.BufferGeometry();
const starPositions = new Float32Array(1500 * 3);
for (let i = 0; i < starPositions.length; i++) {
  starPositions[i] = (Math.random() - 0.5) * 2000;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.5 })));

// Liste des objets ciblables
const targets = [];

function registerTarget(id, name, type, mesh, radius) {
  mesh.traverse((child) => {
    if (child.isMesh) child.userData.targetId = id;
  });
  targets.push({ id, name, type, mesh, radius });
}

// 5. Le Soleil
const sun = new THREE.Mesh(
  new THREE.SphereGeometry(12, 32, 32),
  new THREE.MeshBasicMaterial({ color: 0xffd166 })
);
scene.add(sun);
registerTarget('sun', 'Aurelia (Étoile)', 'Étoile Classe G', sun, 14);

// 6. Station Spatiale
const stationGroup = new THREE.Group();
const stationMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
stationGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 10, 12), stationMat));
const ring = new THREE.Mesh(new THREE.TorusGeometry(6, 0.8, 12, 32), stationMat);
ring.rotation.x = Math.PI / 2;
stationGroup.add(ring);
stationGroup.position.set(45, 5, 25);
scene.add(stationGroup);
registerTarget('station-1', 'Station Citadelle', 'Station Commerciale', stationGroup, 9);

// 7. Ceinture d'astéroïdes
const asteroidGroup = new THREE.Group();
const rockGeo = new THREE.DodecahedronGeometry(1.2, 0);
const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, metalness: 0.1 });

for (let i = 0; i < 90; i++) {
  const rock = new THREE.Mesh(rockGeo, rockMat);
  const angle = Math.random() * Math.PI * 2;
  const radius = 65 + Math.random() * 25;
  rock.position.set(Math.cos(angle) * radius, (Math.random() - 0.5) * 8, Math.sin(angle) * radius);
  const scale = 0.6 + Math.random() * 1.6;
  rock.scale.set(scale, scale, scale);
  rock.rotation.set(Math.random() * 3, Math.random() * 3, 0);
  asteroidGroup.add(rock);

  // On rend les 8 plus gros astéroïdes ciblables sur le radar
  if (i < 8) {
    registerTarget(`ast-${i + 1}`, `Astéroïde Veldspar #${i + 1}`, 'Astéroïde (Minerai)', rock, scale * 1.5);
  }
}
scene.add(asteroidGroup);

// 8. Ton Vaisseau (Frégate légère en 3D)
const shipMesh = new THREE.Group();
const hullMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.3 });
const accentMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 });

// Nez du vaisseau (orienté vers +Z)
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.6, 6), hullMat);
nose.rotation.x = Math.PI / 2;
shipMesh.add(nose);

// Ailes latérales
const wings = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 1.2), hullMat);
wings.position.set(0, 0, -0.5);
shipMesh.add(wings);

// Réacteur lumineux à l'arrière
const engine = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), accentMat);
engine.position.set(0, 0, -1.8);
shipMesh.add(engine);

shipMesh.position.set(player.x, player.y, player.z);
scene.add(shipMesh);

// 9. Réticule 3D autour de la cible sélectionnée
const reticleGeo = new THREE.RingGeometry(1.15, 1.32, 32);
const reticleMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
const reticle = new THREE.Mesh(reticleGeo, reticleMat);
reticle.visible = false;
scene.add(reticle);

// 10. Connexion à l'interface (HUD)
const ui = {
  btnRadar: document.getElementById('btn-radar'),
  radarPanel: document.getElementById('radar-panel'),
  radarList: document.getElementById('radar-list'),
  targetCard: document.getElementById('target-card'),
  targetName: document.getElementById('target-name'),
  targetDist: document.getElementById('target-dist'),
  targetType: document.getElementById('target-type'),
  lockBarWrap: document.getElementById('lock-bar-wrap'),
  lockBarFill: document.getElementById('lock-bar-fill'),
  lockStatus: document.getElementById('lock-status'),
  orderLabel: document.getElementById('order-label'),
  speedLabel: document.getElementById('speed-label'),
  btnApproach: document.getElementById('btn-approach'),
  btnOrbit: document.getElementById('btn-orbit'),
  btnLock: document.getElementById('btn-lock'),
  btnStop: document.getElementById('btn-stop')
};

function getSelectedTarget() {
  return targets.find((t) => t.id === player.selectedId) || null;
}

function selectTargetById(id) {
  player.selectTarget(id);
  ui.btnApproach.disabled = !id;
  ui.btnOrbit.disabled = !id;
  ui.btnLock.disabled = !id;
  renderRadarList();
}

ui.btnRadar.addEventListener('click', () => {
  ui.radarPanel.classList.toggle('hidden');
  renderRadarList();
});

ui.btnApproach.addEventListener('click', () => player.setOrder('APPROACH'));
ui.btnOrbit.addEventListener('click', () => player.setOrder('ORBIT'));
ui.btnLock.addEventListener('click', () => player.toggleLock());
ui.btnStop.addEventListener('click', () => player.setOrder('IDLE'));

// Sélection au doigt directement dans l'espace 3D
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downX = 0;
let downY = 0;

renderer.domElement.addEventListener('pointerdown', (e) => {
  downX = e.clientX;
  downY = e.clientY;
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
  if (moveDist > 10) return; // L'utilisateur tournait la caméra, pas un clic

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const meshes = targets.map((t) => t.mesh);
  const hits = raycaster.intersectObjects(meshes, true);
  if (hits.length > 0) {
    const id = hits[0].object.userData.targetId;
    if (id) selectTargetById(id);
  }
});

// Remplissage du panneau Radar
const tempVec = new THREE.Vector3();
function renderRadarList() {
  if (ui.radarPanel.classList.contains('hidden')) return;
  ui.radarList.innerHTML = '';

  const sorted = targets
    .map((t) => {
      t.mesh.getWorldPosition(tempVec);
      const d = Math.hypot(tempVec.x - player.x, tempVec.y - player.y, tempVec.z - player.z);
      return { t, dist: d };
    })
    .sort((a, b) => a.dist - b.dist);

  for (const item of sorted) {
    const row = document.createElement('div');
    row.className = 'radar-item' + (item.t.id === player.selectedId ? ' selected' : '');
    row.innerHTML = `<span>${item.t.name}</span><span class="radar-dist">${Math.round(item.dist * 10)} m</span>`;
    row.addEventListener('click', () => {
      selectTargetById(item.t.id);
      ui.radarPanel.classList.add('hidden');
    });
    ui.radarList.appendChild(row);
  }
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 11. Boucle principale (60 FPS)
const clock = new THREE.Clock();
const targetWorldPos = new THREE.Vector3();
const lookTarget = new THREE.Vector3();
let uiTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);

  // Animation de l'environnement
  stationGroup.rotation.y += 0.004;
  asteroidGroup.rotation.y += 0.0004;

  // Position de la cible active
  const currentTarget = getSelectedTarget();
  let tPos = null;
  if (currentTarget) {
    currentTarget.mesh.getWorldPosition(targetWorldPos);
    tPos = { x: targetWorldPos.x, y: targetWorldPos.y, z: targetWorldPos.z };
  }

  // Sauvegarde position avant mouvement pour que la caméra suive le vaisseau
  const prevX = player.x;
  const prevY = player.y;
  const prevZ = player.z;

  // Mise à jour de la simulation
  player.update(dt, tPos, currentTarget ? currentTarget.radius : 5);

  const dx = player.x - prevX;
  const dy = player.y - prevY;
  const dz = player.z - prevZ;

  // Déplacement du vaisseau 3D et de la caméra orbitale
  shipMesh.position.set(player.x, player.y, player.z);
  camera.position.x += dx;
  camera.position.y += dy;
  camera.position.z += dz;
  controls.target.set(player.x, player.y, player.z);

  // Orientation du vaisseau dans le sens du mouvement
  if (player.speed > 0.3) {
    lookTarget.set(player.x + player.vx, player.y + player.vy, player.z + player.vz);
    shipMesh.lookAt(lookTarget);
  }

  // Mise à jour du réticule 3D sur la cible
  if (currentTarget) {
    reticle.visible = true;
    reticle.position.copy(targetWorldPos);
    reticle.scale.setScalar(currentTarget.radius);
    reticle.lookAt(camera.position);

    if (player.lockState === 'LOCKED') reticleMat.color.setHex(0xef4444);
    else if (player.lockState === 'LOCKING') reticleMat.color.setHex(0xf59e0b);
    else reticleMat.color.setHex(0x38bdf8);
  } else {
    reticle.visible = false;
  }

  // Mise à jour de l'interface (10 fois par seconde pour économiser la batterie)
  uiTimer += dt;
  if (uiTimer >= 0.1) {
    uiTimer = 0;

    const orderNames = { IDLE: 'EN ATTENTE', APPROACH: 'APPROCHE', ORBIT: 'EN ORBITE' };
    ui.orderLabel.textContent = orderNames[player.order];
    ui.speedLabel.textContent = `${Math.round(player.speed * 18)} m/s`;

    ui.btnApproach.classList.toggle('active', player.order === 'APPROACH');
    ui.btnOrbit.classList.toggle('active', player.order === 'ORBIT');
    ui.btnLock.classList.toggle('active', player.lockState !== 'NONE');
    ui.btnLock.textContent = player.lockState === 'LOCKED' ? 'Déverr.' : 'Verrouiller';

    if (currentTarget) {
      ui.targetCard.classList.remove('hidden');
      const dist = Math.hypot(tPos.x - player.x, tPos.y - player.y, tPos.z - player.z);
      ui.targetName.textContent = currentTarget.name;
      ui.targetType.textContent = currentTarget.type;
      ui.targetDist.textContent = `${(dist / 10).toFixed(1)} km`;

      if (player.lockState === 'LOCKING') {
        ui.lockBarWrap.classList.remove('hidden');
        ui.lockBarFill.style.width = `${Math.round(player.lockProgress * 100)}%`;
        ui.lockStatus.textContent = 'VERROUILLAGE...';
        ui.lockStatus.className = 'locking';
      } else if (player.lockState === 'LOCKED') {
        ui.lockBarWrap.classList.add('hidden');
        ui.lockStatus.textContent = 'CIBLE VERROUILLÉE';
        ui.lockStatus.className = 'locked';
      } else {
        ui.lockBarWrap.classList.add('hidden');
        ui.lockStatus.textContent = 'NON VERROUILLÉ';
        ui.lockStatus.className = '';
      }
    } else {
      ui.targetCard.classList.add('hidden');
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();
