import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildInnerCity } from './InnerCity.js';
import { buildAncientArchive } from './AncientArchive.js';
import { buildArchiveInterior } from './ArchiveInterior.js';
import { buildEtherianRelics } from './EtherianRelics.js';
import { buildEtherianCore } from './EtherianCore.js';
import { buildCityPerimeter } from './CityPerimeter.js';
import { buildDistantTerrain } from './DistantTerrain.js';

// A miniature, physically located surface environment on the existing planet. Units in
// this group are scaled to planetary coordinates; the camera travels in the same space.
export class Civilization {
  constructor(renderer, { isCoarse = false } = {}) {
    this.group = new THREE.Group();
    const normal = new THREE.Vector3(Math.sin(0.62), 0, Math.cos(0.62));
    this.group.position.copy(normal.clone().multiplyScalar(2.06));
    this.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
    this.group.scale.setScalar(0.012);
    this.materials = [];
    this.geometries = new Set();
    this.tmp = new THREE.Vector3();
    this._cameraPos = new THREE.Vector3();
    this._cameraTarget = new THREE.Vector3();
    this._cameraUp = new THREE.Vector3();
    const mat = (color, extra = {}) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.16, transparent: true, ...extra });
      this.materials.push(m); return m;
    };
    const stone = mat(0x405364, { roughness: .96, metalness: .03 });
    const edge = mat(0x53697a, { roughness: .56, metalness: .58 });
    const dark = mat(0x101824, { roughness: .62, metalness: .34 });
    const obsidian = mat(0x182536, { roughness: .38, metalness: .52 });
    const distant = mat(0x304251, { roughness: 1, metalness: .02 });
    const glow = mat(0x326f80, { emissive: 0x42c9d5, emissiveIntensity: .6, roughness: .5 });
    const dormant = mat(0x344653, { roughness: .7, metalness: .55 });
    const crystal = mat(0x597b99, { emissive: 0x384d76, emissiveIntensity: .4, roughness: .23, metalness: .18, side: THREE.DoubleSide, depthWrite: false });
    crystal.userData.baseOpacity = .56;
    const crystalViolet = mat(0x625d84, { emissive: 0x393052, emissiveIntensity: .35, roughness: .28, metalness: .22, side: THREE.DoubleSide, depthWrite: false });
    crystalViolet.userData.baseOpacity = .48;
    const ground = mat(0x707f90, { roughness: 1, metalness: 0 });
    const basalt = mat(0x667689, { roughness: 1, metalness: 0 });
    // Deterministic fine-grained mineral variation: generated locally, no image assets.
    const mineralCanvas = document.createElement('canvas');
    mineralCanvas.width = 128; mineralCanvas.height = 128;
    const mc = mineralCanvas.getContext('2d');
    const pixels = mc.createImageData(128, 128);
    let seed = 30421;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const fine = ((seed >>> 24) / 255 - .5) * 25;
      const band = Math.sin(x * .09 + Math.sin(y * .08) * 1.9) * 8 + Math.cos(y * .17) * 5;
      const n = Math.max(145, Math.min(255, 218 + fine + band));
      const i = (y * 128 + x) * 4;
      pixels.data[i] = n; pixels.data[i+1] = n; pixels.data[i+2] = n; pixels.data[i+3] = 255;
    }
    mc.putImageData(pixels, 0, 0);
    this.mineralTexture = new THREE.CanvasTexture(mineralCanvas);
    this.mineralTexture.colorSpace = THREE.SRGBColorSpace;
    this.mineralTexture.wrapS = this.mineralTexture.wrapT = THREE.RepeatWrapping;
    this.mineralTexture.repeat.set(2, 3);
    // Linear-value relief for dark reinforcement metal; the measured stone and
    // obsidian normal/roughness maps remain in place rather than being replaced.
    const reliefCanvas = document.createElement('canvas');
    reliefCanvas.width = reliefCanvas.height = 128;
    const rc = reliefCanvas.getContext('2d');
    const relief = rc.createImageData(128,128);
    let rseed = 87121;
    for (let y=0;y<128;y++) for (let x=0;x<128;x++) {
      rseed = (rseed * 1664525 + 1013904223) >>> 0;
      const grain=((rseed>>>24)/255-.5)*24;
      const vein=Math.sin(x*.16+Math.sin(y*.14)*2.0)*6 + Math.cos(y*.25+x*.05)*4;
      const value=Math.max(0,Math.min(255,205+grain+vein));
      const i=(y*128+x)*4;
      relief.data[i]=relief.data[i+1]=relief.data[i+2]=value; relief.data[i+3]=255;
    }
    rc.putImageData(relief,0,0);
    this.reliefTexture=new THREE.CanvasTexture(reliefCanvas);
    this.reliefTexture.wrapS=this.reliefTexture.wrapT=THREE.RepeatWrapping;
    this.reliefTexture.repeat.set(2,3);
    edge.bumpMap=this.reliefTexture; edge.bumpScale=.028; edge.roughnessMap=this.reliefTexture;
    dark.bumpMap=this.reliefTexture; dark.bumpScale=.035; dark.roughnessMap=this.reliefTexture;
    stone.map = this.mineralTexture;
    // Measured CC0 PBR texture sets: colour is sRGB; normal/roughness remain linear.
    // Locally hosted so the finished experience doesn't depend on a third-party CDN.
    this.pbrTextures = [];
    const tex = (file, repeat, isColor = false) => {
      const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/${file}`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(...repeat); t.anisotropy = isCoarse ? 2 : 4;
      if (isColor) t.colorSpace = THREE.SRGBColorSpace;
      this.pbrTextures.push(t); return t;
    };
    ground.map = tex('ground-color.jpg', [9,12], true);
    ground.normalMap = tex('ground-normal.jpg', [9,12]);
    ground.normalScale.set(.65,.65);
    ground.roughnessMap = tex('ground-roughness.jpg', [9,12]);
    const rockColor = tex('rock-color.jpg', [1.7,2.2], true);
    const rockNormal = tex('rock-normal.jpg', [1.7,2.2]);
    const rockRough = tex('rock-roughness.jpg', [1.7,2.2]);
    basalt.map = rockColor; basalt.normalMap = rockNormal; basalt.normalScale.set(.7,.7); basalt.roughnessMap = rockRough;
    stone.map = rockColor; stone.normalMap = rockNormal; stone.normalScale.set(.48,.48); stone.roughnessMap = rockRough; stone.roughness = 1;
    obsidian.map = rockColor; obsidian.normalMap = rockNormal; obsidian.normalScale.set(.25,.25); obsidian.roughnessMap = rockRough;
    // Reflections are scoped to these surface materials, not scene.environment, so
    // the approved space scenes and their renderer are never recoloured.
    this.envMaterials = [stone, edge, obsidian, basalt, ground];
    this.disposed = false;
    new HDRLoader().load(`${import.meta.env.BASE_URL}textures/moonlit-golf-1k.hdr`, (hdr) => {
      if (this.disposed) { hdr.dispose(); return; }
      const generator = new THREE.PMREMGenerator(renderer);
      this.envTarget = generator.fromEquirectangular(hdr);
      generator.dispose(); hdr.dispose();
      this.envMaterials.forEach(m => { m.envMap = this.envTarget.texture; m.envMapIntensity = .38; m.needsUpdate = true; });
    }, undefined, (err) => console.warn('Optional environment lighting unavailable:', err));

    const mesh = (geo, material, parent, pos, scale, rot) => {
      this.geometries.add(geo);
      // Chamfer prominent masonry only; tiny linework stays lightweight.
      if (geo === box && material === stone && scale && Math.min(...scale) >= .3) geo = bevelBox;
      this.geometries.add(geo);
      const o = new THREE.Mesh(geo, material);
      if (pos) o.position.set(...pos);
      if (scale) o.scale.set(...scale);
      if (rot) o.rotation.set(...rot);
      parent.add(o); return o;
    };
    const box = new THREE.BoxGeometry(1, 1, 1);
    const bevelBox = new RoundedBoxGeometry(1, 1, 1, 2, .025);
    const hex = new THREE.CylinderGeometry(0.6, 1, 1, 6, 1);
    const spike = new THREE.CylinderGeometry(0.38, 1, 1, 5, 1);
    const ring = new THREE.TorusGeometry(1, 0.055, 5, 48);
    // Weathered, asymmetrical boulders: deterministic multi-frequency deformations,
    // shared and merged later so hundreds of pieces do not create hundreds of draws.
    const makeRock = (phase) => {
      const geometry = new THREE.IcosahedronGeometry(1, 3);
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
        const r=1 + .16*Math.sin(x*4.6+y*2.7+phase)*Math.cos(z*4.1-phase)
          + .065*Math.sin(x*10.2-z*6.7+phase*2)*Math.cos(y*7.3);
        p.setXYZ(i, x*r, y*r, z*r);
      }
      geometry.deleteAttribute('normal');
      const smooth = mergeVertices(geometry, 0.0001);
      geometry.dispose();
      smooth.computeVertexNormals();
      return smooth;
    };
    const rocks = [makeRock(.2), makeRock(1.6), makeRock(3.1)];
    const rock = rocks[0];

    // A curved, uneven volcanic surface with smooth low hills and smaller eroded
    // ridges; the same height function anchors architectural bases and rubble.
    const hash = (x,z) => {
      const n = Math.sin(x*127.1+z*311.7)*43758.5453123;
      return n-Math.floor(n);
    };
    const noise = (x,z) => {
      const ix=Math.floor(x), iz=Math.floor(z), fx=x-ix, fz=z-iz;
      const sx=fx*fx*(3-2*fx), sz=fz*fz*(3-2*fz);
      const a=hash(ix,iz)*(1-sx)+hash(ix+1,iz)*sx;
      const b=hash(ix,iz+1)*(1-sx)+hash(ix+1,iz+1)*sx;
      return a*(1-sz)+b*sz;
    };
    const outerTerrainHeight = (x,z) => {
      const localZ=z+22;
      const broad=(noise(x*.055,localZ*.055)-.5)*2.3;
      const medium=(noise(x*.15+13,localZ*.15-7)-.5)*.85;
      const fine=(noise(x*.35-2,localZ*.35+5)-.5)*.23;
      // Keep the processional axis legible and prevent terrain swallowing stairs.
      const distanceFromAxis=Math.min(1, Math.abs(x)/9);
      const softness=.3+.7*distanceFromAxis;
      // Flatten the visible city-wide surface while retaining the original
      // gate foundation height and camera clearance in a gently blended patch.
      const gateHold = (1 - THREE.MathUtils.smoothstep(Math.abs(x), 12, 28))
        * (1 - THREE.MathUtils.smoothstep(Math.abs(z+65), 15, 35));
      const curvature = -.00035 - .00265 * gateHold;
      return curvature*(x*x+localZ*localZ) + (broad+medium+fine)*softness - .45;
    };
    // Smooth the central connection behind the gate into the lower inner-city
    // basin; the original flattened pass otherwise forms an abrupt dark step.
    const h = (x,z) => {
      const base = outerTerrainHeight(x,z);
      const axis = 1 - THREE.MathUtils.smoothstep(Math.abs(x), 10, 22);
      const behind = THREE.MathUtils.smoothstep(-z, 68, 70);
      const blend = THREE.MathUtils.smoothstep(-z, 70, 105);
      const innerY = -10 + Math.sin(x*.056)*1.3 + Math.cos(z*.05)*.7 + Math.sin(x*.13+z*.09)*.35;
      const slope = THREE.MathUtils.lerp(outerTerrainHeight(x,-70), innerY, blend);
      return THREE.MathUtils.lerp(base, slope, axis * behind);
    };
    const terrain = new THREE.PlaneGeometry(160, 210, 120, 156);
    terrain.rotateX(-Math.PI / 2);
    const v = terrain.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const x=v.getX(i), z=v.getZ(i);
      v.setY(i, h(x,z-22));
    }
    terrain.computeVertexNormals();
    mesh(terrain, ground, this.group, [0, 0, -22]);
    // A separate distant landscape reaches the horizon; the original city
    // terrain and all structures remain in their existing positions. Its
    // material fades into the planetary sky with distance, avoiding a hard edge.
    const horizonGround = ground.clone();
    horizonGround.name = 'Distant terrain · atmospheric fade';
    horizonGround.userData = { ...ground.userData, baseOpacity: 1 };
    horizonGround.transparent = true; horizonGround.depthWrite = false;
    horizonGround.onBeforeCompile = (shader) => {
      shader.vertexShader = 'varying vec3 vHorizonWorld;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHorizonWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = 'varying vec3 vHorizonWorld;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a *= 1.0 - smoothstep(1.8, 8.0, distance(cameraPosition, vHorizonWorld));');
    };
    horizonGround.customProgramCacheKey = () => 'distant-terrain-atmospheric-fade-v1';
    this.materials.push(horizonGround); this.envMaterials.push(horizonGround);
    if (this.envTarget) { horizonGround.envMap = this.envTarget.texture; horizonGround.envMapIntensity = .38; }
    this.distantTerrain = buildDistantTerrain({ group: this.group, mesh, ground: horizonGround, h });

    // A CC0 photogrammetry rock from Poly Haven adds real scanned geometry in the
    // foreground. Instancing keeps all copies in one draw call; the procedural
    // landscape is still present if the optional model cannot load.
    new GLTFLoader().load(`${import.meta.env.BASE_URL}models/rock_07/rock_07_1k.gltf`, (gltf) => {
      let source = null;
      gltf.scene.traverse(o => { if (o.isMesh && !source) source = o; });
      if (!source) return;
      if (this.disposed) {
        source.geometry.dispose();
        const m = source.material;
        for (const t of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap]) t?.dispose();
        m.dispose(); return;
      }
      const geometry = source.geometry.clone();
      geometry.computeBoundingBox();
      const bbox = geometry.boundingBox;
      const center = new THREE.Vector3(); bbox.getCenter(center);
      const size = new THREE.Vector3(); bbox.getSize(size);
      const unit = 1 / Math.max(size.x,size.y,size.z);
      geometry.translate(-center.x,-bbox.min.y,-center.z); geometry.scale(unit,unit,unit);
      source.geometry.dispose();
      const material = source.material;
      material.color.set(0x8090a0); material.transparent = true;
      this.envMaterials.push(material);
      if (this.envTarget) { material.envMap = this.envTarget.texture; material.envMapIntensity = .38; }
      this.materials.push(material);
      for (const texture of new Set([material.map,material.normalMap,material.roughnessMap,material.metalnessMap,material.aoMap])) {
        if (texture) this.pbrTextures.push(texture);
      }
      this.geometries.add(geometry);
      const placements = [[-16,11,3.9],[16,7,4.7],[-24,-8,3.7],[24,-6,3.7],[-30,-19,4.6],[28,-20,3.6],[-12,-30,2.5],[16,-31,3.1]];
      const count = isCoarse ? 4 : placements.length;
      const rocks = new THREE.InstancedMesh(geometry, material, count);
      const dummy = new THREE.Object3D();
      for (let i=0;i<count;i++) {
        const [x,z,scale] = placements[i];
        dummy.position.set(x,h(x,z)-.35,z);
        dummy.rotation.set(.04, i*1.71, (i%3-1)*.07);
        dummy.scale.set(scale,scale*(.7+i*.035),scale*.8);
        dummy.updateMatrix(); rocks.setMatrixAt(i,dummy.matrix);
      }
      rocks.instanceMatrix.needsUpdate = true;
      rocks.castShadow = true; rocks.receiveShadow = true;
      this.group.add(rocks);
      if (this.keyLight?.castShadow) this.keyLight.shadow.needsUpdate = true;
    }, undefined, (error) => console.warn('Optional scanned rock unavailable:', error));

    // THE ETHERIAN LANGUAGE: fractured, offset five-sided volumes, paired voids,
    // interlocking orbital mechanisms, and small non-alphabetic carved marks.
    const wedge = new THREE.CylinderGeometry(.16, 1, 1, 5, 1);
    const shard = new THREE.OctahedronGeometry(1, 0);
    const fineRing = new THREE.TorusGeometry(1, .018, 10, 112);
    const arc = new THREE.TorusGeometry(1, .055, 10, 112, Math.PI * 1.58);
    const mountain = new THREE.ConeGeometry(1, 1, 11, 6);
    const mv = mountain.attributes.position;
    for (let i=0; i<mv.count; i++) {
      const x=mv.getX(i), y=mv.getY(i), z=mv.getZ(i);
      const taper=(y+.5);
      const rough=1 + .16*Math.sin(x*17+z*11+y*9) + .1*Math.cos(z*14-y*17);
      mv.setXYZ(i,x*rough+taper*.23*Math.sin(y*8),y,z*rough+taper*.12);
    }
    mountain.computeVertexNormals();
    const foundation = (x,z,w,d,level=0) => {
      mesh(hex, dark, this.group, [x,h(x,z)+level,z], [w,1.1,d]);
      mesh(hex, stone, this.group, [x,h(x,z)+level+.7,z], [w*.94,.28,d*.94]);
    };
    const inscription = (parent, x, y, z, scale=1, lit=false) => {
      // A consistent family of three angled strokes and a diamond, not human text.
      const m = lit ? glow : edge;
      mesh(box,m,parent,[x,y,z],[.11*scale,1.3*scale,.05*scale],[0,0,.4]);
      mesh(box,m,parent,[x+.40*scale,y+.35*scale,z],[.1*scale,.9*scale,.05*scale],[0,0,-.55]);
      mesh(box,m,parent,[x-.25*scale,y-.5*scale,z],[.1*scale,.5*scale,.05*scale],[0,0,-.65]);
      mesh(box,m,parent,[x+.30*scale,y-1.0*scale,z],[.22*scale,.22*scale,.05*scale],[0,0,.785]);
    };
    const spire = (x,z,height,width,i,far=false) => {
      const g = new THREE.Group(); g.position.set(x,h(x,z)-.7,z); this.group.add(g);
      const core = far ? distant : obsidian;
      mesh(hex,dark,g,[0,.6,0],[width*1.8,1.8,width*1.6]);
      // The cut-out shoulders and off-axis peak avoid ordinary skyscraper silhouettes.
      mesh(hex,core,g,[0,height*.34,0],[width,height*.68,width*.72],[0,.22,0]);
      mesh(wedge,core,g,[width*.20,height*.70,0],[width*.72,height*.47,width*.62],[0,.16,-.055]);
      mesh(wedge,far?distant:stone,g,[-width*.30,height*.59,width*.40],[width*.27,height*.73,width*.17],[0,.12,.07]);
      if (!far) {
        mesh(box,edge,g,[width*.5,height*.37,width*.42],[.15,height*.52,.12],[0,0,-.08]);
        mesh(box,i%3===0?dormant:glow,g,[width*.05,height*.37,width*.69],[.07,height*.44,.08],[0,0,-.02]);
        mesh(box,stone,g,[-width*.05,height*.54,width*.72],[width*.8,.24,.18],[0,0,.08]);
        // Fine recessed joints, fractured seams, and weathered architectural strata.
        for (let j=0;j<5;j++) {
          const y=height*(.16+j*.13);
          mesh(box,dark,g,[width*.02,y,width*.705],[width*.65,.055,.045],[0,0,.035]);
        }
        const fractureX = width*(i%2===0 ? -.18 : .22);
        for (let j=0;j<3;j++) {
          mesh(box,dark,g,[fractureX+j*.12,height*(.41+j*.055),width*.74],
            [.045,height*.095,.06],[0,0,(j%2===0?.25:-.3)]);
        }
        // Load-bearing buttresses, inset slit windows and cantilevered ledges
        // give each tower a readable base, middle and inhabited upper levels.
        for (const side of [-1, 1]) {
          mesh(box,stone,g,[side*width*.62,height*.27,width*.47], [width*.28,height*.54,width*.32],[0,0,-side*.10]);
          mesh(box,dark,g,[side*width*.34,height*.45,width*.77], [width*.17,height*.38,.13]);
          for (let n=0;n<3;n++) {
            const yy=height*(.22+n*.18);
            mesh(box,edge,g,[side*width*.34,yy,width*.86],[width*.22,.14,.32]);
            mesh(box,dark,g,[side*width*.34,yy+height*.055,width*.84],[width*.09,height*.09,.05]);
          }
          for (let n=0;n<3;n++) mesh(box,stone,g,[side*(width*.46+n*.18),1.1+n*.62,width*.78], [.22,2.1+n*.4,.32]);
        }
        mesh(box,stone,g,[0,height*.18,width*.82],[width*1.45,.3,.8]);
        mesh(box,edge,g,[0,height*.19,width*1.08],[width*1.4,.10,.10]);
        mesh(wedge,stone,g,[-width*.6,1.8,width*.45],[width*.25,3.6,width*.28],[.05,0,.35]);
        inscription(g,-width*.3,height*.22,width*.74,.65,i%3===0);
        if (i%2===0) {
          mesh(arc,edge,g,[width*.08,height*.63,0],[width*1.25,width*1.25,width*1.25],[.14,.2,.5]);
          mesh(rock,dark,g,[width*.65,height*.83,.1],[width*.34,height*.08,width*.35],[.3,.4,.2]);
        }
      }
    };
    // A volcanic skyline behind the city, with stone ridges fading into the mist.
    for (let i=0;i<13;i++) {
      // The former backdrop occupied the actual route behind the gate. Move
      // its three central ridges to the flanks (same geometry and materials),
      // leaving a real passage rather than flying through solid mountains.
      const x=({5:-65,6:-78,7:65})[i] ?? (i-6)*14;
      const z=-102-Math.sin(i*2.6)*13, tall=20+(i*17%24);
      mesh(mountain,distant,this.group,[x,h(x,z)+tall*.44,z],[11+(i%3)*3,tall,9],[.02,i*.9,(i%3-1)*.13]);
    }
    [[-50,-84,27,4],[-37,-91,38,4],[-24,-88,30,3],[28,-93,36,4],[42,-80,30,4],[56,-73,25,3]].forEach((a,i)=>spire(...a,i,true));
    // Terraces and a broken elevated bridge connect the city instead of isolating towers.
    foundation(-22,-36,10,9); foundation(23,-39,11,10); foundation(-37,-54,9,8); foundation(37,-57,10,9);
    for (const [x,z,w,d] of [[-16,-44,15,2.4],[16,-44,14,2.4],[-32,-43,12,2.2],[31,-45,11,2.2]]) {
      mesh(box,stone,this.group,[x,5,z],[w,1.0,d]);
      mesh(box,edge,this.group,[x,5.6,z],[w,.16,d*.85]);
    }
    // Broken span: two stubs with the gap left deliberately empty.
    mesh(box,stone,this.group,[-6,5,-44],[5.4,.8,2.5],[0,0,.08]);
    mesh(box,stone,this.group,[7,5,-44],[5,.8,2.5],[0,0,-.06]);
    [[-30,-35,30,3.8],[-18,-47,38,4.2],[21,-47,35,4.1],[32,-31,27,3.9],[-43,-57,29,3.5],[43,-59,32,3.7]].forEach((a,i)=>spire(...a,i,false));

    // THE GRAND SANCTUM: a distant stepped plinth, opposing broken monoliths,
    // and an architectural void in the center. Silhouette dominates the skyline.
    const sanctum = new THREE.Group(); sanctum.position.set(0,h(0,-65),-65); this.group.add(sanctum);
    for (let i=0;i<5;i++) mesh(hex,i === 4 || i%2 ? stone : dark,sanctum,[0,i*.72,0],[32-i*3.0,1.1,20-i*1.4]);
    for (let i=0;i<8;i++) mesh(box,stone,sanctum,[0,.45+i*.62,13-i*.72],[19-i*.7,.64,2.2]);
    for (const side of [-1,1]) {
      mesh(hex,obsidian,sanctum,[side*11,18,0],[7,34,7],[0,side*.14,side*.06]);
      mesh(wedge,stone,sanctum,[side*11,33,0],[6.5,20,6],[0,side*.15,side*.1]);
      mesh(box,edge,sanctum,[side*7.0,17,5.1],[.35,26,.5],[0,0,-side*.08]);
      mesh(box,glow,sanctum,[side*7.0,13,5.37],[.10,13,.09],[0,0,-side*.08]);
      mesh(hex,dark,sanctum,[side*17,9,2],[4.5,15,5],[0,.3,side*.11]);
      inscription(sanctum,side*9.6,12,5.2,1.3,false);
      inscription(sanctum,side*9.6,16,5.2,1.0,true);
    }
    // A carved, bevelled megalithic arch creates a real deep opening: the inner
    // contour is a hole in the 3D mesh, not a flat portal image.
    const facade = new THREE.Shape();
    facade.moveTo(-9.5, 3); facade.lineTo(-10.2, 13); facade.lineTo(-8.5, 22);
    facade.lineTo(0, 27); facade.lineTo(8.5, 22); facade.lineTo(10.2, 13);
    facade.lineTo(9.5, 3); facade.closePath();
    const opening = new THREE.Path();
    opening.moveTo(-4.8, 4); opening.lineTo(4.8, 4); opening.lineTo(4.8, 13);
    opening.quadraticCurveTo(4.8, 17.5, 0, 20.8);
    opening.quadraticCurveTo(-4.8, 17.5, -4.8, 13); opening.closePath();
    facade.holes.push(opening);
    const carvedArch = new THREE.ExtrudeGeometry(facade, {
      depth: 1.25, bevelEnabled: true, bevelThickness: .18, bevelSize: .18,
      bevelSegments: 3, curveSegments: 18,
    });
    mesh(carvedArch, stone, sanctum, [0, 0, 4.0]);
    // Reliefs give the entrance depth and a coherent repeated Etherian motif.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        mesh(box, obsidian, sanctum, [side*(6.0+i*.62), 11.5+i*.7, 5.35],
          [.28, 14+i*1.15, .3], [0,0,-side*.07]);
      }
      mesh(box, edge, sanctum, [side*5.18, 10.5, 5.4], [.12, 13.5, .12]);
      mesh(box, glow, sanctum, [side*5.06, 8.0, 5.46], [.045, 5.2, .06]);
    }
    // Recess is an actual empty portal between the pillars, edged in angular bands.
    // Keep the original recessed slab as its own real mesh instead of merging
    // it into the static walls: it is the existing gate, not a replacement.
    this.gatePanel = mesh(box,dark,sanctum,[0,8,-4],[12,16,2]);
    mesh(box,obsidian,sanctum,[0,16,0],[16,2.2,7]);
    mesh(box,edge,sanctum,[0,17.2,3.8],[17,.32,.3]);
    mesh(hex,stone,sanctum,[0,22,-1],[7.5,7,6],[0,.3,0]);
    mesh(wedge,obsidian,sanctum,[0,29,-1],[5.0,12,5],[0,.2,.1]);
    mesh(fineRing,edge,sanctum,[0,12,5.7],[5,6.8,5],[0,0,0]);
    mesh(fineRing,glow,sanctum,[0,12,5.75],[4.85,6.55,4.85]);
    // Carved radial markers on the mechanism, kept sparse and legible.
    for (let i=0;i<24;i++) {
      const a=i*Math.PI*2/24;
      mesh(box,edge,sanctum,[Math.sin(a)*5.2,12+Math.cos(a)*7.0,5.85],[.12,.48,.10],[0,0,-a]);
    }

    // A split crown above the sanctuary, balancing the paired mechanisms below.
    for (const side of [-1, 1]) {
      mesh(wedge, obsidian, sanctum, [side*4.8, 32, -1], [2.1, 17, 2.8], [0,.1,side*.21]);
      mesh(box, edge, sanctum, [side*3.25, 29, 3.6], [.12, 10, .14], [0,0,-side*.34]);
      mesh(hex, stone, sanctum, [side*18.8, 7, 1], [3.2, 10, 4.2], [0,.2,side*.19]);
    }

    // Suspended interlocking mechanisms, not solid discs: two elliptical empty rings.
    for (const side of [-1,1]) {
      const x=side*14, z=-31, y=15;
      mesh(arc,dark,this.group,[x,y,z],[8.6,9.8,8.6],[.12,side*.3,side*.42]);
      mesh(fineRing,edge,this.group,[x,y,z+.15],[8.15,9.35,8.15],[.12,side*.3,side*.42]);
      mesh(fineRing,dormant,this.group,[x+side*1.1,y+1,z-.5],[5.2,7.6,5.2],[.4,side*.35,-side*.3]);
      // Raised notches are geometry on the rim, not printed symbols.
      for (let k=0; k<18; k++) {
        const a=k*Math.PI*2/18;
        mesh(box,edge,this.group,[x+Math.sin(a)*8.0,y+Math.cos(a)*9.1,z+.25],
          [.12,.43,.13],[0,0,-a]);
      }
    }
    // Crystalline formations grow out of the architecture and terrace shoulders.
    for (const [x,z,height,side] of [[-23,-37,11,-1],[24,-40,13,1],[-15,-55,8,-1],[17,-56,10,1]]) {
      const g=new THREE.Group();g.position.set(x,h(x,z)+2,z);this.group.add(g);
      mesh(hex,dark,g,[0,0,0],[4,1.2,3]);
      mesh(shard,crystal,g,[0,height*.35,0],[2.6,height*.75,2],[.08,0,side*.14]);
      mesh(shard,crystalViolet,g,[side*2,height*.25,0],[1.3,height*.55,1.5],[.15,0,-side*.3]);
      mesh(box,glow,g,[0,1,2.05],[.05,height*.35,.05]);
    }
    // Architecture is composed of reusable load-bearing pieces and genuine voids.
    // The arch intrados is a hole cut through thick stone, not a painted opening.
    const makeArch = () => {
      const shape = new THREE.Shape();
      shape.moveTo(-1,0); shape.lineTo(1,0); shape.lineTo(1,1.48);
      shape.lineTo(.78,1.78); shape.lineTo(0,2.08); shape.lineTo(-.78,1.78);
      shape.lineTo(-1,1.48); shape.closePath();
      const hole = new THREE.Path();
      hole.moveTo(-.63,0); hole.lineTo(-.63,1.26);
      hole.lineTo(0,1.68); hole.lineTo(.63,1.26); hole.lineTo(.63,0); hole.closePath();
      shape.holes.push(hole);
      return new THREE.ExtrudeGeometry(shape,{depth:.22,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2});
    };
    const arch = makeArch();
    const column = (parent,x,z,height,width=1) => {
      mesh(box,dark,parent,[x,.25,z],[width*1.65,.5,width*1.65]);
      mesh(box,stone,parent,[x,.55,z],[width*1.34,.18,width*1.34]);
      mesh(box,obsidian,parent,[x,height*.5+.45,z],[width,height,width]);
      for (const side of [-1,1]) mesh(box,edge,parent,[x+side*width*.43,height*.5+.45,z+width*.51],[.08,height*.92,.08]);
      mesh(box,stone,parent,[x,height+.55,z],[width*1.55,.3,width*1.55]);
      mesh(box,dark,parent,[x,height+.76,z],[width*1.8,.17,width*1.8]);
    };
    const rail = (parent,x1,x2,y,z,broken=false) => {
      const length=x2-x1;
      mesh(box,stone,parent,[(x1+x2)/2,y,z],[length,.22,.38]);
      for (let x=x1+.4;x<x2;x+=2.0) {
        if (broken && x>x1+length*.55 && x<x1+length*.8) continue;
        mesh(box,edge,parent,[x,y+.5,z],[.14,.95,.14]);
      }
      mesh(box,edge,parent,[(x1+x2)/2,y+1,z],[length,.12,.16]);
    };
    // Monumental sanctum: a deep portico and paired galleries articulate the
    // existing shrine rather than replacing its silhouette or central opening.
    for (const side of [-1,1]) {
      for (let n=0;n<3;n++) {
        const x=side*(12.7+n*3.3);
        column(sanctum,x,7.8,11.5-n*1.1,1.1);
        mesh(arch,stone,sanctum,[x, .75, 6.45],[2.0,5.0,5.0]);
        mesh(box,dark,sanctum,[x,5.4,3.3],[2.5,8.6,.25]);
        mesh(box,edge,sanctum,[x,5.5,3.48],[.08,6.8,.08]);
      }
      // Projecting platforms, ribs and balustrades identify the lateral wings.
      mesh(box,stone,sanctum,[side*15.7,11.6,6.8],[11,.65,4.2]);
      rail(sanctum,side<0?-21:-10.5,side<0?-10.5:21,12,9,side>0);
      mesh(box,dark,sanctum,[side*15,17,1.0],[10,9,3.8]);
      for (let n=0;n<5;n++) {
        const x=side*(10+n*2.3);
        mesh(box,stone,sanctum,[x,17.1,3.1],[.4,8.8,.55]);
        mesh(box,edge,sanctum,[x,17.1,3.4],[.08,7.8,.08]);
      }
      mesh(box,stone,sanctum,[side*15,21.8,2.3],[11,.45,2.5]);
    }
    // Portal recessed into a thick sequence of nested arches and threshold steps.
    for (let n=0;n<3;n++) mesh(arch,n===1?obsidian:stone,sanctum,[0,1.7,5.25-n*.85],[5.8-n*.36,9.6-n*.55,3.0]);
    for (let n=0;n<9;n++) mesh(box,n%3===0?stone:dark,sanctum,[0,.2+n*.38,16-n*.95],[18-n*.45,.4,1.2]);
    mesh(box,glow,sanctum,[0,.14,11],[.07,.04,13]);
    // Inner walls create an actual receding chamber behind the opening.
    for (const side of [-1,1]) {
      mesh(box,obsidian,sanctum,[side*4.25,8,-1.0],[.5,15,11]);
      for(let n=0;n<4;n++) mesh(box,n===2?glow:edge,sanctum,[side*3.96,7,-4+n*2.3],[.08,9,.12]);
    }
    mesh(box,dark,sanctum,[0,15.4,-.5],[8.7,.5,10]);
    // Celestial observatories: rings are mounted between piers and mechanical
    // saddles, with accessible floors, arcades and stairs below each mechanism.
    for (const side of [-1,1]) {
      const g=new THREE.Group(); g.position.set(side*14,h(side*14,-31),-31); this.group.add(g);
      mesh(box,dark,g,[0,1.0,0],[20,2,10]);
      mesh(box,stone,g,[0,2.1,0],[19,.35,9.5]);
      for (const px of [-8,8]) {
        column(g,px,1.2,13.8,1.3);
        mesh(box,stone,g,[px,7.4,1.0],[1.8,14.4,1.7]);
        mesh(box,edge,g,[px,14.8,1.3],[2.7,.45,2.2]);
        mesh(box,edge,g,[px*.89,15,1],[3.2,.35,.55],[0,0,px<0?-.35:.35]);
      }
      for (let n=-2;n<=2;n++) {
        mesh(arch,stone,g,[n*3.1,2.2,4.1],[1.55,3.6,3]);
        mesh(box,dark,g,[n*3.1,4.4,1.4],[2,3.8,.25]);
      }
      rail(g,-8.8,8.8,7.1,4.8,side>0);
      mesh(box,stone,g,[0,6.8,3.5],[17.8,.45,2.4]);
      for(let n=0;n<6;n++) mesh(box,stone,g,[0,.25+n*.33,9-n*.72],[11-n*.3,.34,1]);
      // Hinges engage the outer rings rather than leaving them unanchored.
      for (const px of [-8,8]) mesh(box,edge,g,[px,15,.2],[1.6,1.0,2.4]);
    }
    // A civic axis: worn paving, a public court, flanking terrace walls and
    // broken district links provide a reason for the buildings' arrangement.
    for (let row=0;row<15;row++) {
      const z=18-row*3.0;
      for (let c=-2;c<=2;c++) {
        if ((row*7+c*3+30)%17===0) continue;
        const x=c*2.2 + (row%2)*.22;
        mesh(box,(row+c)%5===0?dark:stone,this.group,[x,h(x,z)+.10,z],[2.0,.16,2.65],[0,0,(row+c)%7===0?.025:0]);
      }
    }
    for (const side of [-1,1]) {
      for (let level=0;level<3;level++) {
        const x=side*(24+level*3),z=-14-level*6;
        mesh(box,dark,this.group,[x,h(x,z)+level*.5,z],[7,.8,17]);
        mesh(box,stone,this.group,[x,h(x,z)+level*.5+.45,z],[6.8,.16,16.8]);
        for(let n=0;n<4;n++) mesh(box,edge,this.group,[x+side*3.25,h(x,z)+level*.5+.9,z-6+n*4],[.25,1.0,.3]);
      }
      // Chamber under an eroded terrace; the arch opening remains physically open.
      const x=side*31,z=-17,y=h(x,z);
      mesh(arch,stone,this.group,[x,y-.2,z+4],[3.1,3.4,4]);
      mesh(box,dark,this.group,[x,y+2,z+1],[4,4,.4]);
      mesh(box,stone,this.group,[x,y+5,z+1],[8,.7,8]);
      // Shattered elevated crossing: unequal stubs and fallen masonry below.
      mesh(box,stone,this.group,[side*24,y+7,-37],[12,.7,2.6],[0,0,side*.07]);
      mesh(box,edge,this.group,[side*24,y+7.5,-35.8],[11,.12,.15],[0,0,side*.07]);
      for(let n=0;n<4;n++) mesh(box,stone,this.group,[side*(19+n*1.5),y+.2,-34+n*.9],[2.3,.5,1.1],[.12,n*.5,side*.3]);
      // Worn, truncated monument and fallen fragment: evidence of civic memory.
      mesh(hex,dark,this.group,[side*10,h(side*10,-10)+.4,-10],[2.5,.9,2.5]);
      mesh(rock,stone,this.group,[side*10,h(side*10,-10)+2.2,-10],[1.1,2.1,.75],[.08,0,side*.16]);
      mesh(rock,stone,this.group,[side*11.8,h(side*11.8,-8)+.5,-8],[1.25,.5,.7],[.2,.4,1.1]);
    }
    // Crystal chambers: stone roof and supporting frames shelter rather than
    // substitute for the mineral growth within.
    for(const side of [-1,1]) {
      const x=side*23,z=-39,y=h(x,z)+1;
      const chamber=new THREE.Group(); chamber.position.set(x,y,z); this.group.add(chamber);
      for(const dx of [-3.8,3.8]) column(chamber,dx,2.8,8,.7);
      mesh(box,stone,this.group,[x,y+9.0,z+1.5],[9,.55,6]);
      mesh(arch,edge,this.group,[x,y+.5,z+3.7],[3.8,4.3,2]);
      mesh(box,dark,this.group,[x,y+8.5,z-1.5],[8,.5,2]);
    }

    // Low converging procession walls connect the foreground to the central stairs.
    // Broken ends keep the silhouette ancient rather than uniformly pristine.
    for (const side of [-1, 1]) {
      for (let i=0; i<5; i++) {
        const z=8-i*7, x=side*(9.5+i*.55);
        mesh(hex, i===3 ? dark : stone, this.group, [x,h(x,z)+.65,z],
          [1.1,1.3,3.5],[0,0,side*.04]);
        if(i<4) mesh(box, edge, this.group, [x,h(x,z)+1.35,z], [.16,.13,6.3]);
      }
      mesh(wedge,obsidian,this.group,[side*37,h(side*37,4)+6,4],[3.5,13,3.5],[0,.4,side*.19]);
    }
    // Foreground fragments, eroded carved remains, and thin ground fissures.
    for (let i=0;i<34;i++) {
      const a=i*2.39996,r=11+(i*13%42),x=Math.cos(a)*r,z=-20+Math.sin(a)*r;
      if (Math.abs(x)<6 && z> -13) continue;
      const size=.65+(i%5)*.38;
      mesh(rocks[i%3],i%3?basalt:stone,this.group,[x,h(x,z)-.15,z],[size*2,size*.85,size*1.35],[i*.3,i*.7,0]);
      if(i%6===0) mesh(box,edge,this.group,[x,h(x,z)+.4,z],[.22,2.3,.24],[.3,i*.8,.9]);
    }
    // Screen-near gravel and fractured slabs give tangible scale without adding
    // draw calls after batching. Keep the central camera flight path clear.
    for (let i=0; i<145; i++) {
      const a=i*2.39996, r=5+(i*17%44), x=Math.cos(a)*r, z=12+Math.sin(a)*r;
      if (Math.abs(x)<3.5 && z>-12) continue;
      const size=.12 + (i%7)*.11;
      mesh(rocks[i%3], basalt, this.group, [x,h(x,z)+size*.11,z],
        [size*1.6,size*.58,size], [i*.21,i*.73,i*.13]);
    }
    for (const side of [-1,1]) {
      for (let i=0;i<6;i++) {
        const x=side*(14+i*3.5),z=10-i*5.2, sz=1.4+(i%3)*.4;
        mesh(rocks[(i+1)%3], basalt, this.group, [x,h(x,z)-.1,z], [sz*2.2,sz*.65,sz*1.3], [.1,i*.8,side*.13]);
      }
    }
    for(let i=0;i<12;i++) {
      const x=-25+i*4.3,z=6-Math.sin(i*.83)*7;
      mesh(box,i%4===0?glow:dormant,this.group,[x,h(x,z)+.08,z],[4,.045,.08],[0,.3*Math.cos(i),0]);
    }
    // Build the walkable inner districts beyond the existing entrance. This does
    // not alter the exterior or the current cinematic camera path.
    this.innerCity = new THREE.Group();
    this.innerCity.name = 'Inner Etherian City';
    this.group.add(this.innerCity);
    buildInnerCity({ group: this.innerCity, mesh, stone, dark, obsidian, edge, glow, dormant, crystal, crystalViolet, ground });
    // A genuine gently descending stone causeway joins the gate's raised base
    // to the lower inner-city terrain. No camera movement or portal geometry is
    // changed. Dimensions are in the same local units as the existing city.
    const rampPitch = -Math.atan2(6.7, 41);
    mesh(bevelBox, stone, this.innerCity, [0,-6.26,-81.5], [8.8,.42,41], [rampPitch,0,0]);
    for (const side of [-1,1]) {
      mesh(box,dormant,this.innerCity,[side*4.18,-5.99,-81.5],[.08,.06,40.5],[rampPitch,0,0]);
    }

    this.perimeter = buildCityPerimeter({ group: this.group, innerCity: this.innerCity, mesh, stone, dark, obsidian, edge, h });
    this.ancientArchive = buildAncientArchive({ mesh, stone, dark, obsidian, edge, glow, dormant, crystal, crystalViolet });
    this.innerCity.add(this.ancientArchive);
    this.archiveSeal = this.ancientArchive.userData.entranceSeal;
    this.archiveInterior = buildArchiveInterior({ mesh, stone, dark, obsidian, edge, glow, dormant, crystal, crystalViolet });
    this.ancientArchive.add(this.archiveInterior);
    // The current camera ends outside the gate. Keep the new district isolated
    // until a later exploration sequence enters it; this also preserves the
    // approved exterior composition and avoids cross-city transparent sorting.
    this.innerCity.visible = false;

    // Layered horizon haze: actual translucent geometry between depth planes.
    const mistCanvas = document.createElement('canvas');
    mistCanvas.width = 32; mistCanvas.height = 128;
    const ctx = mistCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.8)');
    grad.addColorStop(0.75, 'rgba(255,255,255,0.8)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 32, 128);
    this.mistTexture = new THREE.CanvasTexture(mistCanvas);
    const mistGeo = new THREE.PlaneGeometry(1000, 38);
    for (const [z, opacity] of [[-31,.08],[-58,.16],[-86,.24]]) {
      const fog = new THREE.MeshBasicMaterial({color:0x71869b, map:this.mistTexture, transparent:true, opacity, depthWrite:false, side:THREE.DoubleSide});
      fog.userData.baseOpacity = opacity; this.materials.push(fog);
      mesh(mistGeo, fog, this.group, [0,5,z]);
    }
    // Thin real spatial haze between inner districts, kept subtle and scoped to
    // the inner city rather than changing fog in the approved space scenes.
    for (const [z, opacity] of [[-205,.055],[-270,.075]]) {
      const fog = new THREE.MeshBasicMaterial({ color:0x71869b, map:this.mistTexture, transparent:true, opacity, depthWrite:false, side:THREE.DoubleSide });
      fog.userData.baseOpacity = opacity; this.materials.push(fog);
      mesh(mistGeo, fog, this.innerCity, [0,7,z]);
    }
    // Merge static architectural pieces by material: a handful of draws rather than
    // hundreds of individual meshes, while retaining real geometry and parallax.
    this.group.updateMatrixWorld(true);
    const inverse = this.group.matrixWorld.clone().invert();
    const byMaterial = new Map();
    const originals = [];
    const isIn = (object, ancestor) => {
      for (let p=object.parent; p; p=p.parent) if (p === ancestor) return true;
      return false;
    };
    this.group.traverse(o => {
      if (!o.isMesh || isIn(o, this.innerCity) || o === this.gatePanel) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
      if (!byMaterial.has(o.material)) byMaterial.set(o.material, []);
      byMaterial.get(o.material).push(geo);
      originals.push(o);
    });
    for (const o of originals) o.parent.remove(o);
    for (const [material, parts] of byMaterial) {
      const merged = mergeGeometries(parts, false);
      parts.forEach(g => g.dispose());
      this.geometries.add(merged);
      const batched = new THREE.Mesh(merged, material);
      // A single shadow light, with only opaque surfaces participating.
      batched.receiveShadow = [stone, edge, dark, obsidian, basalt, ground].includes(material);
      batched.castShadow = [stone, edge, dark, obsidian, basalt].includes(material);
      this.group.add(batched);
    }
    // Batch the inner district separately so it can be revealed later without
    // changing the existing shot, while still keeping draw calls predictable.
    const innerParts = new Map();
    const innerOriginals = [];
    this.innerCity.traverse(o => {
      if (!o.isMesh || isIn(o, this.ancientArchive)) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
      if (!innerParts.has(o.material)) innerParts.set(o.material, []);
      innerParts.get(o.material).push(geo);
      innerOriginals.push(o);
    });
    for (const o of innerOriginals) o.parent.remove(o);
    for (const [material, parts] of innerParts) {
      const merged = mergeGeometries(parts, false);
      parts.forEach(g => g.dispose());
      this.geometries.add(merged);
      const batched = new THREE.Mesh(merged, material);
      batched.receiveShadow = [stone, edge, dark, obsidian, ground].includes(material);
      batched.castShadow = [stone, edge, dark, obsidian].includes(material);
      this.innerCity.add(batched);
    }
    // Archive is batched independently in its own local coordinates so it stays
    // movable and extendable when its interior is developed later.
    const archiveInverse = this.ancientArchive.matrixWorld.clone().invert();
    const archiveParts = new Map(), archiveOriginals = [];
    this.ancientArchive.traverse(o => {
      if (!o.isMesh || isIn(o, this.archiveInterior) || isIn(o, this.archiveSeal)) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(archiveInverse, o.matrixWorld));
      if (!archiveParts.has(o.material)) archiveParts.set(o.material, []);
      archiveParts.get(o.material).push(geo);
      archiveOriginals.push(o);
    });
    for (const o of archiveOriginals) o.parent.remove(o);
    for (const [material, parts] of archiveParts) {
      const merged = mergeGeometries(parts, false);
      parts.forEach(g => g.dispose());
      this.geometries.add(merged);
      const batched = new THREE.Mesh(merged, material);
      batched.name = 'Archive · ' + (material.name || material.color?.getHexString() || 'material');
      batched.receiveShadow = [stone, edge, dark, obsidian].includes(material);
      batched.castShadow = [stone, edge, dark, obsidian].includes(material);
      this.ancientArchive.add(batched);
    }
    // Batch the original seal independently, so only its existing pieces move.
    const sealParts = new Map(), sealOriginals = [];
    const sealInverse = this.archiveSeal.matrixWorld.clone().invert();
    this.archiveSeal.traverse(o => {
      if (!o.isMesh) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(sealInverse, o.matrixWorld));
      if (!sealParts.has(o.material)) sealParts.set(o.material, []);
      sealParts.get(o.material).push(geo); sealOriginals.push(o);
    });
    sealOriginals.forEach(o => o.parent.remove(o));
    for (const [material, parts] of sealParts) {
      const geometry = mergeGeometries(parts, false); parts.forEach(g => g.dispose());
      this.geometries.add(geometry);
      const o = new THREE.Mesh(geometry, material); o.castShadow = o.receiveShadow = true;
      this.archiveSeal.add(o);
    }
    // Interior-only material instances avoid changing the approved exterior and
    // inherit the same maps, fade rules and disposal lifecycle as their originals.
    const archiveMaterials = new Map();
    for (const original of [stone, edge, dark, obsidian, glow, dormant, crystal, crystalViolet]) {
      const copy = original.clone();
      copy.name = 'Interior · ' + (original.name || original.color.getHexString());
      copy.userData = { ...original.userData };
      if (original === crystal) { copy.roughness = .18; copy.userData.baseOpacity = .68; copy.emissiveIntensity = .30; }
      if (original === crystalViolet) { copy.roughness = .23; copy.userData.baseOpacity = .62; copy.emissiveIntensity = .27; }
      if (original === edge) { copy.roughness = .48; copy.metalness = .62; }
      this.materials.push(copy); archiveMaterials.set(original, copy);
      if ([stone, edge, obsidian, crystal, crystalViolet].includes(original)) {
        this.envMaterials.push(copy);
        if (this.envTarget) { copy.envMap = this.envTarget.texture; copy.envMapIntensity = .38; }
      }
    }
    this.archiveInterior.traverse(o => { if (o.isMesh && archiveMaterials.has(o.material)) o.material = archiveMaterials.get(o.material); });
    const interiorMat = m => archiveMaterials.get(m) || m;
    const interiorArgs = { mesh, stone: interiorMat(stone), dark: interiorMat(dark), obsidian: interiorMat(obsidian), edge: interiorMat(edge), glow: interiorMat(glow), dormant: interiorMat(dormant), crystal: interiorMat(crystal), crystalViolet: interiorMat(crystalViolet) };
    // Separate batching keeps the room modular and avoids hundreds of draws.
    const interiorInverse = this.archiveInterior.matrixWorld.clone().invert();
    const interiorParts = new Map(), interiorOriginals = [];
    this.archiveInterior.traverse(o => {
      if (!o.isMesh) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(interiorInverse, o.matrixWorld));
      if (!interiorParts.has(o.material)) interiorParts.set(o.material, []);
      interiorParts.get(o.material).push(geo); interiorOriginals.push(o);
    });
    for (const o of interiorOriginals) o.parent.remove(o);
    for (const [material, parts] of interiorParts) {
      const merged = mergeGeometries(parts, false);
      parts.forEach(g => g.dispose()); this.geometries.add(merged);
      const batched = new THREE.Mesh(merged, material);
      batched.name = 'Hall of Relics · ' + (material.name || material.color?.getHexString() || 'material');
      // Architectural crystal was otherwise drawn before the depth-writing room
      // batches during the city transition, making the specimens disappear.
      if ([interiorMat(crystal), interiorMat(crystalViolet)].includes(material)) batched.renderOrder = 12;
      batched.receiveShadow = [stone, edge, dark, obsidian].map(interiorMat).includes(material);
      batched.castShadow = [stone, edge, dark, obsidian].map(interiorMat).includes(material);
      this.archiveInterior.add(batched);
    }
    // Retain a named group per relic. Merge each item's material-compatible
    // pieces locally: geometry stays independently manageable for later curation.
    this.etherianRelics = buildEtherianRelics(interiorArgs);
    this.archiveInterior.add(this.etherianRelics);
    this.group.updateMatrixWorld(true);
    for (const exhibit of this.etherianRelics.children) {
      if (!exhibit.isGroup) continue;
      const inverseExhibit = exhibit.matrixWorld.clone().invert();
      const pieces = new Map(), originals = [];
      exhibit.traverse(o => {
        if (!o.isMesh) return;
        const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverseExhibit, o.matrixWorld));
        if (!pieces.has(o.material)) pieces.set(o.material, []);
        pieces.get(o.material).push(geo); originals.push(o);
      });
      for (const o of originals) o.parent.remove(o);
      for (const [material, parts] of pieces) {
        const merged = mergeGeometries(parts, false);
        parts.forEach(g => g.dispose()); this.geometries.add(merged);
        const batched = new THREE.Mesh(merged, material);
        batched.name = exhibit.name + ' · detail';
        if ([interiorMat(crystal), interiorMat(crystalViolet)].includes(material)) batched.renderOrder = 12;
        batched.receiveShadow = [stone, edge, dark, obsidian].map(interiorMat).includes(material);
        batched.castShadow = [stone, edge, dark, obsidian].map(interiorMat).includes(material);
        exhibit.add(batched);
      }
    }
    // The core is an independent static object on the original central pedestal.
    // Batch its fixed pieces per material, keeping the named group extendable.
    this.etherianCore = buildEtherianCore(interiorArgs);
    this.archiveInterior.add(this.etherianCore);
    this.group.updateMatrixWorld(true);
    const coreInverse = this.etherianCore.matrixWorld.clone().invert();
    const coreParts = new Map(), coreOriginals = [];
    this.etherianCore.traverse(o => {
      if (!o.isMesh) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(coreInverse, o.matrixWorld));
      if (!coreParts.has(o.material)) coreParts.set(o.material, []);
      coreParts.get(o.material).push(geo); coreOriginals.push(o);
    });
    for (const o of coreOriginals) o.parent.remove(o);
    for (const [material, parts] of coreParts) {
      const merged = mergeGeometries(parts, false);
      parts.forEach(g => g.dispose()); this.geometries.add(merged);
      const batched = new THREE.Mesh(merged, material);
      batched.name = 'Etherian Core · ' + (material.name || material.color?.getHexString() || 'material');
      // Shared architectural batches are transparent during the exterior
      // transition. Draw the stationary core afterward; its crystal last, while
      // retaining depth testing against the chamber and metal armature.
      batched.renderOrder = (material === interiorMat(crystal) || material === interiorMat(crystalViolet)) ? 12 : 11;
      batched.receiveShadow = [stone, edge, dark, obsidian].map(interiorMat).includes(material);
      batched.castShadow = [stone, edge, dark, obsidian].map(interiorMat).includes(material);
      this.etherianCore.add(batched);
    }
    // This bounded, non-shadow-casting display rig is switched on only while
    // the existing camera is physically inside the archive. Point ranges are in
    // world units: the whole civilization is scaled to 0.012. Keeping it off
    // outside prevents light leaking through the walls into the approved city.
    this.archiveLighting = new THREE.Group();
    this.archiveLighting.name = 'Archive · static exhibition lighting';
    this.archiveLighting.visible = false;
    this.archiveInterior.add(this.archiveLighting);
    const archiveFill = (name, color, power, range, position) => {
      const l = new THREE.PointLight(color, power, range, 2);
      l.name = name; l.position.set(...position); this.archiveLighting.add(l);
    };
    archiveFill('Atrium upper volume', 0x9aafc9, .007, .24, [0,15,-4]);
    archiveFill('Atrium entrance and floor', 0x789ab7, .003, .16, [0,2,1]);
    archiveFill('West repository', 0x69a7b9, .0035, .095, [-19,-.5,0]);
    archiveFill('East historical gallery', 0x95a5b9, .0035, .095, [19,-.5,0]);
    archiveFill('Core cool key', 0x8cbbd0, .00028, .034, [-1.1,-2.0,-11.9]);
    archiveFill('Core violet rim', 0x8173ae, .00012, .026, [1.05,-2.8,-12.4]);
    this._archiveCamera = new THREE.Vector3();
    // Sparse suspended motes give the air another layer of real spatial depth.
    const dustPositions = [];
    for (let i = 0; i < 180; i++) {
      dustPositions.push(Math.sin(i*61.7)*42, 1 + (i*7.93 % 23), -12 + Math.cos(i*23.1)*48);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dustPositions, 3));
    this.geometries.add(dustGeo);
    this.dustMaterial = new THREE.PointsMaterial({ color: 0x91c5da, size: .0015, transparent: true, opacity: .35, depthWrite: false, sizeAttenuation: true });
    this.dustMaterial.userData.baseOpacity = .35;
    this.materials.push(this.dustMaterial);
    this.group.add(new THREE.Points(dustGeo, this.dustMaterial));
    const innerDust = [];
    for (let i=0; i<160; i++) innerDust.push(Math.sin(i*37.1)*40, -2+(i*9.13%24), -100-(i*13.47%190));
    const innerDustGeo = new THREE.BufferGeometry();
    innerDustGeo.setAttribute('position', new THREE.Float32BufferAttribute(innerDust, 3));
    this.geometries.add(innerDustGeo);
    this.innerCity.add(new THREE.Points(innerDustGeo, this.dustMaterial));
    this.group.add(new THREE.HemisphereLight(0x9eb6c6, 0x161728, 2.4));
    const key = new THREE.DirectionalLight(0xb4d1ea, 3.0);
    key.position.set(-25,55,25);
    const target = new THREE.Object3D(); target.position.set(0,2,-38);
    this.group.add(target); key.target = target;
    key.shadow.mapSize.set(isCoarse ? 512 : 1024, isCoarse ? 512 : 1024);
    Object.assign(key.shadow.camera, { left: -1.3, right: 1.3, top: 1.3, bottom: -1.3, near: .01, far: 2.5 });
    key.shadow.bias = -.00018; key.shadow.normalBias = .001; key.shadow.radius = 2;
    key.shadow.autoUpdate = false;
    this.keyLight = key;
    this.group.add(key);
    const rim = new THREE.DirectionalLight(0x697db0, 1.25); rim.position.set(25,15,-40);
    rim.target = target; this.group.add(rim);
    // Restrained warm focal light at the recessed entrance; no shadow map.
    const sanctuaryLight = new THREE.PointLight(0xc8a77f, .05, .34, 2);
    sanctuaryLight.position.set(0, h(0,-65)+10, -60);
    this.group.add(sanctuaryLight);
    this.flightPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-5, 30, 72), new THREE.Vector3(-3, 23, 52),
      new THREE.Vector3(1, 14, 29), new THREE.Vector3(2.5, 10, 8),
      new THREE.Vector3(1.5, 8, -12), new THREE.Vector3(0, 8.5, -23),
    ], false, 'centripetal');
    this.lookPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 8, -37), new THREE.Vector3(0, 9, -39),
      new THREE.Vector3(1, 9, -42), new THREE.Vector3(0, 9, -49),
      new THREE.Vector3(0, 10, -57), new THREE.Vector3(0, 11, -65),
    ], false, 'centripetal');
    // Starts exactly at the existing exterior shot. These local coordinates are
    // actual city space: through the framed portal, then down the avenue.
    this.innerFlightPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,8.5,-23), new THREE.Vector3(0,6,-42),
      new THREE.Vector3(0,3.4,-56), new THREE.Vector3(0,3,-66),
      new THREE.Vector3(0,3,-75), new THREE.Vector3(3,3,-88),
      new THREE.Vector3(9,3,-106), new THREE.Vector3(4,4,-126),
      new THREE.Vector3(0,4,-145), new THREE.Vector3(0,5,-157),
      new THREE.Vector3(0,5,-172), new THREE.Vector3(0,8,-187),
      new THREE.Vector3(2,8,-205), new THREE.Vector3(0,9,-220),
    ], false, 'centripetal');
    this.innerLookPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,11,-65), new THREE.Vector3(0,7,-70),
      new THREE.Vector3(0,6,-76), new THREE.Vector3(0,5,-88),
      new THREE.Vector3(2,6,-100), new THREE.Vector3(4,8,-119),
      new THREE.Vector3(3,8,-137), new THREE.Vector3(0,7,-158),
      new THREE.Vector3(0,7,-169), new THREE.Vector3(0,8,-182),
      new THREE.Vector3(0,9,-205), new THREE.Vector3(0,9,-250),
      new THREE.Vector3(0,10,-286), new THREE.Vector3(0,11,-291),
    ], false, 'centripetal');
    // Archive-local positions/targets: the first pose matches the end of the
    // established inner-city path exactly; the last looks into the actual core.
    this.archiveStops = [
      [[69,9,122],[69,10,51]],
      // Visit the existing inner sanctum, cross its open entrance and emerge
      // beyond its rear, then turn toward the archive instead of cutting away.
      [[69,5,80],[69,8,45]],
      [[69,4,62],[69,5,25]],
      [[69,4,33],[69,5,10]],
      [[69,4,33],[0,6,29]],
      [[58,5,30],[0,8,25]],
      [[35,6,30],[0,10,10]],
      [[0,4,29],[0,5,8]],
      [[0,-1.7,18],[0,-1.7,-4]],
      [[0,-1.7,18],[0,-1.7,-4]],
      [[0,-1.7,2.8],[0,-2.5,-10]],
      [[0,-1.7,-2.0],[0,-2.5,-10]],
      [[6,-1.7,-2.0],[16,3,-3]],
      [[17,-1.7,-2.0],[20.5,-3.3,-1.1]],
      [[17,-1.7,-2.0],[20.5,-3.3,-7.2]],
      [[6,-1.7,-2.0],[-20,-1,3]],
      [[-6,-1.7,-2.0],[-20,-2,3]],
      [[-17,-1.7,-2.0],[-20,-2,3]],
      [[-17,-1.7,-2.0],[-20,-2.6,-3]],
      [[-17,-1.7,-2.0],[-20.5,-3.5,-7.2]],
      [[-6,-1.7,-2.0],[0,0,-11]],
      [[0,-1.7,-5],[0,-1,-13.3]],
      [[0,-2.65,-10.8],[0,-2.98,-13.3]],
    ].map(([p,t]) => ({ pos: new THREE.Vector3(...p), target: new THREE.Vector3(...t) }));
    this.group.visible = false;
    this.group.updateMatrixWorld(true);
  }

  update(visibility, gateOpen = 0, camera = null, archiveOpen = 0) {
    this.archiveSeal.position.y = 26 * THREE.MathUtils.clamp(archiveOpen, 0, 1);
    if (camera && visibility > .98) {
      this._archiveCamera.copy(camera.position);
      this.ancientArchive.worldToLocal(this._archiveCamera);
      const p = this._archiveCamera;
      this.archiveLighting.visible = Math.abs(p.x) < 26 && p.y > -6 && p.y < 23 && p.z > -14 && p.z < 9;
    } else this.archiveLighting.visible = false;
    this.gatePanel.position.y = 8 + 20 * THREE.MathUtils.clamp(gateOpen, 0, 1);
    this.innerCity.visible = visibility > .98 && gateOpen > .01;
    this.group.visible = visibility > 0.001;
    const cast = visibility > .98;
    if (cast !== this.keyLight.castShadow) {
      this.keyLight.castShadow = cast;
      if (cast) this.keyLight.shadow.needsUpdate = true;
    }
    for (const m of this.materials) {
      m.opacity = (m.userData.baseOpacity ?? 1) * visibility;
      // Opaque geometry writes depth once the transition has completed.
      m.depthWrite = m.userData.baseOpacity == null && visibility > 0.98;
    }
  }

  archivePose(progress) {
    const i = Math.min(Math.floor(progress), this.archiveStops.length - 2);
    const f = THREE.MathUtils.clamp(progress - i, 0, 1);
    const a = this.archiveStops[i], b = this.archiveStops[i+1];
    const pos = this._cameraPos.copy(a.pos).lerp(b.pos, f);
    const target = this._cameraTarget.copy(a.target).lerp(b.target, f);
    this.ancientArchive.localToWorld(pos); this.ancientArchive.localToWorld(target);
    const up = this._cameraUp.set(0,1,0).applyQuaternion(this.group.quaternion);
    return { pos, target, up };
  }

  cameraPose(travel, isDesktop, pointer, parallax, innerTravel = 0) {
    const inside = THREE.MathUtils.clamp(innerTravel, 0, 1);
    const t = THREE.MathUtils.clamp(travel, 0, 1);
    // A continuous centripetal path: wide above the approach, descending over
    // the processional avenue, then between the observatories toward the shrine.
    // Curves are in the existing city-local coordinate system and use one camera.
    const pos = inside > 0 ? this.innerFlightPath.getPointAt(inside, this._cameraPos) : this.flightPath.getPoint(t, this._cameraPos);
    const target = inside > 0 ? this.innerLookPath.getPointAt(inside, this._cameraTarget) : this.lookPath.getPoint(t, this._cameraTarget);
    if (parallax) {
      // Reduce parallax during the close pass so pointer input cannot steer into
      // masonry or overpower the scroll-driven motion.
      const strength = inside > 0 ? .045 : THREE.MathUtils.lerp(.32, .10, t);
      pos.x += pointer.x * strength;
      pos.y += pointer.y * strength * .4;
      target.x += pointer.x * strength * .35;
    }
    this.group.localToWorld(pos);
    this.group.localToWorld(target);
    const up = this._cameraUp.set(0,1,0).applyQuaternion(this.group.quaternion);
    return { pos, target, up };
  }

  dispose() {
    this.disposed = true;
    this.envTarget?.dispose();
    this.keyLight.shadow.dispose();
    this.pbrTextures.forEach(t => t.dispose());
    this.geometries.forEach(g => g.dispose());
    this.materials.forEach(m => m.dispose());
    this.mistTexture.dispose();
    this.mineralTexture.dispose();
    this.reliefTexture.dispose();
  }
}
