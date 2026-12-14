import * as THREE from 'three';
import {ink,v,attach,finish,studio,diagram} from './studio.js';

const plan=window.REELS_PLAN;
export const DURATION=plan?.duration??8;
export const FADES=[];
export const CAPTIONS=[];
const LENGTH=1.36, LIMIT=.90, GRAVITY=9.81, SLOW=3;
const RELEASE=1.05, STEP=1/960;
const pivot=v(0,2.15,.09);
const position=(a)=>pivot.clone().add(v(LENGTH*Math.sin(a),-LENGTH*Math.cos(a)));
const arc=Array.from({length:41},(_,i)=>position(-LIMIT+2*LIMIT*i/40));

// Ideal rigid pendulum, released from rest. Symplectic integration gives a stable
// energy trajectory and supplies the turning point used by the final freeze.
const samples=[-LIMIT];
let theta=-LIMIT, speed=0;
do {
  speed-=GRAVITY/LENGTH*Math.sin(theta)*STEP;
  theta+=speed*STEP;
  samples.push(theta);
} while(speed>0);
const turnaround=RELEASE+(samples.length-1)*STEP*SLOW;
function angle(t) {
  const f=Math.max(0,Math.min(samples.length-1,(t-RELEASE)/SLOW/STEP));
  const k=Math.floor(f);
  return THREE.MathUtils.lerp(samples[k],samples[Math.min(k+1,samples.length-1)],f-k);
}

function build({makeStage}) {
  const scene=studio(makeStage);
  const camera=new THREE.PerspectiveCamera(42,9/16,.08,70);
  const steel=finish(0xb9cdd5,.82,.22), ivory=finish(ink.ivory,.29,.26);
  const rotor=new THREE.Group();
  rotor.position.copy(pivot);
  scene.add(rotor);
  attach(scene,new THREE.CylinderGeometry(.105,.105,.36,30).rotateX(Math.PI/2),steel,0,2.15,-.08);
  attach(rotor,new THREE.CylinderGeometry(.022,.022,LENGTH,16),steel,0,-LENGTH/2,0);
  attach(rotor,new THREE.SphereGeometry(.21,40,28),ivory,0,-LENGTH,0);
  attach(rotor,new THREE.TorusGeometry(.181,.019,12,40),steel,0,-LENGTH,.10);
  attach(rotor,new THREE.CylinderGeometry(.055,.055,.018,24).rotateX(Math.PI/2),steel,0,-LENGTH,.21);
  const draw=diagram();
  return {scene,camera,update(t) {
    const absolute=t;
    const shot=plan?.shots.find(s=>t>=s.start&&t<s.end);
    const progress=shot?(t-shot.start)/(shot.end-shot.start):0;
    const preset=shot?.camera.preset;
    const phases={establish:[0,1.8],mechanism:[RELEASE,turnaround],payoff:[4.8,8]};
    const phase=phases[preset];
    if(phase)t=THREE.MathUtils.lerp(...phase,progress);
    const theta=angle(t);
    const renderDiagram=(cam,title,body,infographic)=>{
      if(shot?.camera.position)cam.position.set(...shot.camera.position);
      if(shot?.camera.lookAt)cam.lookAt(...shot.camera.lookAt);
      draw(cam,title,body,({trace,pin,text})=>{
        infographic({trace,pin,text});
        const cue=shot?.caption;
        if(cue?.text&&absolute>=cue.start&&absolute<cue.end){
          const words=cue.text.split(/\s+/);
          for(let i=0;i<Math.min(16,words.length);i+=8)text(70,1020+28*i/8,words.slice(i,i+8).join(' '),19);
        }
      });
    };
    rotor.rotation.z=theta;
    if(shot) rotor.visible=shot.assets?.some(a=>a.id==='pendulum'&&a.visible!==false)??true;
    if(preset==='establish'||(!preset&&t<1.8)) {
      camera.position.set(.80,2.94,6.70); camera.lookAt(0,1.27,0);
      renderDiagram(camera,'THE PENDULUM','Release it without a push.',({pin})=>pin(position(theta).add(v(0,0,.2)),104,-65,'RELEASE'));
    } else if(preset==='mechanism'||(!preset&&t<4.75)) {
      camera.position.set(.03,1.99,6.18); camera.lookAt(0,1.19,0);
      renderDiagram(camera,'FASTEST AT THE BOTTOM','Gravity trades height for speed.',({trace,pin,text})=>{
        trace(arc,'#C9F65A','4 8');
        const p=position(theta).add(v(0,0,.24));
        const d=v(Math.cos(theta),Math.sin(theta)).multiplyScalar(.34);
        const head1=d.clone().normalize().applyAxisAngle(v(0,0,1),2.65).multiplyScalar(.09);
        const head2=d.clone().normalize().applyAxisAngle(v(0,0,1),-2.65).multiplyScalar(.09);
        const tip=p.clone().add(d);
        trace([p,tip]);
        trace([tip.clone().add(head1),tip,tip.clone().add(head2)]);
        pin(p,-48,105,'DIRECTION OF MOTION');
        text(70,960,shot?'MOTION SHOWN OVER ONE SWING':'3× SLOW MOTION',19,'#C9F65A');
      });
    } else {
      camera.position.set(0,2.37,6.47); camera.lookAt(0,1.25,0);
      renderDiagram(camera,'BACK TO THE SAME HEIGHT','In the ideal model, energy is conserved.',({trace,pin,text})=>{
        const a=position(-LIMIT).add(v(0,0,.24)),b=position(LIMIT).add(v(0,0,.24));
        trace([a,b],'#C9F65A','6 8');
        for(const p of [a,b]) trace([p.clone().add(v(0,-.07)),p.clone().add(v(0,.07))]);
        pin(a,22,-83,'START');
        pin(b,-26,-83,'TURN');
        if(t>=turnaround) text(70,960,'TURNING POINT · FREEZE FRAME',19,'#C9F65A');
      });
    }
    return {bloom:0,exposure:shot?.lighting?.exposure??1.04};
  }};
}
export const SHOTS=[{start:0,end:DURATION,build}];
