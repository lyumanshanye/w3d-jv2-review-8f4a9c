import * as THREE from 'three';
import { activateRoute, releaseRoute } from './tubes.js';

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function createBurst(position, resources) {
  const count = 42;
  const positions = new Float32Array(count * 3);
  const velocities = [];
  const random = () => Math.random() * 2 - 1;
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = position.x;
    positions[i * 3 + 1] = position.y;
    positions[i * 3 + 2] = position.z;
    const direction = new THREE.Vector3(random(), random() * 0.8 + 0.12, random()).normalize();
    velocities.push(direction.multiplyScalar(0.55 + Math.random() * 1.2));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    map: resources.glowTexture,
    color: 0xffe3a5,
    size: 0.35,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, velocities, life: 0, duration: 1.75 };
}

export class MarbleSystem {
  constructor(scene, resources, onArrive) {
    this.scene = scene;
    this.resources = resources;
    this.onArrive = onArrive;
    this.marbles = [];
    this.bursts = [];
  }

  launch(route) {
    if (this.marbles.length >= 7) return false;
    const group = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.235, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4, toneMapped: false }),
    );
    const inner = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    );
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.resources.glowTexture,
      color: 0xffdca0,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    glow.scale.setScalar(1.8);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.008, 4, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffedc2,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    ring.rotation.x = Math.PI / 2.7;
    group.add(core, inner, glow, ring);
    group.renderOrder = 4;

    const trailPositions = new Float32Array(24 * 3);
    const trailGeometry = new THREE.BufferGeometry();
    trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    const trailMaterial = new THREE.LineBasicMaterial({
      color: 0xffedb7,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const trail = new THREE.Line(trailGeometry, trailMaterial);
    trail.frustumCulled = false;

    const start = route.curve.getPointAt(0);
    group.position.copy(start);
    this.scene.add(group, trail);
    activateRoute(route);
    const duration = THREE.MathUtils.clamp(route.length / 8.4, 2.4, 5.5);
    const marble = {
      route,
      group,
      core,
      ring,
      glow,
      trail,
      trailMaterial,
      progress: 0,
      duration,
      age: 0,
      wobble: Math.random() * Math.PI * 2,
    };
    this.marbles.push(marble);
    return true;
  }

  update(dt, time) {
    for (let marbleIndex = this.marbles.length - 1; marbleIndex >= 0; marbleIndex -= 1) {
      const marble = this.marbles[marbleIndex];
      marble.age += dt;
      const rawProgress = Math.min(1, marble.age / marble.duration);
      const eased = easeInOutCubic(rawProgress);
      const point = marble.route.curve.getPointAt(eased);
      const tangent = marble.route.curve.getTangentAt(eased);
      marble.group.position.copy(point);
      marble.group.position.y += Math.sin(time * 5.5 + marble.wobble) * 0.025;
      marble.group.rotation.y += dt * 2.5;
      marble.ring.rotation.z += dt * 2.1;
      marble.glow.material.opacity = 0.72 + Math.sin(time * 4 + marble.wobble) * 0.16;
      marble.core.scale.setScalar(1 + Math.sin(time * 4.1 + marble.wobble) * 0.05);
      marble.ring.position.set(0, 0, 0);

      const positionAttr = marble.trail.geometry.attributes.position;
      for (let trailIndex = 0; trailIndex < 24; trailIndex += 1) {
        const lag = trailIndex * 0.0042;
        const trailT = Math.max(0, eased - lag);
        const trailPoint = marble.route.curve.getPointAt(trailT);
        const spread = trailIndex * 0.007;
        trailPoint.x += Math.sin(time * 3.4 + trailIndex * 0.9 + marble.wobble) * spread;
        trailPoint.y += Math.cos(time * 2.8 + trailIndex * 0.75) * spread;
        trailPoint.z += Math.sin(time * 3.1 + trailIndex * 0.63) * spread;
        positionAttr.setXYZ(trailIndex, trailPoint.x, trailPoint.y, trailPoint.z);
      }
      positionAttr.needsUpdate = true;
      marble.trailMaterial.opacity = 0.28 + 0.48 * Math.sin(Math.min(1, rawProgress * 1.2) * Math.PI * 0.5);

      if (rawProgress >= 1) {
        const burst = createBurst(marble.route.curve.getPointAt(1), this.resources);
        this.scene.add(burst.points);
        this.bursts.push(burst);
        releaseRoute(marble.route);
        const arrivedRoute = marble.route;
        this.scene.remove(marble.group, marble.trail);
        this.disposeMarble(marble);
        this.marbles.splice(marbleIndex, 1);
        this.onArrive?.(arrivedRoute);
      }
    }

    for (let burstIndex = this.bursts.length - 1; burstIndex >= 0; burstIndex -= 1) {
      const burst = this.bursts[burstIndex];
      burst.life += dt;
      const t = burst.life / burst.duration;
      const attr = burst.points.geometry.attributes.position;
      for (let i = 0; i < burst.velocities.length; i += 1) {
        const velocity = burst.velocities[i];
        attr.setXYZ(
          i,
          attr.getX(i) + velocity.x * dt,
          attr.getY(i) + velocity.y * dt - 0.18 * burst.life * dt,
          attr.getZ(i) + velocity.z * dt,
        );
        velocity.multiplyScalar(1 - dt * 0.25);
      }
      attr.needsUpdate = true;
      burst.points.material.opacity = Math.max(0, 1 - t) * 0.9;
      burst.points.material.size = 0.35 * (1 - t * 0.35);
      if (t >= 1) {
        this.scene.remove(burst.points);
        burst.points.geometry.dispose();
        burst.points.material.dispose();
        this.bursts.splice(burstIndex, 1);
      }
    }
  }

  disposeMarble(marble) {
    marble.group.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) object.material.dispose();
    });
    marble.trail.geometry.dispose();
    marble.trailMaterial.dispose();
  }
}
