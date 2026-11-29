import * as THREE from 'three';

export const palette = {
  ink: 0x433950,
  mist: 0xf4dce3,
  mistBlue: 0xdce6f3,
  peach: 0xffc8ae,
  rose: 0xefa9bd,
  blush: 0xf8c8cf,
  cream: 0xfff1ce,
  lavender: 0xbcaedb,
  violet: 0x91788e,
  leaf: 0x9cbaaf,
  moss: 0xb8c9ad,
  mossDeep: 0x839e93,
  glass: 0xcde8e4,
  sky: 0x9aaee0,
};

export function glowMaterial(color, opacity = 0.75) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function softMaterial(color, opacity = 1, roughness = 0.85) {
  return new THREE.MeshStandardMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    roughness,
    metalness: 0,
    flatShading: true,
  });
}

export function createGlowSprite(texture, color, scale = 1, opacity = 0.7) {
  const material = new THREE.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.setScalar(scale);
  return sprite;
}

export function createCloudSprite(texture, color, opacity = 0.5) {
  const material = new THREE.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  return new THREE.Sprite(material);
}

export function makeVertexColoredRock(geometry, topColor, bottomColor) {
  const positions = geometry.attributes.position;
  const colors = [];
  const top = new THREE.Color(topColor);
  const bottom = new THREE.Color(bottomColor);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const range = Math.max(0.001, max.y - min.y);
  const color = new THREE.Color();
  for (let i = 0; i < positions.count; i += 1) {
    const t = THREE.MathUtils.clamp((positions.getY(i) - min.y) / range, 0, 1);
    color.copy(bottom).lerp(top, Math.pow(t, 1.4));
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
    flatShading: true,
  });
}
