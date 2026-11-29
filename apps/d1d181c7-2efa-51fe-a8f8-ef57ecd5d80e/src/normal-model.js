export const SIZE = 64;

export const DEFAULT_SETTINGS = Object.freeze({
  scaleBias: true,
  flipX: false,
  flipY: false,
  flipZ: false,
  generateZ: false,
  objectSpace: false
});

export const SETTING_META = [
  ['scaleBias', 'Scale & Bias', 'n = 2s − 1 per channel'],
  ['flipX', 'Flip X', 'Negate the red channel'],
  ['flipY', 'Flip Y', 'Negate the green channel'],
  ['flipZ', 'Flip Z', 'Negate the blue / Z component'],
  ['generateZ', 'Generate Z', 'Rebuild Z from normalized X/Y'],
  ['objectSpace', 'Object Space', 'Skip the tangent-to-world transform']
];

export function rawSample(u, v) {
  const r = 0.5 + 0.4 * Math.sin(6 * Math.PI * u);
  const g = 0.5 + 0.4 * Math.sin(6 * Math.PI * v);
  return [r, g, 1.0];
}

export function sampleNormal(u, v, settings) {
  const [rawX, rawY, rawZ] = rawSample(u, v);
  let x = settings.scaleBias ? rawX * 2 - 1 : rawX;
  let y = settings.scaleBias ? rawY * 2 - 1 : rawY;
  let z = settings.scaleBias ? rawZ * 2 - 1 : rawZ;

  if (settings.flipX) x = -x;
  if (settings.flipY) y = -y;
  if (settings.flipZ) z = -z;

  if (settings.generateZ) {
    const xyLength = Math.hypot(x, y);
    if (xyLength > 1) {
      x /= xyLength;
      y /= xyLength;
    }
    z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
  }

  const length = Math.hypot(x, y, z);
  if (length > 0) {
    x /= length;
    y /= length;
    z /= length;
  } else {
    z = 1;
  }

  // Plane tangent frame in world space: T = +X, B = +Y, N = +Z.
  // Tangent-space (T, B, N) coefficients equal world (X, Y, Z) here.
  // Object space is also drawn directly, so both modes have the same
  // displayed world vector for this unrotated plane.
  return { x: x + 0, y: y + 0, z: z + 0 };
}

export function roundedNormal(u, v, settings) {
  const n = sampleNormal(u, v, settings);
  return {
    x: Number(n.x.toFixed(4)),
    y: Number(n.y.toFixed(4)),
    z: Number(n.z.toFixed(4))
  };
}
