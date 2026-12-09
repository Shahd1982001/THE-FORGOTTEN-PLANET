import * as THREE from 'three';

/** Distant terrain for the surface-scale city. This is a finite, static horizon
 * extension, not a streamed gameplay world. The existing city terrain, cameras,
 * buildings and collision paths remain unchanged. */
export function buildDistantTerrain({ group, mesh, ground, h }) {
  const root = new THREE.Group(); root.name = 'Distant planetary terrain'; group.add(root);
  const positions=[], uvs=[], indices=[];
  const innerHeight = (x,z) => -10 + Math.sin(x*.056)*1.3 + Math.cos(z*.05)*.7 + Math.sin(x*.13+z*.09)*.35;
  const smooth = t => { t=Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
  // The two pre-existing land meshes have different bounds/elevations. Sample
  // their real boundaries, and blend across their overlap behind the perimeter.
  const boundaryHeight = (x,z) => {
    const outer = h(Math.max(-80,Math.min(80,x)),Math.max(-127,Math.min(83,z)));
    const inner = innerHeight(x,z);
    return THREE.MathUtils.lerp(inner,outer,smooth((z+128)/33));
  };
  const point = (x,y,z) => { positions.push(x,y,z); uvs.push(x/18,z/18); return positions.length/3-1; };
  const triangle = (a,b,c,d) => { indices.push(a,c,b,b,c,d); };
  // 128 evenly spaced points around a rectangular ring; successive rings grow
  // far beyond the skyline while flattening gently into a distant horizon.
  const perSide=32, count=perSide*4;
  function perimeter(expansion) {
    const left=-128-expansion,right=128+expansion,back=-376-expansion,front=84+expansion;
    const p=[];
    for(let i=0;i<perSide;i++) p.push([left+(right-left)*i/perSide,front]);
    for(let i=0;i<perSide;i++) p.push([right,front+(back-front)*i/perSide]);
    for(let i=0;i<perSide;i++) p.push([right+(left-right)*i/perSide,back]);
    for(let i=0;i<perSide;i++) p.push([left,back+(front-back)*i/perSide]);
    return p;
  }
  const spreads=[0,60,240,900,3600,10000], rings=[];
  const boundary=perimeter(0);
  for(let j=0;j<spreads.length;j++) {
    const coords=perimeter(spreads[j]), ring=[];
    for(let i=0;i<count;i++) {
      const [x,z]=coords[i], [bx,bz]=boundary[i];
      const initial=boundaryHeight(bx,bz)-.4;
      const fade=smooth(spreads[j]/350);
      const relief=(Math.sin(x*.017)+Math.cos(z*.013)+Math.sin((x+z)*.009)) * 1.35;
      const y=THREE.MathUtils.lerp(initial,-16+relief,fade);
      ring.push(point(x,y,z));
    }
    rings.push(ring);
  }
  for(let j=0;j<rings.length-1;j++) for(let i=0;i<count;i++) {
    const k=(i+1)%count; triangle(rings[j][i],rings[j][k],rings[j+1][i],rings[j+1][k]);
  }
  // Fill the shoulders where the front terrain (±80) is narrower than the
  // inner basin (±128). The existing perimeter masks the transition, while
  // gradual sampled heights avoid a naked ground edge beyond it.
  for(const side of [-1,1]) {
    const nx=8,nz=40, grid=[];
    for(let zIndex=0;zIndex<=nz;zIndex++) {
      const z=-128+(212*zIndex/nz), row=[];
      for(let xIndex=0;xIndex<=nx;xIndex++) {
        const x=side*(79+49*xIndex/nx);
        const y=boundaryHeight(x,z)-.5;
        row.push(point(x,y,z));
      } grid.push(row);
    }
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++) {
      const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i],d=grid[j+1][i+1];
      if(side>0) triangle(a,b,c,d); else triangle(b,a,d,c);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices); geo.computeVertexNormals();
  const terrain=mesh(geo,ground,root); terrain.name='Terrain to the distant horizon';
  return root;
}
