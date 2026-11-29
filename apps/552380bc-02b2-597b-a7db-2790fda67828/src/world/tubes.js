import * as THREE from 'three';

const up = new THREE.Vector3(0, 1, 0);

export function createRoutes(islands, resources) {
  const routes = [];
  islands.forEach((island, index) => {
    const target = islands[(index + 1) % islands.length];
    const start = island.anchor.clone();
    const end = target.anchor.clone();
    const horizontal = end.clone().sub(start);
    horizontal.y = 0;
    const distance = horizontal.length();
    const direction = horizontal.normalize();
    const side = new THREE.Vector3().crossVectors(direction, up).normalize();
    const sideSign = index % 2 === 0 ? 1 : -1;
    const mid = start.clone().lerp(end, 0.5);
    mid.y += Math.max(4.5, distance * 0.23);
    mid.addScaledVector(side, sideSign * distance * 0.1);
    const rise = Math.max(2.8, distance * 0.11);

    const curve = new THREE.CatmullRomCurve3([
      start,
      start.clone().add(new THREE.Vector3(0, rise, 0)),
      mid,
      end.clone().add(new THREE.Vector3(0, rise * 0.9, 0)),
      end,
    ], false, 'catmullrom', 0.25);
    const length = curve.getLength();

    const tubeMaterial = new THREE.MeshBasicMaterial({
      color: 0x9ed8e8,
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 190, 0.135, 8, false), tubeMaterial);
    tube.renderOrder = 1;

    const lineGeometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(180));
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x97d1e3,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const line = new THREE.Line(lineGeometry, lineMaterial);
    line.renderOrder = 2;

    const ringGroup = new THREE.Group();
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xe8f7fb,
      transparent: true,
      opacity: 0.09,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringCount = Math.max(10, Math.round(length / 3.1));
    for (let ringIndex = 0; ringIndex < ringCount; ringIndex += 1) {
      const t = 0.05 + (ringIndex / Math.max(1, ringCount - 1)) * 0.9;
      const point = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.007, 4, 18), ringMaterial);
      ring.position.copy(point);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
      ringGroup.add(ring);
    }

    const particleCount = Math.max(18, Math.round(length / 2.1));
    const particlePositions = new Float32Array(particleCount * 3);
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      map: resources.glowTexture,
      color: 0xffe6b2,
      size: 0.18,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const flowPoints = new THREE.Points(particleGeometry, particleMaterial);
    flowPoints.frustumCulled = false;
    flowPoints.renderOrder = 3;

    const route = {
      index,
      from: island,
      to: target,
      curve,
      length,
      tube,
      tubeMaterial,
      line,
      lineMaterial,
      ringGroup,
      ringMaterial,
      flowPoints,
      particleMaterial,
      particleOffsets: Array.from({ length: particleCount }, (_, i) => i / particleCount + (Math.random() - 0.5) * 0.015),
      flowShift: 0,
      activeCount: 0,
      afterglow: 0,
      baseTubeOpacity: 0.05,
      baseLineOpacity: 0.2,
    };

    tube.userData.route = route;
    routes.push(route);
  });

  return routes;
}

export function routeObjectGroup(routes) {
  const group = new THREE.Group();
  routes.forEach((route) => {
    group.add(route.tube, route.line, route.ringGroup, route.flowPoints);
  });
  return group;
}

export function activateRoute(route) {
  route.activeCount += 1;
}

export function releaseRoute(route) {
  route.activeCount = Math.max(0, route.activeCount - 1);
  route.afterglow = 1;
}

export function updateRoutes(routes, dt, time) {
  routes.forEach((route) => {
    route.afterglow = Math.max(0, route.afterglow - dt * 0.32);
    route.flowShift = (route.flowShift + dt * 0.045) % 1;
    const active = route.activeCount > 0 ? 1 : 0;
    const tubeTarget = route.baseTubeOpacity + active * 0.2 + route.afterglow * 0.09;
    const lineTarget = route.baseLineOpacity + active * 0.46 + route.afterglow * 0.28;
    route.tubeMaterial.opacity = THREE.MathUtils.damp(route.tubeMaterial.opacity, tubeTarget, 3.6, dt);
    route.lineMaterial.opacity = THREE.MathUtils.damp(route.lineMaterial.opacity, lineTarget, 4.2, dt);
    route.ringMaterial.opacity = 0.11 + active * 0.38 + Math.sin(time * 1.2 + route.index) * 0.025 + route.afterglow * 0.08;
    route.particleMaterial.opacity = 0.2 + active * 0.58;
    route.ringGroup.children.forEach((ring, ringIndex) => {
      const pulse = 0.8 + Math.sin(time * 1.6 + ringIndex * 0.55 + route.index) * 0.2;
      ring.scale.setScalar(pulse);
    });

    const positionAttr = route.flowPoints.geometry.attributes.position;
    route.particleOffsets.forEach((offset, particleIndex) => {
      const t = ((offset + route.flowShift + time * 0.008) % 1 + 1) % 1;
      const point = route.curve.getPointAt(t);
      positionAttr.setXYZ(particleIndex, point.x, point.y, point.z);
    });
    positionAttr.needsUpdate = true;
  });
}
