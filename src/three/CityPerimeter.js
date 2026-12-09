import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** A physical, stationary defensive boundary on the actual terrain perimeter.
 * Existing city structures and the central gate are untouched. The two terrain
 * sections have different widths; short shoulders connect their side walls,
 * leaving the original central route completely open. */
export function buildCityPerimeter({ group, innerCity, mesh, stone, dark, obsidian, edge, h }) {
  const blocks = new RoundedBoxGeometry(1, 1, 1, 1, .016);
  const trim = new THREE.BoxGeometry(1, 1, 1);
  const outer = new THREE.Group(); outer.name = 'Outer city perimeter'; group.add(outer);
  const inner = new THREE.Group(); inner.name = 'Inner city perimeter'; innerCity.add(inner);
  const add = (parent, material, p, s, geometry=blocks) => mesh(geometry, material, parent, p, s);
  const innerHeight = (x,z) => -10 + Math.sin(x*.056)*1.3 + Math.cos(z*.05)*.7 + Math.sin(x*.13+z*.09)*.35;
  // Short repeated sections follow the existing height field, rather than one
  // floating slab. Surface materials match the established city vocabulary.
  const sideWall = (parent, side, x, start, end, segments, height, ground) => {
    const step = (end-start)/segments;
    for (let i=0;i<segments;i++) {
      const z=start+(i+.5)*step, y=ground(side*x,z)-.8;
      add(parent, i%4===0?obsidian:dark, [side*x,y+height/2,z], [3.5,height,step+.8]);
      add(parent, stone,[side*(x-.55),y+height-.35,z],[1.15,.7,step+.3]);
      // Vertical exterior buttresses and narrow old-metal inset stripes.
      const z0=start+i*step, by=ground(side*x,z0)-.8;
      add(parent,obsidian,[side*(x-1.6),by+height*.48,z0],[1.8,height*.96,2.0]);
      add(parent,edge,[side*(x-2.55),by+height*.53,z0],[.09,height*.75,.12],trim);
      add(parent,stone,[side*(x-1.6),by+height,z0],[2.1,.45,2.4]);
    }
  };
  const endWall = (parent,z,halfWidth,segments,height,ground) => {
    const step=2*halfWidth/segments;
    for(let i=0;i<segments;i++) {
      const x=-halfWidth+(i+.5)*step, y=ground(x,z)-.8;
      add(parent,i%5===0?obsidian:dark,[x,y+height/2,z],[step+.7,height,3.8]);
      add(parent,stone,[x,y+height-.35,z+.65],[step+.3,.7,1.1]);
      const x0=-halfWidth+i*step, by=ground(x0,z)-.8;
      add(parent,obsidian,[x0,by+height*.48,z+1.7],[2,height*.96,1.8]);
      add(parent,edge,[x0,by+height*.53,z+2.65],[.12,height*.75,.09],trim);
      add(parent,stone,[x0,by+height,z+1.7],[2.4,.45,2.1]);
    }
  };
  // The original city terrain is x ±80, z -127..83; the inner basin is
  // x ±127.5, z -375..-95. Walls sit just inside those actual bounds.
  for (const side of [-1,1]) {
    sideWall(outer,side,78,-125,80,15,30,h);
    sideWall(inner,side,122,-370,-125,18,30,innerHeight);
    // Shoulders connect the two widths at the seam, outside the avenue.
    const x=side*100, z=-126, y=innerHeight(x,z)-.8;
    add(inner,dark,[x,y+15,z],[44,30,3.5]);
    add(inner,stone,[x,y+29.65,z+1],[44,.7,1.1]);
  }
  endWall(outer,81,78,12,30,h);
  endWall(inner,-370,122,18,30,innerHeight);
  return { outer, inner };
}
