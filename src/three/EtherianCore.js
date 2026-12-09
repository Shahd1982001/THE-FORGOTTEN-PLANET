import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Static, self-contained relic; y=0 is the existing pedestal's top.
 * Its footprint fits the 2.5 × 1.3 top and remains within the shallow chamber.
 * No animation, interaction, or story/activation state is attached to this group. */
export function buildEtherianCore({ mesh, stone, dark, obsidian, edge, glow, dormant, crystal, crystalViolet }) {
  const root = new THREE.Group();
  root.name = 'The Etherian Core — inactive';
  // Existing display top: centre (0,-4.4,-13.3), upper face y=-4.325.
  root.position.set(0,-4.325,-13.3);
  const base = new RoundedBoxGeometry(1,1,1,2,.035);
  const line = new THREE.BoxGeometry(1,1,1);
  const ring = new THREE.TorusGeometry(1,.046,10,96);
  const trimRing = new THREE.TorusGeometry(1,.012,8,96);
  // A beveled, faceted crystal with a deliberately different profile from the
  // repository's octahedra. A second inset piece creates layered internal depth.
  const crystalShape=new THREE.Shape();
  crystalShape.moveTo(0,-.92); crystalShape.lineTo(-.36,-.52);
  crystalShape.lineTo(-.42,.20); crystalShape.lineTo(-.23,.72);
  crystalShape.lineTo(.04,1.00); crystalShape.lineTo(.32,.60);
  crystalShape.lineTo(.42,.08); crystalShape.lineTo(.29,-.53); crystalShape.closePath();
  const crystalGeo=new THREE.ExtrudeGeometry(crystalShape,{depth:.26,bevelEnabled:true,bevelThickness:.08,bevelSize:.065,bevelSegments:2});
  crystalGeo.translate(0,0,-.13); crystalGeo.computeVertexNormals();
  const put=(geo,mat,p,s,r)=>mesh(geo,mat,root,p,s,r);
  const b=(mat,p,s,r)=>put(base,mat,p,s,r);
  const l=(mat,p,s,r)=>put(line,mat,p,s,r);
  // A layered mechanical cradle rests physically on the platform.
  b(dark,[0,.09,0],[1.70,.18,.82]);
  b(obsidian,[0,.23,0],[1.42,.14,.68]);
  b(edge,[0,.32,0],[1.28,.075,.57]);
  for(const side of [-1,1]) {
    b(stone,[side*.69,.24,0],[.2,.26,.72]);
    b(obsidian,[side*.65,.75,0],[.16,.88,.24],[0,0,-side*.13]);
    l(edge,[side*.62,.76,.15],[.035,.73,.04],[0,0,-side*.13]);
    b(edge,[side*.57,1.13,0],[.25,.17,.28]);
    b(dark,[side*.79,.12,.26],[.27,.12,.18]);
  }
  // Three thick, interlocking frames have different tilts and depth. Pins and
  // struts bind them to the cradle rather than letting them float independently.
  put(ring,obsidian,[0,1.30,0],[.87,1.05,.87],[.02,.08,.09]);
  put(trimRing,edge,[0,1.30,.055],[.86,1.04,.86],[.02,.08,.09]);
  put(ring,edge,[0,1.30,0],[.70,.84,.70],[.30,.38,-.38]);
  put(trimRing,dormant,[0,1.30,.02],[.68,.82,.68],[.30,.38,-.38]);
  put(ring,dark,[0,1.30,-.02],[.56,.69,.56],[-.34,-.35,.45]);
  put(trimRing,edge,[0,1.30,.0],[.56,.69,.56],[-.34,-.35,.45]);
  for(let n=0;n<18;n++) {
    const a=n*Math.PI*2/18;
    l(n%6===0?stone:edge,[Math.sin(a)*.85,1.30+Math.cos(a)*1.02,.065],[.047,.13,.055],[0,0,-a]);
  }
  // Layered, asymmetrical retaining arms and visible bearing plates give the
  // crystal a mechanical attachment instead of an unexplained hovering prop.
  for(const side of [-1,1]) {
    b(obsidian,[side*.39,.89,.07],[.10,.76,.18],[0,0,side*.33]);
    b(edge,[side*.30,1.60,.04],[.10,.54,.12],[0,0,-side*.48]);
    b(edge,[side*.46,.72,.12],[.18,.12,.25]);
    l(dormant,[side*.39,.97,.17],[.035,.48,.04],[0,0,side*.33]);
  }
  // Faceted crystal occupies the centre of the stationary armature. The violet
  // inset is non-emissive beyond the existing subtle material and is not pulsed.
  put(crystalGeo,crystal,[0,1.29,.01],[.55,.60,.82]);
  put(crystalGeo,crystalViolet,[.035,1.28,.02],[.25,.37,.45],[0,.18,.11]);
  l(edge,[0,.82,.19],[.055,.28,.045],[0,0,.3]);
  l(edge,[0,1.78,.19],[.055,.28,.045],[0,0,-.3]);
  // Tiny raised non-human engraving on paired removable bearing plates.
  for(const side of [-1,1]) {
    b(dark,[side*.50,.41,.31],[.36,.20,.10]);
    for(let k=0;k<3;k++) l(edge,[side*.50+(k-1)*.08,.42,.37],[.035,.10,.035],[0,0,(k-1)*.35]);
    l(dormant,[side*.50,.34,.37],[.24,.025,.035]);
  }
  // A small constant local fill only; not an effect, animation or activation.
  const fill=new THREE.PointLight(0x7aaac1,.002,.045,2);
  fill.name='Core display fill';fill.position.set(0,1.45,.3);root.add(fill);
  return root;
}
