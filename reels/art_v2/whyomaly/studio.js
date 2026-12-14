import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const ink = {navy: 0x10243e, lime: 0xc9f65a, ivory: 0xf5f4e3};
export const v = (x,y,z=0) => new THREE.Vector3(x,y,z);
export function finish(color, metalness=0, roughness=.35) {
  return new THREE.MeshStandardMaterial({color, metalness, roughness});
}
export function attach(parent, geometry, material, x=0,y=0,z=0) {
  const mesh = new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export function block(parent,w,h,d,m,x,y,z,r=.03) {
  return attach(parent,new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/3,h/3,d/3)),m,x,y,z);
}
export function segment(parent,a,b,r,m) {
  const delta = b.clone().sub(a);
  const mid = a.clone().lerp(b,.5);
  const part = attach(parent,new THREE.CylinderGeometry(r,r,delta.length(),14),m,...mid);
  part.quaternion.setFromUnitVectors(v(0,1),delta.normalize());
  return part;
}
export function studio(makeStage) {
  const scene=makeStage({sun:2.4,sunDir:[-3,6,5],shadowSize:3.3});
  const sky=scene.userData.sky.material.uniforms;
  for (const [k,c] of Object.entries({top:0x0b1628,mid:ink.navy,horizon:0x243b53,floorC:0x10243e})) sky[k].value.set(c);
  scene.environmentIntensity=.78;
  block(scene,30,.12,30,finish(ink.navy,.13,.54),0,-.071,0);
  block(scene,3.55,.29,1.43,finish(0x263e58,.35,.33),0,.14,0,.085);
  block(scene,3.42,.075,1.32,finish(0x405971,.5,.38),0,.309,0,.025);
  const dark=finish(0x12263a,.4), steel=finish(0x8c9da7,.76,.26);
  for (const side of [-1,1]) {
    block(scene,.26,.09,.43,dark,side*1.48,.387,-.25);
    for(const z of [-.39,-.11]) attach(scene,new THREE.CylinderGeometry(.036,.036,.035,6),steel,side*1.48,.447,z);
    for(const y of [.48,2.1]) block(scene,.26,.08,.28,dark,side*1.48,y,-.25);
    block(scene,.105,1.68,.12,steel,side*1.48,1.28,-.25);
  }
  block(scene,3.15,.095,.15,steel,0,2.16,-.25);
  block(scene,.35,.18,.27,dark,0,2.15,-.21);
  const plate=block(scene,2.62,1.46,.045,finish(0x233d55,.25,.59),0,1.06,-.53,.022);
  const marks=finish(0x657a8b,.18,.52);
  for(let i=-12;i<=12;i++) block(scene,.012,i%3===0?.077:.039,.009,marks,i*.1,.415,-.498,.003);
  for(let i=0;i<6;i++) block(scene,2.6,.005,.009,marks,0,.53+i*.22,-.498,.002);
  plate.castShadow=false;
  return scene;
}

// SVG stays sharp over the native WebGL frame. All mechanism marks are projected each seek.
const svgNS='http://www.w3.org/2000/svg';
export function diagram() {
  document.getElementById('mechanism')?.remove();
  const layer=document.createElementNS(svgNS,'svg');
  layer.id='mechanism';
  layer.setAttribute('viewBox','0 0 720 1280');
  layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  document.getElementById('stage').append(layer);
  const node=(type,props,content)=>{
    const el=document.createElementNS(svgNS,type);
    for(const [key,value] of Object.entries(props)) el.setAttribute(key,value);
    if(content) el.textContent=content;
    layer.append(el);
  };
  return (camera,title,body,draw)=>{
    layer.replaceChildren();
    camera.updateMatrixWorld();
    const screen=p=>{const q=p.clone().project(camera);return [(q.x+1)*360,(1-q.y)*640];};
    const trace=(points,color='#C9F65A',dash='')=>node('polyline',{
      points:points.map(p=>screen(p).join(',')).join(' '),fill:'none',stroke:color,
      'stroke-width':2,'stroke-dasharray':dash,'stroke-linecap':'round'
    });
    const text=(x,y,s,size=21,color='#F5F4E3')=>node('text',{
      x,y,fill:color,'font-family':'Cap, sans-serif','font-size':size,'font-weight':700,
      stroke:'#10243E','stroke-width':3,'paint-order':'stroke','stroke-linejoin':'round'
    },s);
    const pin=(p,dx,dy,s)=>{
      const [x,y]=screen(p);
      const left=dx<0;
      node('path',{d:`M${x} ${y} l${dx} ${dy} h${left?-15:15}`,stroke:'#C9F65A','stroke-width':2,fill:'none'});
      node('circle',{cx:x,cy:y,r:4,fill:'#C9F65A'});
      const width=s.length*11;
      text(Math.max(66,Math.min(654-width,x+dx+(left?-20-width:20))),y+dy+6,s,19);
    };
    text(70,208,title,38);
    text(70,248,body,22);
    draw({trace,pin,text});
  };
}
