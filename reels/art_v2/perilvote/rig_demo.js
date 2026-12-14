const SHOTS=[];
const floor=1290, size=865;
function lab(c) {
  controlRoom(c);
  facet(c,[[0,1150],[1080,1150],[1080,1920],[0,1920]],'#292c34');
  line(c,0,floor,1080,floor,5,'#4e5560');
  for(let i=0;i<15;i++)line(c,50+i*70,floor-12,50+i*70,floor,3,'#656974');
}
function sample(t,options,actor='technician') {
  return actorPV(actor,options.x??535,options.y??floor,size,{gaze:[580,780],...options,time:t});
}
function insert(start,end,label,caption,draw){
  SHOTS.push({start,end,tr:'cut',draw(c,t){lab(c);draw(c,t);captionPV(c,label,caption);}});
}
insert(0,2.4,'LOCOMOTION','Run to the marker and settle.',(c,t)=>{
  paintActorPV(c,actorPV('officer',740,1130,440,{gaze:[410,760]}));
  paintActorPV(c,sample(t,motion.locomotion(t,{from:860,to:355,y:floor,s:size,start:0,end:1.75,mode:'run',flip:-1})));
});
insert(2.4,4.7,'OVERHEAD REACH','Left hand points to the status lamp.',(c,t)=>{
  panel(c,213,633,71,77,'#422a2c','#67626a',8);circle(c,248,669,19);fillStroke(c,PV.red,4);
  const target=motion.action(t,{kind:'point',start:0,end:2.3,ready:[414,980],target:[277,674]});
  paintActorPV(c,sample(t,{targets:{L:target},pointing:'L',gaze:[248,669]}));
});
insert(4.7,7.2,'BUTTON CONTACT','Right hand presses and withdraws.',(c,t)=>{
  const config={kind:'press',start:0,end:2.5,ready:[675,1050],target:[755,919]};
  const actor=sample(t,{targets:{R:motion.action(t,config)},pointing:'R',gaze:[777,945]});
  const contact=sample(t,{targets:{R:motion.action(1.7,config)}});
  function fingertip(p) {
    const [, , hand, angle]=p.solved.arms.R;
    return motion.world(p.root,[hand[0]+Math.cos(angle)*.038,hand[1]+Math.sin(angle)*.038]);
  }
  const button=fingertip(contact), tip=fingertip(actor);
  const pressed=Math.hypot(tip[0]-button[0],tip[1]-button[1])<10;
  panel(c,button[0]-55,button[1]-101,160,197,'#373d47','#16191e',11);
  circle(c,...button,25);fillStroke(c,pressed?'#872d28':PV.red,4);
  paintActorPV(c,actor);
});
insert(7.2,10.1,'TRANSFER','The receiver grips before the release.',(c,t)=>{
  const handoff=motion.ramp(t,.55,1.3);
  const source=motion.blend([460,1040],[540,1012],handoff);
  const receiver=motion.action(t,{kind:'grab',start:.32,end:2.1,ready:[656,1050],target:source,finish:source});
  const release=motion.ramp(t,1.26,1.7);
  const tech=actorPV('technician',333,floor,690,{targets:{R:motion.blend(source,[450,1100],release)},gaze:source});
  const op=actorPV('officer',744,floor,690,{flip:-1,targets:{R:receiver},gaze:source});
  paintActorPV(c,tech);paintActorPV(c,op);
  const holder=t<1.30?tech:op;
  const [x,y]=motion.grip([holder.solved.hands.R],[0,60]);
  dispatch(c,x,y,.39,-.07);
  paintGripPV(c,holder,'R');
});
insert(10.1,12.7,'CARRY TURN','Keep the dispatch slip in both hands.',(c,t)=>{
  const turn=motion.turning(t,{start:.36,end:1.72});
  const gap=48*turn.profile;
  const hands={L:[535-turn.flip*gap,951],R:[535+turn.flip*gap,951]};
  const actor=sample(t,{...turn,targets:hands,gaze:[535,919]});
  paintActorPV(c,actor);
  const [x,y]=motion.grip(Object.values(actor.solved.hands),[0,66]);
  c.save();c.translate(x,y);c.scale(.53+.47*turn.profile,1);dispatch(c,0,0,.43,0);c.restore();
  paintGripPV(c,actor,'L');paintGripPV(c,actor,'R');
});
insert(12.7,15,'PULL AND RELEASE','Pull the lever, then return to neutral.',(c,t)=>{
  panel(c,195,942,168,173,'#373d47','#16191e',10);
  const hand=motion.action(t,{kind:'pull',start:0,end:2.3,ready:[406,1050],target:[338,1020]});
  const lever=motion.blend([329,1020],hand,.75*motion.ramp(t,.68,1.1));
  line(c,250,1090,...lever,17,PV.steel);
  circle(c,...lever,19);fillStroke(c,PV.red,4);
  paintActorPV(c,sample(t,{targets:{L:hand},gaze:lever,emotion:motion.ramp(t,.8,1.24)*.56}));
});
