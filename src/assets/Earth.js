import * as THREE from 'three';

// A periodic micro-height field. Pack diffuse grit, fine normals and a
// moisture mask into a single linear texture shared by all ten courses.
let soil;
function soilDetail() {
  if (soil) return soil;
  const w = 512, n=w*w, h=new Float32Array(n), mask = new Float32Array(n);
  let s=947;
  const random = () => (s=(s*1664525+1013904223)>>>0)/4294967296;
  const index = (x,y) => (x&511)+((y&511)<<9);
  for (let scale=128;scale>=1;scale/=2) {
    const pixels=w/scale, m=pixels-1;
    const values = Float32Array.from({length:pixels*pixels},()=>random()-.5);
    const noise = (x,y) => values[(y&m)*pixels + (x&m)];
    for (let y=0;y<w;y++) {
      const cy=Math.floor(y/scale), v=y/scale-cy, ty=v*v*(3-2*v);
      for (let x=0;x<w;x++) {
        const cx=Math.floor(x/scale), u=x/scale-cx, tx=u*u*(3-2*u);
        const b = noise(cx,cy)*(1-tx)+noise(cx+1,cy)*tx;
        const c = noise(cx,cy+1)*(1-tx)+noise(cx+1,cy+1)*tx;
        const sample=b*(1-ty)+c*ty;
        h[y*w+x]+= sample*(scale>16 ? .18 : .29);
        if (scale>=8) mask[y*w+x]+=sample*.55;
      }
    }
  }
  for (let i=0;i<3900;i++) {
    const x=Math.trunc(w*random()),y=Math.trunc(w*random());
    const size=.58+random()**4*4.8;
    const strength=(random()>.2 ? 1 : -1)*(.16+.38*random());
    for(let dy=-5;dy<=5;dy++) for(let dx=-6;dx<=6;dx++) {
      const d=(dx*dx*.68+dy*dy*1.2)/(size*size);
      if(d<1) h[index(x+dx,y+dy)]+=strength*(1-d);
    }
  }
  const bytes=new Uint8ClampedArray(n*4);
  for(let y=0;y<w;y++) for(let x=0;x<w;x++) {
    const i=y*w+x;
    const dx=h[index(x+1,y)]-h[index(x-1,y)];
    const dy=h[index(x,y+1)]-h[index(x,y-1)];
    bytes[4*i]=123+141*h[i]+74*(dx+dy);
    bytes[4*i+1]=128-170*dx;
    bytes[4*i+2]=128-170*dy;
    bytes[4*i+3]=125+163*mask[i];
  }
  soil=new THREE.DataTexture(new Uint8Array(bytes.buffer),w,w);
  soil.wrapS=soil.wrapT=THREE.RepeatWrapping;
  soil.magFilter=THREE.LinearFilter;
  soil.minFilter=THREE.LinearMipmapLinearFilter;
  soil.generateMipmaps=true;
  soil.anisotropy=4;
  soil.needsUpdate=true;
  return soil;
}

export function detailEarth(mat, { road=false, wet=false, night=false }={}) {
  const map=soilDetail();
  mat.customProgramCacheKey=()=> 'earth-' + [road,wet,night].join('-');
  mat.onBeforeCompile = shader => {
    shader.uniforms.soilField = { value:map };
    shader.fragmentShader = 'uniform sampler2D soilField;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 grainUV = vMapUv * ${road?'vec2(5.7,4.19)':'vec2(4.1,4.1)'};
        vec4 grit = texture2D(soilField,grainUV);
        vec4 bed = texture2D(soilField,vec2(grainUV.y,-grainUV.x)*.227);
        float film = smoothstep(.41,.73,grit.a*.32+bed.a*.68 + .07*(grit.r-.5));
        diffuseColor.rgb *= max(.23,.96 + (grit.r-.48)*2.22 + (bed.r-.48)*.87);
        diffuseColor.rgb += ${road?'vec3(.048,.038,.026)':'vec3(.035,.031,.015)'} * (bed.r+grit.r)*.54;
        ${wet ? 'diffuseColor.rgb += vec3(.046,.043,.034); diffuseColor.rgb *= 1.15 - film*.29;' : ''}
        ${road ? 'diffuseColor.rgb *= vec3(.89,.94,.97);' : ''}
        ${night && road ? 'diffuseColor.rgb *= 1.04 + .23*cos(vMapUv.y*1.78);' : ''}
      `)
      .replace('#include <lights_phong_fragment>', `
        #include <lights_phong_fragment>
        ${wet ? 'material.specularStrength *= .15 + film * 1.45;' : ''}
      `)
      .replace('#include <envmap_fragment>', `
        #include <envmap_fragment>
        ${mat.isMeshPhongMaterial && wet ? `
          float grazing = 1.0 - max(0.0, dot(normal, normalize(vViewPosition)));
          outgoingLight += vec3(.32,.40,.49) * (.09 + film * .56) * grazing * grazing;
        ` : ''}
      `)
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        roughnessFactor = ${wet ? 'mix(.69,.12,film)' : 'clamp(roughnessFactor + (grit.a-.5)*.18,.55,1.)'};
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 slopes = (grit.gb-.5)*${wet?'(.93-.76*film)':'.94'};
        normal=normalize(normal+mat3(viewMatrix)*vec3(slopes.x,0.,slopes.y));
      `);
  };
  return mat;
}

// Irregular transparent shore around a shallow reflection, with a few wavelets.
export function poolTexture() {
  const w=128;
  const data=new Uint8ClampedArray(w*w*4);
  for (let y=0;y<w;y++) for (let x=0;x<w;x++) {
    const u=x/64-1,v=y/64-1;
    const radius=Math.hypot(u,v)+.08*Math.sin(u*13+v*7)+.045*Math.cos(19*v-3*u)+.04*Math.cos(33*u+8*v);
    const wave=10*Math.cos(y*.8+u*4)+7*Math.sin(y*1.62+u*7);
    const i=4*(y*w+x);
    data[i]=107+wave; data[i+1]=131+wave; data[i+2]=144+wave;
    data[i+3]=200*(1-THREE.MathUtils.smoothstep(radius,.61,.88));
  }
  const map=new THREE.DataTexture(new Uint8Array(data.buffer),w,w);
  map.colorSpace=THREE.SRGBColorSpace;
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}
