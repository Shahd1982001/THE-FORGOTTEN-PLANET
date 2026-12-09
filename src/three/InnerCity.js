import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Inner Etherian city. Local coordinates are shared with the exterior; the gate
 * is at z=-65 and this district unfolds beyond it. All components are genuine
 * meshes: Civilization batches the static pieces by shared material afterwards. */
export function buildInnerCity({ group, mesh, stone, dark, obsidian, edge, glow, dormant, crystal, crystalViolet, ground }) {
  const box = new RoundedBoxGeometry(1, 1, 1, 1, .018);
  const slab = new THREE.BoxGeometry(1,1,1);
  const rock = new THREE.IcosahedronGeometry(1,2);
  const rp = rock.attributes.position;
  for (let i=0;i<rp.count;i++) {
    const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i);
    const n=1+.12*Math.sin(x*7.3+z*4.2)*Math.cos(y*6.7-z*2.4);
    rp.setXYZ(i,x*n,y*n,z*n);
  }
  rock.computeVertexNormals();
  const shard = new THREE.OctahedronGeometry(1,0);
  const ring = new THREE.TorusGeometry(1,.045,8,80);
  const at = (g,m,p,s,r) => mesh(g,m,group,p,s,r);
  const hash = (n) => {const v=Math.sin(n*127.31+71.7)*43758.5453;return v-Math.floor(v);};
  const terrainY = (x,z) => -10 + Math.sin(x*.056)*1.3 + Math.cos(z*.05)*.7 + Math.sin(x*.13+z*.09)*.35;
  // An uneven volcanic basin extends behind the exterior gate, with a sloping
  // transition to the original terrain. It is geometry, not a background plane.
  const terrain = new THREE.PlaneGeometry(255,280,100,112);
  terrain.rotateX(-Math.PI/2);
  const pos=terrain.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),z=pos.getZ(i)-235;
    pos.setY(i,terrainY(x,z));
  }
  terrain.computeVertexNormals();
  at(terrain,ground,[0,0,-235]);
  // An arch is a thick extrusion with a real, open passage through the mesh.
  const archShape=new THREE.Shape();
  archShape.moveTo(-1,0); archShape.lineTo(-1,1.45); archShape.lineTo(-.76,1.83);
  archShape.lineTo(0,2.10); archShape.lineTo(.76,1.83); archShape.lineTo(1,1.45);
  archShape.lineTo(1,0); archShape.closePath();
  const hole=new THREE.Path();
  hole.moveTo(-.65,.01); hole.lineTo(.65,.01); hole.lineTo(.65,1.24);
  hole.lineTo(0,1.65); hole.lineTo(-.65,1.24); hole.closePath();
  archShape.holes.push(hole);
  const arch=new THREE.ExtrudeGeometry(archShape,{depth:.22,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2});
  arch.computeVertexNormals();
  // Frames, reveals and dark voids are spatially separated. Small variations are
  // deterministic so rebuilding the scene never causes visual popping.
  const pier=(x,y,z,height,width,variant=0) => {
    const lean=(hash(variant+1)-.5)*.025;
    at(box,dark,[x,y+.42,z],[width*1.65,.85,width*1.48]);
    at(box,stone,[x,y+.96,z],[width*1.40,.24,width*1.26]);
    at(box,obsidian,[x,y+height*.5+1,z],[width,height,width],[0,0,lean]);
    for(const side of [-1,1]) {
      at(box,stone,[x+side*width*.54,y+height*.52+1,z+width*.34],[.21,height*.93,.22],[0,0,lean]);
      at(box,edge,[x+side*width*.25,y+height*.52+1,z+width*.51],[.065,height*.84,.07]);
    }
    at(box,stone,[x,y+height+1.03,z],[width*1.46,.42,width*1.4]);
    at(box,edge,[x,y+height+1.30,z],[width*1.68,.12,width*1.55]);
    for(let n=0;n<3;n++) at(box,dark,[x,y+2.5+n*.52,z+width*.52],[width*.57,.08,.055]);
  };
  const platform=(x,y,z,w,d,levels=2) => {
    for(let n=0;n<levels;n++) {
      at(box,n===0?dark:stone,[x,y+n*.65,z],[w-n*.8, .72,d-n*.65]);
      at(box,edge,[x,y+n*.65+.38,z+d*.5-n*.3],[w-n*.9,.08,.12]);
    }
    // fractured skirts partially buried in the sloping ground
    for (let n=0;n<Math.floor(w/5);n++) {
      const xx=x-w*.45+n*4.8;
      at(rock,stone,[xx,y-.6,z+d*.46],[1.7,.65,1],[.1,n*.7,.08]);
    }
  };
  const stairs=(x,y,z,width,count=9,step=.47) => {
    for(let i=0;i<count;i++) {
      const w=width-i*.06;
      at(box,i%4===0?dark:stone,[x,y+i*step,z-i*1.05],[w,step+.08,1.18]);
      if(i%3===0) at(box,edge,[x,y+i*step+step*.53,z-i*1.05+.55],[w-.2,.06,.08]);
    }
  };
  const rail=(x1,x2,y,z,broken=false) => {
    const mid=(x1+x2)*.5, length=x2-x1;
    at(box,stone,[mid,y,z],[length,.28,.36]);
    for(let x=x1+.5;x<x2;x+=1.7) {
      if(broken && x>x1+length*.58 && x<x1+length*.76) continue;
      at(box,edge,[x,y+.55,z],[.13,1.0,.13]);
    }
    if(broken) {
      at(box,edge,[x1+length*.27,y+1.05,z],[length*.54,.13,.14]);
      at(box,edge,[x1+length*.88,y+1.05,z],[length*.24,.13,.14]);
    } else at(box,edge,[mid,y+1.05,z],[length,.13,.14]);
  };
  const glyph=(x,y,z,size,lit=false) => {
    const m=lit?glow:edge;
    at(box,m,[x,y,z],[.055*size,1.05*size,.06],[0,0,.42]);
    at(box,m,[x+.3*size,y+.18*size,z],[.055*size,.7*size,.06],[0,0,-.55]);
    at(box,m,[x-.2*size,y-.48*size,z],[.20*size,.20*size,.06],[0,0,.78]);
  };
  const passage=(x,y,z,w,height,depth,material=stone) => {
    at(arch,material,[x,y,z],[w/2,height/2.1,depth/.22]);
    // Insets behind the outer arch produce a deep, traversable architectural reveal.
    at(arch,edge,[x,y+.04,z+.04],[w*.36,height*.37,.55/.22]);
  };
  // Multi-storey structures built from open arcades, actual columns, balconies,
  // roof terraces and layered ribs. Open arcades are not fake window textures.
  const hall=(x,z,w,d,height,variant=0,kind='public') => {
    const y=-7.5;
    platform(x,y,z,w+5,d+5,3);
    const floor=y+1.55;
    const front=z+d/2;
    const bayCount=Math.max(3,Math.floor(w/5));
    const bay=w/bayCount;
    // Floor slabs are supported by visible pillars; side and rear walls enclose
    // the hall while the front arcade stays open and has physical depth.
    at(box,dark,[x,floor+.15,z],[w,.4,d]);
    for(const side of [-1,1]) {
      at(box,obsidian,[x+side*(w/2-.5),floor+height*.40,z],[1,height*.8,d]);
      for(let k=0;k<4;k++) {
        const zz=z-d*.36+k*d*.24;
        at(box,stone,[x+side*(w/2+.05),floor+height*.38,zz],[.45,height*.76,.55]);
      }
    }
    at(box,dark,[x,floor+height*.4,z-d*.5+.5],[w,height*.8,1]);
    for(let i=0;i<=bayCount;i++) {
      const px=x-w/2+i*bay;
      pier(px,floor,front-.5,height*.45,1.0,variant*30+i);
    }
    for(let i=0;i<bayCount;i++) {
      const px=x-w/2+(i+.5)*bay;
      passage(px,floor+.12,front-.85,bay*.98,height*.52,1.8);
      if(i%2===0) glyph(px,floor+height*.4,front+1.1,.7,(variant+i)%7===0);
    }
    at(box,stone,[x,floor+height*.53,z],[w+1,.7,d+1]);
    at(box,edge,[x,floor+height*.57,front+.55],[w+1,.12,.14]);
    rail(x-w/2+.4,x+w/2-.4,floor+height*.56,front+.65,variant%4===0);
    // Upper level: narrower recessed façade, deep windows, a roof and side wings.
    const upperW=w*.74, upperD=d*.65;
    at(box,obsidian,[x,floor+height*.73,z-.8],[upperW,height*.4,upperD]);
    for(let i=0;i<bayCount;i++) {
      const px=x-upperW*.45+i*(upperW*.9/(bayCount-1));
      at(box,dark,[px,floor+height*.73,z+upperD/2-.65],[bay*.42,height*.25,.18]);
      at(box,stone,[px-bay*.24,floor+height*.73,z+upperD/2-.45],[.14,height*.32,.28]);
      at(box,edge,[px,floor+height*.62,z+upperD/2-.38],[bay*.35,.10,.16]);
    }
    at(box,stone,[x,floor+height*.95,z-.8],[upperW+2,.55,upperD+2]);
    for(const side of [-1,1]) {
      pier(x+side*(upperW*.48),floor+height*.95,z+upperD*.3,3, .7,variant+side*9);
      at(box,edge,[x+side*upperW*.50,floor+height*.7,front+.08],[.13,height*.34,.14]);
    }
    // Roofline varies by district; none relies on a single primitive silhouette.
    if(kind==='residential') {
      for(let j=0;j<3;j++) {
        const xx=x+(j-1)*upperW*.25;
        at(box,dark,[xx,floor+height+2+j*.4,z-1],[upperW*.20,4+j*.8,upperD*.32]);
        at(box,stone,[xx,floor+height+4+j*.8,z-1],[upperW*.23,.3,upperD*.35]);
        at(box,dormant,[xx,floor+height+2+j*.4,z+upperD*.16],[.06,2.8,.08]);
      }
    } else {
      at(box,dark,[x,floor+height+1.6,z-1],[upperW*.68,3,upperD*.45]);
      for(let j=-2;j<=2;j++) at(box,stone,[x+j*upperW*.13,floor+height+2.2,z+upperD*.14],[.24,4,.38]);
      at(box,edge,[x,floor+height+3.8,z-1],[upperW*.7,.18,upperD*.5]);
    }
    stairs(x,y-1,front+8,w*.44,7,.44);
  };
  // Central civic basin: broad paved plaza, raised processional margins and
  // floor channels physically integrated into the paving rather than neon lines.
  platform(0,-8,-223,78,65,2);
  for(let row=0;row<16;row++) for(let col=0;col<15;col++) {
    const x=(col-7)*4.6,z=-193-row*3.8;
    const n=row*31+col;
    if(hash(n)>.955) continue;
    at(box,hash(n+8)>.78?dark:stone,[x,-7.1+(hash(n+4)-.5)*.045,z],[4.35,.18,3.55],[0,(hash(n+2)-.5)*.015,0]);
  }
  for(const side of [-1,1]) {
    at(box,dormant,[side*10,-6.96,-222],[.11,.05,53]);
    at(box,glow,[side*10,-6.95,-212],[.055,.055,8]);
    for(let n=0;n<7;n++) {
      const z=-202-n*6.7;
      pier(side*34,-6.7,z,8+(n%3)*1.1,1.15,n+side*50);
      if(n<6) at(box,edge,[side*34,-6.2,z-3.35],[.16,.18,6.4]);
    }
  }
  // Ceremonial route from the back of the exterior gate into the inner basin.
  // Layered broad platforms step gently down, providing a later walkable route.
  for(let n=0;n<18;n++) {
    const z=-136-n*3.1, y=-8.1;
    at(box,n%4===0?dark:stone,[0,y,z],[17,.45,3.0]);
    for(const side of [-1,1]) {
      at(box,edge,[side*8.35,y+.26,z],[.10,.09,2.9]);
      if(n%3===0) {
        const x=side*13; pier(x,y,z,7+(n%4),.85,n*side+70);
        at(rock,stone,[x+side*1.6,y-.2,z],[1.7,1.2,1.4],[.1,n*.4,side*.2]);
      }
    }
  }
  // The great processional gateway: two fully supported, nested arches with
  // elevated viewing galleries, broken parapets and a monumental stair.
  platform(0,-9,-164,43,14,3);
  for(const side of [-1,1]) {
    pier(side*15,-7,-164,20,2.1,side+83);
    pier(side*20,-7,-167,15,1.5,side+97);
    at(box,stone,[side*17.3,10,-164],[9,.65,6]);
    rail(side<0?-21:13,side<0?-13:21,10.5,-160,side>0);
    glyph(side*15,1,-161.8,1.6,false);
  }
  passage(0,-6,-163,26,25,4.6,stone);
  passage(0,-5.8,-166,21,21,3.5,obsidian);
  at(box,stone,[0,19,-164],[30,.85,6]);
  at(box,edge,[0,19.55,-160.7],[30,.18,.16]);
  stairs(0,-9,-151,20,6,.38);
  // Public district to the west; dwellings and observatories to the east.
  hall(-55,-204,32,23,24,1,'public');
  hall(-60,-241,27,21,19,2,'public');
  hall(55,-201,26,20,22,3,'residential');
  hall(62,-231,23,19,27,4,'residential');
  hall(52,-257,25,20,20,5,'residential');
  hall(-44,-267,23,17,18,6,'public');
  // Elevated bridges: side districts connect to the plaza via real piers and
  // fractured spans. One span is intentionally broken, with rubble underneath.
  for(const side of [-1,1]) for(let n=0;n<2;n++) {
    const z=-207-n*31, y=2.2;
    pier(side*40,-7.5,z,8.7,1.15,n+side*100);
    pier(side*50,-7.5,z,8.7,1.15,n+side*111);
    const x=side*44;
    at(box,stone,[x,y,z],[19,.7,4.2]);
    rail(x-9,x+9,y+.4,z+1.85,side>0&&n===1);
    rail(x-9,x+9,y+.4,z-1.85,false);
  }
  for(const side of [-1,1]) {
    // Public terraces and lower excavated portals facing the plaza.
    platform(side*27,-8,-247,16,19,3);
    passage(side*27,-7,-238,6,9,3.5);
    stairs(side*27,-8,-231,8,7,.4);
    at(box,dark,[side*27,-4,-243],[5.0,6,.35]);
    for(let i=0;i<3;i++) at(box,edge,[side*27+(i-1)*1.2,-3,-242.7],[.10,4,.10]);
  }
  // Deep-set GRAND SANCTUM of the inner city: layered colonnades, galleries,
  // true archways and a luminous recess. This is a new interior landmark; the
  // original exterior sanctum and gate remain untouched.
  const sx=0, sz=-291, sy=-8;
  platform(sx,sy,sz,68,36,4);
  stairs(0,sy-1,-267,31,12,.45);
  at(box,dark,[0,sy+1.8,sz],[57,.5,28]);
  for(const side of [-1,1]) {
    for(let n=0;n<4;n++) {
      const x=side*(10+n*6.4);
      pier(x,sy+2,sz+12,22-n*.8,1.7,n+side*240);
      passage(x,sy+2,sz+10,5.7,14,2.5,n%2?obsidian:stone);
      glyph(x,sy+9,sz+13.2,1.25,n===2&&side>0);
    }
    at(box,obsidian,[side*23,sy+17,sz-3],[15,26,17]);
    for(let n=0;n<4;n++) at(box,stone,[side*(17+n*4),sy+18,sz+6],[.55,25,.9]);
    at(box,stone,[side*23,sy+30,sz-3],[17,.65,19]);
    rail(side<0?-31:15,side<0?-15:31,sy+30.5,sz+7.2,side<0);
    pier(side*29,sy+30,sz+2,7,1.2,side+311);
    at(box,edge,[side*20,sy+31.2,sz+7.8],[15,.14,.15]);
  }
  // A deep entry: successive thick pierced portals frame a genuine corridor.
  for(let n=0;n<4;n++) passage(0,sy+2,sz+10-n*2.8,18-n*.8,24-n*.8,2.0,n%2?obsidian:stone);
  for(const side of [-1,1]) {
    at(box,obsidian,[side*6.1,sy+10,sz-3],[1,16,18]);
    for(let n=0;n<3;n++) at(box,n===1?glow:dormant,[side*5.56,sy+9,sz+4-n*5],[.06,10,.10]);
  }
  at(box,dark,[0,sy+18,sz-3],[13,.5,18]);
  // A restrained glow deep inside, not a flat image pretending to be a room.
  at(box,glow,[0,sy+2.15,sz-7],[.10,.08,10]);
  at(ring,edge,[0,sy+15,sz-10],[4.2,6,4.2]);
  at(ring,glow,[0,sy+15,sz-9.95],[4.05,5.85,4.05]);
  // Split roof crown, reinforced and asymmetrically damaged.
  for(const side of [-1,1]) {
    at(box,dark,[side*8,sy+29,sz-3],[9,21,12],[0,0,side*.08]);
    at(box,stone,[side*9,sy+37,sz+4],[.7,19,.9],[0,0,side*.08]);
    for(let n=0;n<3;n++) at(box,edge,[side*(5+n*2.3),sy+36+n*1.3,sz+4.5],[.16,14+n*2,.16],[0,0,side*.12]);
  }
  // Culturally distinct non-human monuments: layered stelae and inset crystal
  // chambers, with broken pieces left where a supporting structure collapsed.
  for(const side of [-1,1]) for(let n=0;n<3;n++) {
    const x=side*(18+n*4), z=-201-n*22, y=-6.8;
    platform(x,y,z,5,5,2);
    at(box,obsidian,[x,y+5,z],[2.2,9.5,1.8],[0,.14,side*.04]);
    at(box,stone,[x-side*.75,y+6,z+.9],[.32,10,.35],[0,0,side*.08]);
    at(box,edge,[x,y+8.5,z+1.0],[1.5,.16,.15]);
    glyph(x,y+4,z+1.01,1.1,n===1&&side===1);
    at(shard,n===1?crystalViolet:crystal,[x,y+10,z],[.65,2.1,.65],[.05,.2,side*.12]);
    at(rock,stone,[x+side*2.4,y+.5,z+1],[1.3,.5,.8],[.4,n,side*.5]);
  }
  // Volcanic escarpments and buried remnants close the sides without a flat wall.
  for(let i=0;i<38;i++) {
    const side=i%2?1:-1, x=side*(84+hash(i+8)*32), z=-137-(i*17%190);
    const y=terrainY(x,z), scale=5+hash(i+5)*8;
    at(rock,i%3?stone:obsidian,[x,y-1,z],[scale,scale*.7,scale*.7],[i*.08,i*.9,.1]);
  }
}
