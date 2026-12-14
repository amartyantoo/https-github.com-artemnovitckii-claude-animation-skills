const motion=ReelsMotion;
function actorPV(role,x,y,s,option={}) {
  const root={x,y,s,flip:option.flip??1,lean:option.lean??0,profile:option.profile??1};
  const solved=motion.pose({...root,...option});
  return {root,solved,role,option};
}
function paintActorPV(c,{root,solved,role,option},hiddenArm) {
  const officer=role==='officer';
  const [a,b]=Object.values(solved.ankles);
  ellipse(c,(a[0]+b[0])/2,Math.max(a[1],b[1])+6,root.s*.18,root.s*.027,0);
  c.fillStyle='rgba(0,0,0,.52)';c.fill();
  drawStick(c,{...root,shadow:false,hat:'none',belt:false,kit:role,solved,hiddenArm,pointingArm:option.pointing,
    cols:officer?['#6d7482','#6d7482']:['#44353b','#44353b'],
    headTilt:solved.headTilt,face:{...solved.face,blink:Math.max(0,1-Math.abs((option.time??2)-.79)/.095)}});
}
// An attached prop can be drawn in the scene's foreground while its gripping
// fingers remain the last visible layer. Every location comes from the same wrist.
function paintGripPV(c,actor,hand) {
  const [x,y]=actor.solved.hands[hand], r=actor.root.s*.026;
  circle(c,x,y,r);fillStroke(c,'#d1cfca',actor.root.s*.011,PV.ink);
}
