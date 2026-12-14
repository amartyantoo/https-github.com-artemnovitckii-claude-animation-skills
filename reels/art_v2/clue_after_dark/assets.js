const cad = {
  teal:0x273a43, amber:0xd8aa65, ivory:0xf5f4e3, ink:0x101c22,
  steel:0x52646b, painted:0x34434a
};
function cube(parent,w,h,d,x,y,z,material) {
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
function group(parent,x,y,z) {
  const g=new THREE.Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
}
function pipe(parent,a,b,r,material,sides=8) {
  const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),dir=q.clone().sub(p);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,dir.length(),sides),material);
  mesh.position.copy(p.lerp(q,.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  parent.add(mesh);
  return mesh;
}
function sign(label,w=128,h=32,background=cad.teal,foreground=cad.ivory) {
  return basic({map:tex(w,h,(g)=>{
    noise(g,0,0,w,h,background,.06);
    px(g,0,0,col(cad.steel),w,1); px(g,0,h-1,col(cad.ink),w,1);
    const scale=Math.min(3,Math.floor((w-8)/(6*label.length)));
    bitText(g,label,Math.round((w-label.length*6*scale+scale)/2),Math.floor((h-7*scale)/2),scale,col(foreground));
  })});
}
function label(parent,name,w,h,x,y,z,material) {
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material||sign(name));
  mesh.position.set(x,y,z);parent.add(mesh);
  return mesh;
}
function agedSurface(kind) {
  const palette={plaster:0x657478,tile:0x555f60,ceiling:0x48585c,door:0x39464a};
  return lam({map:tex(64,64,(g)=>{
    noise(g,0,0,64,64,palette[kind],.12);
    if(kind==='tile'||kind==='ceiling') {
      for(let i=0;i<64;i+=32) {
        px(g,0,i,col(cad.ink),64,2); px(g,i,0,col(cad.ink),2,64);
        px(g,0,i+2,col(palette[kind],1.22),64,1); px(g,i+2,0,col(palette[kind],1.17),1,64);
      }
    }
    for(let i=0;i<65;i++) {
      const x=rnd()*64|0,y=rnd()*64|0;
      px(g,x,y,col(palette[kind],.64+rnd()*.6),1+(rnd()*3|0),kind==='plaster'?1+(rnd()*9|0):1);
    }
    if(kind==='door') for(const x of [3,11,45,58]) px(g,x,51,col(0x1d2b30),2,9);
  })});
}
function plane(parent,w,h,repeatX,repeatY,material,x,y,z,rx=0,ry=0) {
  const mesh=new THREE.Mesh(uvs(new THREE.PlaneGeometry(w,h),repeatX,repeatY),material);
  mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0); parent.add(mesh);
  return mesh;
}
function corridor(parent) {
  const steel=lam({color:cad.steel}),wainscot=lam({color:0x31464e}),ink=lam({color:cad.ink}),doorPaint=agedSurface('door');
  const plaster=agedSurface('plaster'),tile=agedSurface('tile'),ceiling=agedSurface('ceiling');
  const brass=lam({color:cad.amber});
  const lit=basic({color:0xf2bc76});
  const box=(...args)=>cube(parent,...args);
  plane(parent,4.2,19,3,14,tile,0,0,-4,-Math.PI/2);
  plane(parent,4.2,19,3,10,ceiling,0,3.55,-4,Math.PI/2);
  for(const s of [-1,1]) {
    plane(parent,19,3.55,9,2,plaster,s*2.08,1.77,-4,0,-s*Math.PI/2);
    plane(parent,19,.93,10,1,wainscot,s*2.065,.51,-4,0,-s*Math.PI/2);
    box(.11,.12,19,s*2,.09,-4,ink);
    box(.08,.07,19,s*2,1.03,-4,steel);
    pipe(parent,[s*1.72,3.28,5],[s*1.72,3.28,-13],.077,steel);
    pipe(parent,[s*1.92,3.08,5],[s*1.92,3.08,-13],.036,ink);
    for(const z of [1,-2.8,-6.6,-10.4]) {
      box(.25,.10,.27,s*1.72,3.33,z,ink);
      const bay=group(parent,s*2.004,0,z);
      bay.rotation.y=-s*Math.PI/2;
      for(const x of [-.54,.54]) cube(bay,.10,2.52,.11,x,1.26,0,ink);
      cube(bay,1.18,.12,.11,0,2.52,0,ink);
      cube(bay,.98,2.39,.075,0,1.195,.017,doorPaint);
      cube(bay,.28,.58,.035,-.14,1.89,.063,ink);
      cube(bay,.224,.52,.028,-.14,1.89,.086,steel);
      cube(bay,.091,.20,.04,.38,1.10,.070,ink);
      cube(bay,.17,.040,.082,.34,1.14,.11,brass);
      label(bay,'0'+String(4+Math.round((1-z)/3.8)*2+(s+1)/2),.24,.105,.29,1.94,.062);
    }
  }
  for(const z of [1,-3.9,-8.8]) {
    box(1.17,.155,.39,0,3.43,z,ink);
    box(.98,.05,.22,0,3.338,z,lit);
    for(const x of [-.35,0,.35]) box(.023,.055,.25,x,3.315,z,steel);
    const lamp=new THREE.PointLight(cad.amber,12,8,2);
    lamp.position.set(0,3.20,z);parent.add(lamp);
    if(z===-8.8) parent.userData.flicker=lamp;
  }
  const cabinet=group(parent,1.57,0,-5.24);
  cube(cabinet,.77,1.28,.6,0,.72,0,doorPaint);
  for(const y of [.35,.68,1.01]) {
    cube(cabinet,.71,.30,.055,0,y,.31,steel);
    cube(cabinet,.22,.035,.075,0,y+.045,.37,ink);
  }
  cube(cabinet,.86,.075,.68,0,1.40,0,steel);
  const vent=group(parent,-1.96,2.4,-5.85);
  vent.rotation.y=Math.PI/2;
  cube(vent,.70,.42,.09,0,0,0,ink);
  for(let i=0;i<6;i++) cube(vent,.58,.024,.10,0,i*.056-.143,.045,steel);
  box(.18,.50,.29,-1.94,1.42,-.8,ink);
  pipe(parent,[-1.95,1.66,-.8],[-1.95,3.07,-.8],.026,steel);
  label(parent,'DRILL WING',1.48,.30,0,2.81,-12.56,sign('DRILL WING',128,32,cad.ink,cad.amber));
  return {steel,ink,doorPaint,brass,plaster,tile,lit};
}
function tagKey(parent,materials) {
  const tag=group(parent,1.56,1.446,-5.23);
  tag.rotation.y=-.12;
  const paper=lam({color:cad.ivory});
  cube(tag,.48,.015,.29,0,0,0,paper);
  plane(tag,.48,.29,1,1,sign('DRILL KEY',96,48,0xb9ae8b,0x1d2b30),0,.009,0,-Math.PI/2);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.050,.012,5,12),materials.brass);
  ring.rotation.x=Math.PI/2;ring.position.set(-.12,.025,-.14);tag.add(ring);
  cube(tag,.24,.027,.049,-.016,.031,-.23,materials.brass);
  for(const x of [.03,.079]) cube(tag,.039,.023,.047,x,.031,-.20,materials.brass);
  return tag;
}
function mannequin(parent,materials) {
  const model=group(parent,0,.17,0);
  const cloth=lam({color:0x465558}),mask=lam({color:0xc2b59b}),pants=lam({color:0x283439});
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.34,.23,.70,7),cloth);
  body.scale.z=.66;body.position.y=1.30;model.add(body);
  const head=new THREE.Mesh(new THREE.IcosahedronGeometry(.23,1),mask);
  head.scale.set(.84,1.16,.85);head.position.set(0,1.96,0);model.add(head);
  pipe(model,[0,1.59,0],[0,1.78,0],.085,materials.ink);
  for(const s of [-1,1]) {
    pipe(model,[s*.25,1.54,0],[s*.38,1.21,.04],.097,cloth);
    pipe(model,[s*.38,1.21,.04],[s*.35,.91,.10],.072,cloth);
    pipe(model,[s*.35,.91,.10],[s*.35,.79,.10],.054,mask);
    pipe(model,[s*.125,1.05,0],[s*.16,.51,.015],.116,pants);
    pipe(model,[s*.16,.51,.015],[s*.17,.14,.035],.088,pants);
    cube(model,.19,.125,.30,s*.17,.071,.085,materials.ink);
  }
  cube(model,.13,.012,.014,0,1.935,.182,materials.ink);
  const neckMount=new THREE.Mesh(new THREE.CylinderGeometry(.104,.104,.045,10),materials.steel);
  neckMount.position.y=1.695;model.add(neckMount);
  cube(model,.12,.145,.012,-.11,1.40,.224,materials.brass);
  cube(model,.095,.03,.015,-.11,1.40,.233,materials.ink);
  cube(model,.30,.13,.025,0,1.76,.13,materials.ink);
  cube(model,.042,.7,.018,0,1.29,.226,materials.ink);
  return model;
}
