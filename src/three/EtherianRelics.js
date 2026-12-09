import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Static archaeological collection, located in ArchiveInterior's local space.
 * The core chamber (x ±5, z < -10) is intentionally never populated. */
export function buildEtherianRelics({ mesh, stone, dark, obsidian, edge, glow, dormant, crystal, crystalViolet }) {
  const collection=new THREE.Group(); collection.name='Etherian Relics — exhibition';
  const box=new RoundedBoxGeometry(1,1,1,2,.025);
  const line=new THREE.BoxGeometry(1,1,1);
  const ring=new THREE.TorusGeometry(1,.045,8,64);
  const shard=new THREE.OctahedronGeometry(1,0);
  const ico=new THREE.IcosahedronGeometry(1,2);
  const p=ico.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.09*Math.sin(x*8+z*5)*Math.cos(y*7);
    p.setXYZ(i,x*f,y*f,z*f);
  }
  ico.computeVertexNormals();
  const tabletShape=new THREE.Shape();
  tabletShape.moveTo(-.8,0);tabletShape.lineTo(.72,0);tabletShape.lineTo(.82,1.35);
  tabletShape.lineTo(.40,1.7);tabletShape.lineTo(-.38,1.62);tabletShape.lineTo(-.82,1.27);tabletShape.closePath();
  const tablet=new THREE.ExtrudeGeometry(tabletShape,{depth:.16,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:2});
  tablet.computeVertexNormals();
  const shape=new THREE.Shape();shape.moveTo(-.75,0);shape.lineTo(-.8,.9);shape.lineTo(-.45,1.5);shape.lineTo(0,1.66);shape.lineTo(.55,1.42);shape.lineTo(.8,.85);shape.lineTo(.72,0);shape.closePath();
  const aperture=new THREE.Path();aperture.moveTo(-.31,.26);aperture.lineTo(.34,.26);aperture.lineTo(.36,.77);aperture.lineTo(.04,1.13);aperture.lineTo(-.32,.78);aperture.closePath();shape.holes.push(aperture);
  const effigy=new THREE.ExtrudeGeometry(shape,{depth:.24,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2});effigy.computeVertexNormals();
  const part=(parent,geo,material,pos,scale,rot) => mesh(geo,material,parent,pos,scale,rot);
  const group=(name,pos,rot=0)=>{const g=new THREE.Group();g.name=name;g.position.set(...pos);g.rotation.y=rot;collection.add(g);return g;};
  const beam=(g,m,p,s,r)=>part(g,box,m,p,s,r);
  const stroke=(g,m,p,s,r)=>part(g,line,m,p,s,r);
  const orbit=(g,m,p,s,r)=>part(g,ring,m,p,s,r);
  const glyph=(g,x,y,z,scale=1,lit=false)=>{
    const m=lit?glow:edge;
    stroke(g,m,[x-.20*scale,y,z],[.045*scale,.68*scale,.04],[0,0,.4]);
    stroke(g,m,[x+.21*scale,y+.08*scale,z],[.045*scale,.51*scale,.04],[0,0,-.55]);
    stroke(g,m,[x,y-.3*scale,z],[.14*scale,.14*scale,.04],[0,0,.78]);
  };
  // Fronts face the open atrium (negative x), not the exterior wall.
  const forward=-Math.PI/2;
  // Cultural relic 1: non-anthropomorphic hollow basalt effigy, built up from
  // a weathered carved plate, split shoulders and embedded orbital memory disc.
  {
    const g=group('Cultural · The Keeper of Echoes',[20.5,-4.5,5],forward);
    part(g,effigy,stone,[0,.12,0],[.72,1.15,1.2]);
    for(const side of [-1,1]) {
      beam(g,obsidian,[side*.54,.97,.05],[.17,1.35,.24],[0,0,-side*.12]);
      stroke(g,edge,[side*.50,1.06,.19],[.045,.8,.045],[0,0,-side*.12]);
    }
    orbit(g,edge,[0,1.1,.24],[.23,.36,.23]);
    glyph(g,0,.25,.3,.55,false);
    beam(g,dark,[0,.05,0],[1.25,.1,.55]);
  }
  // Cultural relic 2: record tablet with a chipped asymmetric crown, three
  // rows of actual raised historical marks and a concentric celestial relief.
  {
    const g=group('Cultural · Fractured Chronicle',[20.5,-4.5,-1.1],forward);
    part(g,tablet,stone,[0,.05,0],[.64,1.03,1.0],[0,0,.035]);
    beam(g,dark,[0,.06,0],[1.3,.12,.55]);
    orbit(g,edge,[0,1.25,.19],[.21,.28,.21],[0,0,.2]);
    orbit(g,dormant,[0,1.25,.20],[.15,.2,.15],[0,0,-.2]);
    for(let n=0;n<3;n++)glyph(g,0,.36+n*.26,.20,.29,n===1);
    stroke(g,dark,[.32,1.37,.21],[.025,.35,.025],[0,0,-.35]);
  }
  // Cultural relic 3: a ceremonial interlocking instrument, no human anatomy.
  {
    const g=group('Cultural · The Measure of Orbits',[20.5,-4.5,-7.2],forward);
    beam(g,obsidian,[0,.18,0],[1.15,.30,.65]);
    for(const side of [-1,1]) {
      beam(g,stone,[side*.38,.66,0],[.16,.85,.24],[0,0,-side*.2]);
      stroke(g,edge,[side*.35,.7,.14],[.04,.65,.04],[0,0,-side*.2]);
    }
    orbit(g,edge,[0,1.02,.04],[.51,.66,.51],[.16,.1,.2]);
    orbit(g,dormant,[0,1.02,.05],[.34,.49,.34],[.35,.25,-.38]);
    part(g,ico,stone,[0,.91,.05],[.18,.22,.13]);
    for(let n=0;n<8;n++) {
      const a=n*Math.PI/4;
      stroke(g,edge,[Math.sin(a)*.48,1.02+Math.cos(a)*.62,.08],[.035,.12,.04],[0,0,-a]);
    }
  }
  // Technological regulator on the unused west-wall pedestal: nested gimbals
  // surround a physically supported, dormant core and small crystal diode.
  {
    const g=group('Technology · Dormant Regulator',[-20.5,-4.5,-7.2],Math.PI/2);
    beam(g,dark,[0,.12,0],[1.25,.22,.8]);
    for(const side of [-1,1]) beam(g,edge,[side*.38,.65,0],[.14,.95,.20],[0,0,-side*.18]);
    orbit(g,edge,[0,.98,0],[.49,.64,.49],[.1,.2,.15]);
    orbit(g,dormant,[0,.98,0],[.34,.46,.34],[.45,.3,-.45]);
    beam(g,obsidian,[0,.92,0],[.25,.58,.25],[.18,.3,.3]);
    part(g,shard,crystal,[0,.98,.08],[.12,.24,.12],[0,.2,.1]);
    for(const side of [-1,1]) stroke(g,edge,[side*.23,.38,.41],[.24,.06,.05]);
  }
  // Two compact secondary devices sit on the raised inner balcony, leaving
  // stairs, bridges and the centre of the ground-floor gallery unobstructed.
  {
    const g=group('Technology · Memory lattice',[-16.8,3.23,2],Math.PI/2);
    beam(g,stone,[0,.1,0],[1.25,.2,.8]);
    for(let n=0;n<4;n++) {
      beam(g,obsidian,[(n-1.5)*.22,.52,0],[.15,.75,.38],[0,0,(n-1.5)*.04]);
      stroke(g,edge,[(n-1.5)*.22,.54,.21],[.035,.55,.04]);
    }
    beam(g,edge,[0,.96,0],[.95,.08,.45]);
    part(g,shard,crystal,[0,1.15,0],[.12,.2,.12]);
  }
  {
    const g=group('Technology · Broken tide calculator',[16.8,3.23,-5],forward);
    beam(g,dark,[0,.1,0],[1.15,.2,.75]);
    orbit(g,edge,[0,.64,.0],[.48,.48,.48],[.3,.1,.2]);
    orbit(g,dormant,[0,.64,.0],[.31,.31,.31],[.5,.4,-.3]);
    for(let n=0;n<3;n++) beam(g,obsidian,[(n-1)*.22,.5,0],[.12,.55,.2],[0,0,(n-1)*.28]);
  }
  // Small engraved wall fragments are shallow reliefs on display panels; not
  // billboards and not interactive UI. Locations are inside the right gallery.
  for(let i=0;i<2;i++) {
    const g=group(i?'Cultural · Inscription fragment':'Cultural · Celestial fragment',[24.65,-.7,3-i*5.7],forward);
    part(g,tablet,obsidian,[0,0,0],[.35,.55,.6],[0,0,i?.12:-.08]);
    orbit(g,edge,[0,.5,.12],[.10,.14,.10]);
    glyph(g,0,.23,.13,.19,false);
  }
  // Existing repository already holds two large crystals. The following small
  // individually shaped mineral fragments and metal cradles complement them,
  // rather than replacing them or filling the walkway with extra pedestals.
  for(let n=0;n<2;n++) {
    const g=group(n?'Crystal · Violet intergrowth':'Crystal · Glacier lattice',[-20,-4.13,3-n*6],Math.PI/2);
    for(const side of [-1,1]) {
      beam(g,edge,[side*.82,.48,0],[.08,.9,.12],[0,0,-side*.13]);
      beam(g,obsidian,[side*.55,.18,0],[.42,.08,.35]);
    }
    orbit(g,dormant,[0,.38,0],[.75,.36,.75],[Math.PI/2,0,0]);
    part(g,shard,n?crystal:crystalViolet,[.55,.45,.25],[.14,.42,.14],[.2,.3,.35]);
    part(g,shard,n?crystalViolet:crystal,[-.55,.31,-.25],[.12,.26,.11],[-.1,.2,-.32]);
    stroke(g,dormant,[0,.08,.70],[1.3,.05,.05]);
  }
  // Gentle focal fills are confined to the room and use no shadow map.
  for(const x of [-20,20]) {
    const light=new THREE.PointLight(0x84abc0,.008,.10,2);
    light.name='Gallery fill';light.position.set(x,-2.2,-1);collection.add(light);
  }
  return collection;
}
