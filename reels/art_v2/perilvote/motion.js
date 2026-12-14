/* Canonical rig coordinates: x right, y down, the feet at y=0.
 * L/R name the rig sockets at negative/positive X before root mirroring.
 * Public targets are scene coordinates, upstream of the shot's camera.
 */
const ReelsMotion = (() => {
  const ARM = [.14,.13], LEG = [.155,.155], HANDS = ['L','R'];
  const side = hand => hand === 'L' ? -1 : 1;
  const clamp = (x,lo=0,hi=1) => Math.max(lo,Math.min(hi,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
  const ramp = (t,a,b) => smooth((t-a)/(b-a));
  const blend = (a,b,t) => a.map((v,i)=>mix(v,b[i],t));
  const shoulder = hand => [side(hand)*.10,-.535];
  const hip = hand => [side(hand)*.055,-.30];
  const magnitude = ([x,y]) => Math.hypot(x,y);
  const rotate = ([x,y],a) => [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
  function world(root,p) {
    const [x,y]=rotate(p,root.lean);
    return [root.x+root.s*root.flip*(root.profile??1)*x,root.y+root.s*y];
  }
  function local(root,p) {
    return rotate([(p[0]-root.x)*root.flip/(root.s*(root.profile??1)),(p[1]-root.y)/root.s],-root.lean);
  }

  // Solve the triangle in rig space. Each socket owns its bend branch for
  // the whole take. Mirroring the root mirrors all three joints together.
  function chain(origin,target,lengths,bend,{min=8,max=149}={}) {
    const [a,b]=lengths;
    const d=[target[0]-origin[0],target[1]-origin[1]];
    const r=magnitude(d);
    const direction=r>1e-8?d.map(v=>v/r):[0,1];
    const distance=degrees=>Math.sqrt(a*a+b*b+2*a*b*Math.cos(degrees*Math.PI/180));
    const reach=clamp(r,distance(max),distance(min));
    const adjacent=(a*a+reach*reach-b*b)/(2*reach);
    const normal=bend*Math.sqrt(Math.max(0,a*a-adjacent*adjacent));
    const joint=[origin[0]+direction[0]*adjacent+direction[1]*normal,
                 origin[1]+direction[1]*adjacent-direction[0]*normal];
    const end=origin.map((v,i)=>v+direction[i]*reach);
    return [origin,joint,end,Math.atan2(end[1]-joint[1],end[0]-joint[0])];
  }
  // An insert has its own camera framing. Its shoulder is fixed just outside
  // the image, above the neutral grip. Entering from the other edge mirrors
  // the chain and the bend together, keeping either elbow below the reach.
  function closeupArm(grip,{width,entry,neutralGrip=grip}) {
    const shoulder=[width*(entry<0?-.065:1.065),neutralGrip[1]-width*.095];
    const scale=magnitude(shoulder.map((v,i)=>v-neutralGrip[i]))/.213;
    return chain(shoulder,grip,ARM.map(length=>length*scale),entry,{min:15,max:125});
  }
  const inReach = (root,hand,target) => {
    const d=local(root,target).map((v,i)=>v-shoulder(hand)[i]);
    const r=magnitude(d);
    return r>=.073 && r<=.269;
  };
  function pose({x,y,s,flip=1,lean=0,profile=1,targets={},armBends={},feet={},gait=0,gaze,emotion=0}) {
    if(![x,y,s,lean,profile].every(Number.isFinite)||s<=0||profile<=0||![1,-1].includes(flip))
      throw new Error('Invalid character transform');
    const root={x,y,s,flip,lean,profile};
    const arms={},legs={},hands={},ankles={};
    for(const hand of HANDS) {
      const k=side(hand);
      const handTarget=targets[hand]?local(root,targets[hand]):[k*.132+gait*k*.048,-.279+Math.abs(gait)*.045];
      const footTarget=feet[hand]?local(root,feet[hand]):[k*.088,0];
      const bend=armBends[hand];
      arms[hand]=chain(shoulder(hand),handTarget,ARM,bend===1||bend===-1?bend:k);
      legs[hand]=chain(hip(hand),footTarget,LEG,k,{min:3,max:137});
      hands[hand]=world(root,arms[hand][2]);
      ankles[hand]=world(root,legs[hand][2]);
    }
    const look=gaze?local(root,gaze):[0,-.765];
    const dx=clamp(look[0]*2,-1,1),dy=clamp((look[1]+.765)*2,-1,1);
    const mood=clamp(emotion);
    return {
      ...root, arms,legs,hands,ankles,
      armBack:flip===1?'L':'R',
      headTilt:dx*.06+dy*.07, face:{turn:dx*.36,look:[dx,dy],browUp:.44*mood,
        browAng:.17-.27*mood,eyes:mood>.65?'wide':'normal',mouth:mood>.72?'o':'flat',eyeR:.030}
    };
  }

  // Each stance ankle keeps its absolute scene coordinate until its next
  // swing. The swing path has zero endpoint velocity in both dimensions.
  function locomotion(t,{from,to,y,s,start,end,mode='walk',flip=Math.sign(to-from)||1}) {
    const u=clamp((t-start)/(end-start));
    const strideLimit=mode==='run'?.126:.090;
    const count=Math.max(2,2*Math.ceil(Math.abs(to-from)/(2*s*strideLimit)));
    const rootX=mix(from,to,u);
    const feet={},planted={};
    const substep=(u*count)%1;
    const flight=mode==='run'&&u>0&&u<1&&substep>.32&&substep<.63
      ? .027*s*Math.sin(Math.PI*(substep-.32)/.31)**2 : 0;
    for(const hand of HANDS) {
      const lane=side(hand)*flip*.072*s;
      let anchor=from+lane, lift=0, contact=true;
      for(let step=hand==='L'?0:1;step<count;step+=2) {
        const a=step/count, b=(step+1)/count;
        const next=(b>=1-1/count?to:mix(from,to,(step+1.5)/count))+lane;
        if(u<=a) break;
        if(u>=b) {anchor=next;continue;}
        const phase=(u-a)/(b-a);
        anchor=mix(anchor,next,smooth(phase));
        lift=(mode==='run'?.088:.051)*s*Math.sin(Math.PI*phase)**2;
        contact=false; break;
      }
      feet[hand]=[anchor,y-Math.max(lift,flight)];
      planted[hand]=contact&&flight===0;
    }
    const gaitEnvelope=ramp(u,0,.1)*(1-ramp(u,.9,1));
    return {x:rootX,y:y+s*(.072+.016*Math.sin(u*count*Math.PI)**2*gaitEnvelope)-flight*.72,s,flip,feet,planted,
      gait:Math.sin(u*count*Math.PI)*gaitEnvelope,lean:(mode==='run'?.10:.045)*gaitEnvelope};
  }

  // A turn is a projected half-turn with a held pose in the narrow side view.
  // Rig sides remain stable and world-space hand targets stay fixed at the cut.
  function turning(t,{start,end,from=1}) {
    const progress=ramp(t,start,end);
    return {flip:progress<.5?from:-from, profile:Math.max(.055,Math.abs(Math.cos(Math.PI*progress))), progress};
  }
  // Cross-body transitions can traverse the shoulder's excluded reach disk.
  // Interpolation outside that disk stays linear. Through it, swing the target
  // around the joint and retain a consistent wrist direction.
  function transitionTarget(root,hand,from,to,u) {
    const origin=shoulder(hand);
    const vector=p=>local(root,p).map((v,i)=>v-origin[i]);
    const a=vector(from),b=vector(to),d=b.map((v,i)=>v-a[i]);
    const closest=clamp(-(a[0]*d[0]+a[1]*d[1])/Math.max(1e-8,d[0]**2+d[1]**2));
    if(magnitude(blend(a,b,closest))>=.074) return blend(from,to,u);
    const angle=Math.atan2(a[1],a[0]),end=Math.atan2(b[1],b[0]);
    const arc=Math.atan2(Math.sin(end-angle),Math.cos(end-angle));
    const radius=mix(Math.max(.074,magnitude(a)),Math.max(.074,magnitude(b)),u);
    return world(root,[origin[0]+radius*Math.cos(angle+arc*u),origin[1]+radius*Math.sin(angle+arc*u)]);
  }
  function action(t,{kind,start,end,ready,target,finish=ready,hold=.5,root,hand}) {
    const u=clamp((t-start)/(end-start));
    const approach=kind==='point'?.42:.49;
    const move=(a,b,u)=>root&&hand?transitionTarget(root,hand,a,b,u):blend(a,b,u);
    const pull=kind==='pull',push=kind==='push',press=kind==='press';
    const advance=press?6:push?32:pull?-30:0;
    const intent=target.map((v,i)=>v+(v-ready[i])*advance/Math.max(1,magnitude(target.map((x,j)=>x-ready[j]))));
    if(u<.16) return move(ready,blend(ready,target,-.08),ramp(u,0,.16));
    if(u<approach) return move(blend(ready,target,-.08),target,ramp(u,.16,approach));
    if(u<hold+.18) return move(target,intent,ramp(u,approach,hold+.18));
    if(kind==='hold'||kind==='grab') return intent;
    return move(intent,finish,ramp(u,hold+.18,1));
  }
  function grip(hands,offset=[0,0]) {
    const center=hands.reduce((p,h)=>[p[0]+h[0]/hands.length,p[1]+h[1]/hands.length],[0,0]);
    return [center[0]+offset[0],center[1]+offset[1]];
  }
  // Socket tracks are resolved at absolute clip time. Releasing a prop
  // keeps the last contact transform, including on an out-of-order seek.
  function attachment(t,position,contacts,sampleWrist) {
    const active=contacts.findLast(c=>t>=c.at);
    if(!active)return {position,contact:null};
    const ended=active.releaseAt!=null&&t>=active.releaseAt;
    const wrist=sampleWrist(active.actor,active.hand,ended?active.releaseAt:t);
    return {position:grip([wrist],active.offset??[0,0]),contact:ended?null:active};
  }
  return {ARM,LEG,HANDS,shoulder,hip,clamp,mix,smooth,ramp,blend,world,local,chain,closeupArm,inReach,pose,locomotion,turning,action,transitionTarget,grip,attachment};
})();
globalThis.ReelsMotion=ReelsMotion;
