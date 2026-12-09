import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Interior is in the exterior archive's local coordinate system: threshold +Z,
// main volume x ±17, z -14.5..4.5; wings ±13..27. Floor -6, roof ~23.
// No camera or narrative logic lives here. The sealed entrance remains unchanged.
export function buildArchiveInterior({ mesh, stone, dark, obsidian, edge, glow, dormant, crystal, crystalViolet }) {
  const root = new THREE.Group(); root.name = 'Hall of Relics — interior';
  const block = new RoundedBoxGeometry(1,1,1,2,.018);
  const fine = new THREE.BoxGeometry(1,1,1);
  const ring = new THREE.TorusGeometry(1,.025,8,72);
  const prism = new THREE.OctahedronGeometry(1,0);
  const put = (g,m,p,s,r) => mesh(g,m,root,p,s,r);
  const beam=(p,s,mat=stone,rot)=>put(block,mat,p,s,rot);
  const trim=(p,s,mat=edge,rot)=>put(fine,mat,p,s,rot);
  const sigil=(x,y,z,size=1,lit=false)=>{
    const m=lit?glow:edge;
    trim([x-size*.23,y,z],[.045*size,.9*size,.05],m,[0,0,.34]);
    trim([x+size*.24,y+size*.08,z],[.045*size,.72*size,.05],m,[0,0,-.48]);
    trim([x,y-size*.38,z],[.16*size,.16*size,.05],m,[0,0,.785]);
  };
  const pillar=(x,z,h=24,w=1.1)=>{
    beam([x,-5.65,z],[w*1.7,.55,w*1.7],dark);
    beam([x,-5.2+h*.5,z],[w,h,w],obsidian);
    for(const side of [-1,1]) trim([x+side*w*.43,-5.2+h*.5,z+w*.51],[.09,h*.89,.08]);
    beam([x,-5.15+h,z],[w*1.55,.36,w*1.5],stone);
    beam([x,-4.94+h,z],[w*1.8,.1,w*1.7],edge);
  };
  // Layered framed arches are true openings with thickness on all sides.
  const shape=new THREE.Shape();
  shape.moveTo(-1,0);shape.lineTo(-1,1.18);shape.lineTo(-.8,1.59);shape.lineTo(-.44,1.85);
  shape.lineTo(.50,1.90);shape.lineTo(.83,1.6);shape.lineTo(1,1.18);shape.lineTo(1,0);shape.closePath();
  const hole=new THREE.Path();hole.moveTo(-.71,0);hole.lineTo(.71,0);hole.lineTo(.71,1.10);hole.lineTo(.55,1.4);hole.lineTo(.27,1.62);hole.lineTo(-.28,1.58);hole.lineTo(-.56,1.37);hole.lineTo(-.71,1.10);hole.closePath();shape.holes.push(hole);
  const arch=new THREE.ExtrudeGeometry(shape,{depth:.20,bevelEnabled:true,bevelThickness:.018,bevelSize:.018,bevelSegments:2});arch.computeVertexNormals();
  const frame=(x,y,z,w,h,depth=1,mat=stone,rot=0)=>put(arch,mat,[x,y,z],[w/2,h/1.9,depth/.2],[0,rot,0]);
  // Floor sits immediately above the original foundation; visible architectural
  // lines and inlays lead from the sealed threshold to the far core chamber.
  beam([0,-5.87,-4.7],[32,.32,18.4],stone);
  for(let row=0;row<6;row++) for(let col=0;col<9;col++) {
    const x=(col-4)*3.3,z=3-row*3.1;
    beam([x,-5.68,z],[3.15,.07,2.95],(row+col)%5===0?dark:stone);
  }
  for(const side of [-1,1]) {
    trim([side*3.7,-5.61,-4],[.045,.035,16],dormant);
    trim([side*3.7,-5.59,-2.2],[.035,.04,4.6],glow);
    // Outer floors in each wing join the centre without a change in elevation.
    beam([side*19,-5.83,-1],[12,.36,20],dark);
    beam([side*19,-5.62,-1],[11.8,.08,19.8],stone);
    for(let n=0;n<5;n++) trim([side*19,-5.55,7-n*4],[11,.04,.07],edge);
  }
  // Four tall primary piers and repeated ribs define a multi-level atrium.
  for(const side of [-1,1]) for(const z of [2,-9]) pillar(side*11.3,z,25,1.15);
  for(const z of [2,-4,-10]) {
    frame(0,-5.4,z,23.8,23.3,1.0,obsidian);
    frame(0,-5.35,z+.3,21.6,21.5,.45,edge);
    beam([0,18.5,z],[24,.50,.75],stone);
  }
  // A double-height atrium with genuinely open centre, balconies on three sides.
  for(const level of [3.0,10.4]) {
    for(const side of [-1,1]) {
      beam([side*12.7,level,-4],[6.4,.45,15.5],stone);
      trim([side*9.4,level+.75,-4],[.1,1.3,15.1],edge);
      for(let n=0;n<8;n++) trim([side*9.4,level+.45,3.2-n*2],[.12,.9,.12],edge);
      trim([side*9.4,level+1.35,-4],[.13,.1,15.1],edge);
    }
    beam([0,level,-11.8],[19,.45,2.7],stone);
    for(let x=-8;x<=8;x+=2) trim([x,level+.48,-10.45],[.12,.9,.12],edge);
    trim([0,level+1,-10.45],[18,.10,.12],edge);
  }
  // Two elevated spans across the atrium; offset levels keep the central volume
  // open for a future ground-level camera while clearly connecting both wings.
  for(const [y,z] of [[10.4,1],[16.9,-8]]) {
    beam([0,y,z],[19,.4,1.8],obsidian);
    for(const side of [-1,1]) {
      trim([0,y+.85,z+side*.85],[18,.10,.1],edge);
      for(let x=-8;x<=8;x+=2) trim([x,y+.42,z+side*.85],[.1,.8,.1],edge);
    }
  }
  // Layered ceiling coffer and suspended archive mechanism (architectural only).
  beam([0,23,-5],[26,.7,16.5],dark);
  for(const z of [1,-3,-7,-11]) {
    beam([0,22.4,z],[24,.42,.55],stone);
    trim([0,22.1,z+.3],[21,.08,.07],dormant);
  }
  put(ring,edge,[0,20.5,-5],[4.1,4.1,4.1],[Math.PI/2,0,.2]);
  put(ring,dormant,[0,20.1,-5],[2.7,2.7,2.7],[Math.PI/2,.15,0]);
  for(const side of [-1,1]) {
    trim([side*4,21.7,-5],[.12,2.2,.12]);
    trim([side*6.9,20.9,-5],[4.5,.12,.16],edge,[0,0,side*.13]);
  }
  // Galleries open directly into the atrium: thick exterior walls, deep framed
  // alcoves, empty pedestals reserved for future relic models.
  for(const side of [-1,1]) {
    const outer=side*25.8;
    for(let bay=0;bay<3;bay++) {
      const z=5-bay*6.1;
      pillar(side*15.5,z,19,.7);
      frame(side*23.5,-5.3,z,4.6,8.4,.85,stone,Math.PI/2);
      beam([outer-side*.3,-.4,z],[.5,8,4.8],dark);
      for(let s=-1;s<=1;s+=2) trim([outer-side*.62,0,z+s*1.9],[.1,6.6,.12],edge);
      beam([side*20.5,-5.2,z],[2.8,.8,2.3],obsidian);
      beam([side*20.5,-4.65,z],[2.3,.25,1.9],stone);
      trim([side*20.5,-4.48,z],[1.8,.06,.10],dormant);
      // Wall-height markers are projected onto a perpendicular panel.
      for(let k=0;k<3;k++) trim([outer-side*.64,1+k*.35,z+(k-1)*.32],[.08,.09,.75],edge);
    }
    beam([side*19,12.5,-1],[11.7,.45,20],obsidian);
    for(let k=0;k<5;k++) beam([side*19,12.25,7-k*4],[11.5,.32,.4],stone);
    // Staggered steps hug the outer wall to reach the first-level gallery.
    // Continuous raking stone stringers carry the stair treads and tie them
    // into the floor and first-level balcony.
    for(const offset of [-1.25,1.25]) {
      beam([side*23.6+offset,-1.75,1],[.30,.5,15.1],obsidian,[Math.atan2(.68,1.2),0,0]);
    }
    for(let i=0;i<12;i++) {
      const z=7.6-i*1.2,y=-5.38+i*.68;
      beam([side*23.6,y,z],[2.9,.32,1.35],i%4===0?dark:stone);
    }
  }
  // Crystal repository is a framed alcove in the west wing, not a hall of
  // randomly glowing shards; crystal geometry remains sparing and local.
  for(let n=0;n<2;n++) {
    const z=3-n*6;
    beam([-20,-4.98,z],[3.2,1.2,2.5],dark);
    beam([-20,-4.28,z],[2.5,.22,2.0],stone);
    put(prism,n?crystalViolet:crystal,[-20,-2.6,z],[.5,1.5,.5],[.05,.2,n?.12:-.1]);
    trim([-20,-4.1,z],[.05,.05,2.3],glow);
  }
  // A restricted core chamber occupies the back of the main mass, separated by
  // a real opening and a raised pedestal. The independent core is added later.
  for(const side of [-1,1]) {
    beam([side*8.6,3.4,-10.9],[6.8,18,1.0],obsidian);
    pillar(side*5.2,-10.7,17,.8);
    for(let n=0;n<4;n++) sigil(side*7,0+n*2.2,-10.27,.6,n===1&&side>0);
  }
  frame(0,-5.4,-10.6,9.3,16.4,1.4,stone);
  beam([0,11.0,-10.9],[18,.9,1.4],stone);
  beam([0,-5.35,-13.25],[7,.5,3.1],dark);
  beam([0,-4.98,-13.25],[6,.24,2.8],stone);
  beam([0,-4.68,-13.3],[3.1,.4,1.6],obsidian);
  beam([0,-4.4,-13.3],[2.5,.15,1.3],edge);
  for(let n=0;n<3;n++) beam([0,14+n*.7,-12.7],[13-n*1.8,.3,1.2],n===1?edge:stone);
  // Subtle local fill; no shadow map or changes to exterior lights.
  const fill=new THREE.PointLight(0x527f9c,.025,.35,2);
  fill.position.set(0,8,-4); root.add(fill);
  return root;
}
