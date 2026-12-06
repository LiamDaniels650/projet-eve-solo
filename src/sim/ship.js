export class PlayerShip {
  constructor() {
    this.x = 30;
    this.y = 4;
    this.z = 55;

    this.vx = 0;
    this.vy = 0;
    this.vz = 0;

    this.maxSpeed = 14;     // Vitesse max (unités/sec)
    this.turnRate = 2.2;    // Réactivité des propulseurs
    this.speed = 0;

    this.order = 'IDLE';    // 'IDLE' | 'APPROACH' | 'ORBIT'
    this.selectedId = null;

    this.lockState = 'NONE'; // 'NONE' | 'LOCKING' | 'LOCKED'
    this.lockProgress = 0;
    this.lockDuration = 2.0; // 2 secondes pour verrouiller une cible
  }

  selectTarget(id) {
    if (this.selectedId !== id) {
      this.selectedId = id;
      this.lockState = 'NONE';
      this.lockProgress = 0;
      if (this.order !== 'IDLE') {
        this.order = 'IDLE';
      }
    }
  }

  setOrder(newOrder) {
    if (newOrder === 'IDLE') {
      this.order = 'IDLE';
      return;
    }
    if (!this.selectedId) return;
    this.order = newOrder;
  }

  toggleLock() {
    if (!this.selectedId) return;
    if (this.lockState === 'NONE') {
      this.lockState = 'LOCKING';
      this.lockProgress = 0;
    } else {
      this.lockState = 'NONE';
      this.lockProgress = 0;
    }
  }

  update(dt, targetPos, targetRadius = 5) {
    let desiredVx = 0;
    let desiredVy = 0;
    let desiredVz = 0;

    // 1. Calcul du pilotage automatique
    if (targetPos && this.order === 'APPROACH') {
      const dx = targetPos.x - this.x;
      const dy = targetPos.y - this.y;
      const dz = targetPos.z - this.z;
      const dist = Math.hypot(dx, dy, dz) || 0.001;
      const stopDist = targetRadius + 8;

      if (dist > stopDist) {
        const factor = Math.min(1, (dist - stopDist) / 10);
        const targetSpeed = this.maxSpeed * Math.max(0.2, factor);
        desiredVx = (dx / dist) * targetSpeed;
        desiredVy = (dy / dist) * targetSpeed;
        desiredVz = (dz / dist) * targetSpeed;
      }
    } else if (targetPos && this.order === 'ORBIT') {
      const orbitDist = targetRadius + 16;
      const rx = this.x - targetPos.x;
      const ry = this.y - targetPos.y;
      const rz = this.z - targetPos.z;
      const horizDist = Math.hypot(rx, rz) || 0.001;

      // Vecteur tangent (pour tourner autour)
      const tanX = -rz / horizDist;
      const tanZ = rx / horizDist;

      // Correction radiale (se rapprocher ou s'éloigner de l'orbite idéale)
      const err = horizDist - orbitDist;
      const k = Math.max(-1, Math.min(1, err / 12));

      const radX = rx / horizDist;
      const radZ = rz / horizDist;

      let dirX = tanX * (1 - Math.abs(k) * 0.45) - radX * k;
      let dirY = Math.max(-0.5, Math.min(0.5, -ry * 0.1));
      let dirZ = tanZ * (1 - Math.abs(k) * 0.45) - radZ * k;

      const len = Math.hypot(dirX, dirY, dirZ) || 1;
      desiredVx = (dirX / len) * this.maxSpeed;
      desiredVy = (dirY / len) * this.maxSpeed;
      desiredVz = (dirZ / len) * this.maxSpeed;
    }

    // 2. Inertie fluide du vaisseau
    const blend = Math.min(1, this.turnRate * dt);
    this.vx += (desiredVx - this.vx) * blend;
    this.vy += (desiredVy - this.vy) * blend;
    this.vz += (desiredVz - this.vz) * blend;

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    this.speed = Math.hypot(this.vx, this.vy, this.vz);

    // 3. Progression du verrouillage de cible
    if (this.lockState === 'LOCKING') {
      this.lockProgress += dt / this.lockDuration;
      if (this.lockProgress >= 1) {
        this.lockProgress = 1;
        this.lockState = 'LOCKED';
      }
    }
  }
}
