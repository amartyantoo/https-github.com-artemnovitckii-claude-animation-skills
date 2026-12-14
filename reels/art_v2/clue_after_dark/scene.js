scene.background.set(0x18272e);
scene.fog=new THREE.FogExp2(0x18272e,.073);
const set=group(scene,0,0,0);
const m=corridor(set);
const tag=tagKey(set,m);
for(const s of [-1,1]) cube(set,1.35,3.55,.29,s*1.47,1.78,-12.70,m.plaster);
cube(set,1.77,.91,.29,0,3.12,-12.70,m.plaster);
cube(set,4.2,3.55,.21,0,1.77,-16.01,m.plaster);
for(const x of [-.86,.86]) cube(set,.12,2.66,.25,x,1.33,-12.56,m.ink);
const gate=group(set,-.80,0,-12.63);
cube(gate,1.64,1.84,.12,.82,.92,0,m.doorPaint);
cube(gate,1.64,.32,.12,.82,2.46,0,m.doorPaint);
for(const x of [.115,1.525]) cube(gate,.23,.55,.12,x,2.03,0,m.doorPaint);
for(const y of [1.84,2.30]) cube(gate,1.30,.068,.15,.82,y,.04,m.ink);
for(const x of [.207,1.433]) cube(gate,.064,.47,.15,x,2.07,.04,m.ink);
const glass=lam({color:0x385758,opacity:.32,transparent:true,depthWrite:false,side:THREE.DoubleSide});
plane(gate,1.16,.39,1,1,glass,.82,2.07,0);
plane(set,4.2,3.8,3,3,m.tile,0,0,-14.5,-Math.PI/2);
cube(gate,.13,.21,.11,1.44,1.04,.101,m.ink);
cube(gate,.26,.046,.09,1.37,1.09,.17,m.brass);
const pedestal=group(set,0,0,-14.28);
const base=new THREE.Mesh(new THREE.CylinderGeometry(.61,.70,.17,12),m.ink);
base.position.y=.085;pedestal.add(base);
const dummy=mannequin(pedestal,m);
label(set,'DRILL UNIT',.8,.22,0,.27,-13.65,sign('DRILL UNIT',96,32,cad.ink,cad.amber));
const back=new THREE.PointLight(0xffc782,17,7,2);
back.position.set(-.55,2.57,-15.08);scene.add(back);
const cold=new THREE.PointLight(0x82b9cb,4.2,6,2);
cold.position.set(1.46,2.38,-10.65);scene.add(cold);
const front=new THREE.PointLight(0xf6c288,9,6,2);
front.position.set(1.21,2.40,-12.7);scene.add(front);
const keyLight=new THREE.PointLight(0xd8aa65,3.2,2.5,2);
keyLight.position.set(1.29,1.93,-5.08);scene.add(keyLight);
scene.add(new THREE.HemisphereLight(0x829eaa,0x283037,1.15));

const title=document.createElement('header');
title.className='cad-title';title.textContent='CLUE AFTER DARK';
document.getElementById('root').append(title);
const sub=document.createElement('div');
sub.className='cad-caption';
document.getElementById('root').append(sub);
function caption(lead,rest) {
  if(sub.dataset.lead===lead&&sub.dataset.rest===rest) return;
  const accent=document.createElement('strong');accent.textContent=lead;
  sub.dataset.lead=lead;sub.dataset.rest=rest;sub.replaceChildren(accent,document.createTextNode(rest));
}

function renderAt(t) {
  const absolute=t;
  const shot=window.REELS_PLAN?.shots.find(s=>t>=s.start&&t<s.end);
  const preset=shot?.camera.preset;
  const spans={establish:[0,2.30],approach:[2.30,4.75],evidence:[4.75,6.45],reveal:[6.45,10]};
  if(shot) t=lerp(...spans[preset],(t-shot.start)/(shot.end-shot.start));
  if(shot){
    const keyPlacement=shot.assets?.find(asset=>asset.id==='drill_key')?.position;
    tag.position.set(...(keyPlacement??[1.56,1.446,-5.23]));
    const dummyPlacement=shot.assets?.find(asset=>asset.id==='dummy')?.position;
    pedestal.position.set(...(dummyPlacement??[0,0,-14.28]));
    front.intensity=shot.lighting?.key??9;
  }
  gate.rotation.y=smooth(6.11,7.53,t)*1.52;
  dummy.rotation.y=-.88+Math.min(t,10)*.145;
  set.userData.flicker.intensity=12*(1-.63*Math.max(0,1-Math.abs(t-2.85)/.115));
  if(t<2.30) {
    camera.fov=64;camera.position.set(-1.04,1.34,-3.35-t*.13);camera.lookAt(-.17,1.82,-10.95);
    caption('DRILL WING',' • 02:13');
  } else if(t<4.75) {
    camera.fov=52; camera.position.set(.69,1.54,-8.92-(t-2.3)*.46);
    camera.lookAt(.13,1.48,-12.64);
    caption('A shadow',' behind the glass.');
  } else if(t<6.45) {
    camera.fov=43; camera.position.set(1.18,2.27,-4.59);
    camera.lookAt(tag.position.x,tag.position.y,tag.position.z-.08);
    caption('A drill key',' on the cabinet.');
  } else {
    camera.fov=57; camera.position.set(.26,1.42,-10.98-(t-6.45)*.075);
    camera.lookAt(-.035,1.24,-14.28);
    if(t<8) caption('The door',' swings inward.');
    else caption('A training dummy.',' The base was turning.');
  }
  if(shot){
    if(shot.camera.position)camera.position.set(...shot.camera.position);
    if(shot.camera.lookAt)camera.lookAt(...shot.camera.lookAt);
    if(shot.camera.fov)camera.fov=shot.camera.fov;
    const cue=shot.caption;
    if(cue?.text&&absolute>=cue.start&&absolute<cue.end) caption('',' '+cue.text);

  }
  camera.updateProjectionMatrix();
  renderer.render(scene,camera);
}
window.renderAt=renderAt;
window.addEventListener('hf-seek',e=>renderAt(e.detail.time));
renderAt(window.__hfThreeTime||0);
</script></div></body></html>
