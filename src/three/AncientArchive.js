import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Exterior-only landmark: local origin is the archive centre, facing +Z.
 * The group remains a separate transform and is batched independently by its
 * owner, making the threshold easy to extend into an interior later. */
export function buildAncientArchive({ mesh, stone, dark, obsidian, edge, glow, dormant, crystal, crystalViolet }) {
  const root = new THREE.Group();
  root.name = 'Ancient Archive — exterior';
  // West of the sanctum and beyond the existing halls; its approach joins the
  // west edge of the plaza without crossing the active camera flight path.
  root.position.set(-69, 0, -342);
  const cube = new RoundedBoxGeometry(1,1,1,2,.022);
  const bar = new THREE.BoxGeometry(1,1,1);
  const ring = new THREE.TorusGeometry(1,.026,8,96);
  const fragment = new THREE.IcosahedronGeometry(1,2);
  const v=fragment.attributes.position;
  for (let i=0;i<v.count;i++) {
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
    const n=1+.10*Math.sin(x*7.3+z*4.1)*Math.cos(y*5.7+z*2.8);
    v.setXYZ(i,x*n,y*n,z*n);
  }
  fragment.computeVertexNormals();
  const shard = new THREE.OctahedronGeometry(1,0);
  // Isolate the existing seal pieces so they can retract as one reversible
  // slab; their closed-state shapes, placement and materials are unchanged.
  const seal = new THREE.Group(); seal.name = 'Archive entrance · original seal'; root.add(seal);
  root.userData.entranceSeal = seal;
  let partParent = root;
  const part=(geo,mat,p,s,r) => mesh(geo,mat,partParent,p,s,r);
  const rand=(n)=>{const k=Math.sin(n*83.121+2.52)*43758.5453;return k-Math.floor(k);};
  const stroke=(x,y,z,w,h,angle=0,mat=edge,depth=.09)=>part(bar,mat,[x,y,z],[w,h,depth],[0,0,angle]);
  const symbol=(x,y,z,size,lit=false) => {
    // A family of paired trajectories around an off-centre record node.
    const mat=lit?glow:edge;
    stroke(x-size*.3,y,z,.08*size,1.2*size,.34,mat);
    stroke(x+size*.32,y+size*.08,z,.08*size,.95*size,-.48,mat);
    stroke(x,y-size*.48,z,.25*size,.25*size,.785,mat);
    stroke(x+size*.05,y+size*.32,z,.48*size,.06*size,.18,mat);
  };
  const horizontal=(x,y,z,width,depth=1.2,material=stone) => {
    part(cube,material,[x,y,z],[width,.36,depth]);
    part(bar,edge,[x,y+.22,z+depth*.52],[width*.98,.07,.08]);
  };
  const buttress=(x,z,height,width,index=0) => {
    const base=-7.5, lean=(rand(index+81)-.5)*.016;
    part(cube,dark,[x,base+.55,z],[width*1.8,1.1,width*1.55]);
    part(cube,stone,[x,base+1.2,z],[width*1.5,.34,width*1.34]);
    part(cube,obsidian,[x,base+height*.5+1.35,z],[width,height,width*.9],[0,0,lean]);
    for(const side of [-1,1]) {
      part(cube,stone,[x+side*width*.52,base+height*.5+1.5,z+width*.37],[.27,height*.96,.28],[0,0,lean]);
      part(bar,edge,[x+side*width*.26,base+height*.53+1.4,z+width*.47],[.08,height*.85,.09]);
    }
    for(let j=0;j<3;j++) part(bar,dark,[x,base+3.1+j*.53,z+width*.48],[width*.62,.08,.08]);
    part(cube,stone,[x,base+height+1.5,z],[width*1.55,.48,width*1.38]);
    part(cube,edge,[x,base+height+1.8,z],[width*1.72,.13,width*1.55]);
    symbol(x,base+height*.36,z+width*.53,.65,index%7===0);
  };
  // All frame contours have actual cut-outs and substantial extruded depth.
  // An asymmetrical, faceted shield profile distinguishes the archive from the
  // pointed city gateways. No interior is constructed behind the threshold.
  const shield=new THREE.Shape();
  shield.moveTo(-1,0); shield.lineTo(-1,1.28); shield.lineTo(-.83,1.72);
  shield.lineTo(-.48,2.02); shield.lineTo(.55,2.10); shield.lineTo(.88,1.76);
  shield.lineTo(1,1.32); shield.lineTo(1,0); shield.closePath();
  const voidPath=new THREE.Path();
  voidPath.moveTo(-.62,.01); voidPath.lineTo(-.62,1.18); voidPath.lineTo(-.47,1.49);
  voidPath.lineTo(-.26,1.66); voidPath.lineTo(.30,1.72); voidPath.lineTo(.51,1.49);
  voidPath.lineTo(.62,1.18); voidPath.lineTo(.62,.01); voidPath.closePath();
  shield.holes.push(voidPath);
  const frame=new THREE.ExtrudeGeometry(shield,{depth:.24,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:3});
  frame.computeVertexNormals();
  // Heavy stepped, partly buried foundation + raised perimeter. Variation in the
  // blocks and erosion fragments remains subtle and deterministic.
  for(let level=0;level<5;level++) {
    const width=58-level*2.4, depth=38-level*1.9;
    part(cube,level%2?stone:dark,[0,-9+level*.72,0],[width,.78,depth]);
    part(bar,edge,[0,-8.58+level*.72,depth/2],[width-.5,.09,.1]);
    part(bar,edge,[-width/2,-8.58+level*.72,0],[.1,.09,depth-.5]);
    part(bar,edge,[width/2,-8.58+level*.72,0],[.1,.09,depth-.5]);
  }
  // Two connected forecourt terraces and the ceremonial approach stairs.
  part(cube,dark,[0,-8.8,23],[42,.85,15]);
  part(cube,stone,[0,-8.27,23],[40,.23,14.4]);
  for(let i=0;i<11;i++) {
    const y=-8.0+i*.39,z=31-i*1.05;
    part(cube,i%4===0?dark:stone,[0,y,z],[25-i*.20,.43,1.18]);
    if(i%2===0) part(bar,edge,[0,y+.24,z+.58],[24.8-i*.2,.06,.08]);
  }
  for(const side of [-1,1]) {
    part(cube,dark,[side*20,-7.0,21],[4.2,2.4,16]);
    part(cube,stone,[side*20,-5.7,21],[4.0,.25,15.8]);
    for(let i=0;i<4;i++) {
      const z=15+i*4.0;
      part(cube,edge,[side*20,-5.1,z],[.18,1.1,.18]);
    }
    part(bar,edge,[side*20,-4.48,21],[.15,.11,13.5]);
  }
  // Asymmetrical layered masses: the central repository core and the two
  // unequal flanking wings have their own foundations, ribs and rooflines.
  // Set the structural cores behind the entry recess. This preserves real
  // portal depth: the sealed panels and ornaments are not buried inside a wall.
  // The original solid volumes become a load-bearing shell of the same outer
  // bounds, freeing real interior space while preserving the outer silhouette.
  // The front is split around the existing closed threshold (x ±5.6).
  for (const side of [-1,1]) {
    part(cube,dark,[side*11.35,5.5,4.0],[11.3,24,1]);
    part(cube,obsidian,[side*9.55,10.5,3.95],[7.9,31,1.1]);
  }
  part(cube,dark,[0,15.0,4.0],[11.4,5.0,1]);
  part(cube,obsidian,[0,19.3,3.95],[11.4,13.4,1.1]);
  part(cube,dark,[0,5.5,-14.0],[34,24,1]);
  part(cube,obsidian,[0,10.5,-17.5],[27,31,1]);
  part(cube,obsidian,[0,25.6,-7],[27,1,22]);
  part(cube,stone,[0,23.6,-2.8],[29,.75,23.5]);
  for(const side of [-1,1]) {
    const w=side<0?14:12, h=side<0?25:21, x=side*20;
    // Hollow wings keep the same outer extents; open inward toward the atrium.
    part(cube,obsidian,[x,-6+h*.5,9.5],[w,h,1]);
    part(cube,obsidian,[x,-6+h*.5,-11.5],[w,h,1]);
    part(cube,obsidian,[x+side*(w*.5-.5),-6+h*.5,-1],[1,h,22]);
    part(cube,obsidian,[x,-6+h,-1],[w,1,22]);
    part(cube,dark,[x,-6+h*.55,-13.0],[w*.7,h*1.1,1]);
    horizontal(x,-6+h,-1,w+1,23,stone);
    // Structural fins stand on the foundation and visually carry the roofs.
    for(let n=0;n<4;n++) {
      const px=x+(n-1.5)*(w*.22);
      part(cube,stone,[px,5.5,10.3],[.46,22,.85]);
      part(bar,edge,[px,5.8,10.78],[.09,19,.09]);
      part(cube,dark,[px+(side*.65),5.0,10.83],[.3,17,.25]);
    }
    for(let level=0;level<3;level++) {
      const y=-2+level*6.5;
      horizontal(x,y,10.8,w*.93,1.0,level===1?obsidian:stone);
      for(let n=0;n<3;n++) {
        const xx=x+(n-1)*w*.27;
        part(bar,dark,[xx,y+2.7,11.37],[w*.18,4.4,.16]);
        part(bar,edge,[xx,y+1.05,11.48],[w*.2,.11,.10]);
      }
    }
    buttress(side*26,8.5,side<0?23:20,2.0,side+13);
    buttress(side*14,12,25,1.75,side+26);
    // Upper observation terraces with interrupted ancient rail sections.
    part(cube,stone,[x,side<0?20:16,3.0],[w+2,.62,13]);
    for(let n=0;n<6;n++) {
      if(side>0 && n===4) continue;
      part(bar,edge,[x-w*.44+n*w*.17,(side<0?20:16)+.85,9.5],[.13,1,.14]);
    }
    part(bar,edge,[x,(side<0?20:16)+1.4,9.5],[w*.95,.12,.13]);
  }
  // The entrance is physically recessed behind four thick offset frames.
  // The back is an existing-style stone seal, not a simulated interior.
  const doorZ=12.8;
  partParent = seal;
  part(cube,dark,[0,4.8,6.0],[11.2,19.5,1.5]);
  part(cube,obsidian,[0,4.4,6.86],[9.7,18.2,.22]);
  partParent = root;
  for(let n=0;n<4;n++) {
    const width=8.2-n*.53, height=11.5-n*.72;
    part(frame,n===2?edge:(n===1?obsidian:stone),[0,-6.2,doorZ-n*1.45],[width,height,5]);
  }
  // Within the threshold: deep inset panels, engraved records, and a cyan
  // seam with no artificial full-bright portal or interior geometry.
  partParent = seal;
  for(const side of [-1,1]) {
    part(cube,dark,[side*2.25,4.2,7.1],[3.9,17.5,.22]);
    for(let n=0;n<5;n++) {
      const yy=-1.5+n*2.9;
      part(bar,edge,[side*2.25,yy,7.26],[3.2,.10,.10]);
      symbol(side*2.25,yy+1.0,7.3,.60,n===2&&side>0);
    }
    part(bar,dormant,[side*.18,4,7.34],[.08,16,.08]);
  }
  part(bar,glow,[0,1.2,7.42],[.045,8,.06]);
  partParent = root;
  part(cube,stone,[0,-5.92,13.4],[11.5,.4,4]);
  for(const side of [-1,1]) {
    buttress(side*10.3,14,21.5,1.45,side+50);
    for(let j=0;j<4;j++) {
      const y=-2+j*5.0;
      symbol(side*9.2,y,15.02,.9,j===1&&side>0);
    }
    // Projected layered reliefs: crossed trajectories around a stone record.
    part(cube,dark,[side*17,10.1,11.4],[4.2,8,.45]);
    part(ring,edge,[side*17,10,11.72],[1.6,2.7,1.6],[0,0,side*.18]);
    part(ring,dormant,[side*17,10,11.76],[1.15,2.0,1.15],[0,0,-side*.22]);
    symbol(side*17,10,11.82,1.0,false);
  }
  // A central archive crown: asymmetric paired fins tied back to actual
  // platforms, with a nested orbital motif supported between the load-bearing
  // pylons. Open rings are real meshes, not flat emissive textures.
  for(const side of [-1,1]) {
    const x=side*(side<0?8.7:9.7), height=side<0?18:14;
    part(cube,dark,[x,24+height*.5,-3],[5.4,height,9],[0,0,side*.035]);
    part(cube,obsidian,[x-side*.7,27+height*.5,2.1],[2.3,height*.83,2],[0,0,side*.09]);
    part(cube,stone,[x,24+height,-3],[6,.52,9.7],[0,0,side*.035]);
    for(let j=0;j<3;j++) part(bar,edge,[x+side*(j-1)*.7,27+height*.45,3.15],[.10,height*.72,.10],[0,0,side*.06]);
    part(cube,stone,[x*.54,24.4,1],[4,.55,2.5],[0,0,-side*.18]);
  }
  part(ring,edge,[0,31.2,2.7],[5.3,6.8,5.3],[0,.14,.22]);
  part(ring,dormant,[0,31.2,2.8],[3.9,5.1,3.9],[.1,-.12,-.28]);
  for(let i=0;i<16;i++) {
    const a=i*Math.PI*2/16;
    part(bar,edge,[Math.sin(a)*5.1,31.2+Math.cos(a)*6.5,2.9],[.10,.34,.12],[0,0,-a]);
  }
  part(cube,dark,[0,29.6,1.0],[1.5,4.5,1.8]);
  part(shard,crystal,[0,32.5,1.1],[.72,2.0,.72],[.1,.2,.08]);
  // Carved wings, shallow cracks, embedded mineral accents and scattered
  // chips deliberately vary without erasing the building's structural logic.
  for(const side of [-1,1]) {
    for(let n=0;n<8;n++) {
      const x=side*(12.2+n*1.55),y=2.2+(n%3)*.23;
      part(bar,dark,[x,y,11.7],[.08,2.5+(n%3)*.7,.07],[0,0,side*(.08+rand(n+3)*.08)]);
    }
    part(cube,obsidian,[side*23,-4.5,16],[3.5,4.5,3]);
    part(shard,side<0?crystal:crystalViolet,[side*23,-1.6,16],[.64,2.4,.65],[.05,0,side*.14]);
    for(let n=0;n<5;n++) {
      const x=side*(25+rand(n+side*17)*2),z=-13+n*7.0;
      part(fragment,stone,[x,-8.5,z],[1.5+rand(n)*.5,.55,1.1],[.1,n*.7,side*.1]);
    }
  }
  // The western plaza connection runs around the existing halls instead of
  // crossing them. It is outside the established camera path and remains real
  // raised paving for a future walkable approach.
  for(let n=0;n<18;n++) {
    const z=86-n*3.4;
    part(cube,n%5===0?dark:stone,[1,-9.1,z],[6.5,.34,3.25]);
    if(n%3===0) part(bar,dormant,[-2.1,-8.9,z],[.07,.05,3.0]);
  }
  for(let n=0;n<10;n++) {
    const x=1+n*3.3;
    part(cube,n%4===0?dark:stone,[x,-9.1,87],[3.2,.34,6.2]);
  }
  return root;
}
