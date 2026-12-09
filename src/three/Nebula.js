import * as THREE from 'three';

// A handful of very faint, very large soft sprites that add atmospheric haze and the
// subtle navy / violet tones behind the starfield. Purely additive, kept extremely dim.
const CLOUDS = [
  { dir: [0.35, 0.3, -0.88], dist: 135, scale: 120, color: 0x16204a, opacity: 0.22 },
  { dir: [-0.6, 0.55, -0.58], dist: 140, scale: 95, color: 0x2a1f55, opacity: 0.16 },
  { dir: [0.8, -0.1, -0.6], dist: 130, scale: 80, color: 0x0f2a52, opacity: 0.16 },
  { dir: [-0.2, -0.7, -0.68], dist: 145, scale: 110, color: 0x1b1740, opacity: 0.14 },
  { dir: [0.1, 0.75, -0.65], dist: 150, scale: 140, color: 0x101a3c, opacity: 0.18 },
  { dir: [-0.85, 0.1, -0.52], dist: 125, scale: 70, color: 0x3a2258, opacity: 0.1 },
];

function makeSoftTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Nebula {
  constructor() {
    this.group = new THREE.Group();
    this.texture = makeSoftTexture();
    this.sprites = CLOUDS.map((def) => {
      const material = new THREE.SpriteMaterial({
        map: this.texture,
        color: new THREE.Color(def.color),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });
      const sprite = new THREE.Sprite(material);
      const dir = new THREE.Vector3(...def.dir).normalize();
      sprite.position.copy(dir.multiplyScalar(def.dist));
      sprite.scale.setScalar(def.scale);
      sprite.userData.baseOpacity = def.opacity;
      this.group.add(sprite);
      return sprite;
    });
  }

  update(opacity) {
    for (const s of this.sprites) s.material.opacity = s.userData.baseOpacity * opacity;
    this.group.visible = opacity > 0.001;
  }

  dispose() {
    for (const s of this.sprites) s.material.dispose();
    this.texture.dispose();
  }
}
