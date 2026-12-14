// Story, camera and placement data live in the scene plan. This adapter selects
// existing Canvas assets and samples all motion at a shot-local time.
function relayRoom(c,alternate) {
  controlRoom(c);
  if(!alternate)return;
  panel(c,283,445,585,267,'#17202a','#0b0d10',5);
  for(let i=0;i<8;i++) line(c,303,463+i*30,850,463+i*30,2,'#303a45');
  type(c,'MOUNTAIN RELAY',315,494,28,{font:'Mono',color:'#b8bfc7'});
  const trace=[[305,645],[428,645],[485,575],[579,620],[650,552],[763,636],[845,636]];
  path(c,trace,false);c.strokeStyle='#c45d58';c.lineWidth=4;c.stroke();
  for(const [x,y,label] of [[485,575,'VALLEY'],[650,552,'RIDGE']]){
    circle(c,x,y,10);fillStroke(c,PV.red,3);
    type(c,label,x+18,y-12,22,{font:'Mono'});
  }
}
function dispatch(c,x,y,s,angle=0) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  panel(c,-221,-151,442,307,'#171b20','#0f1115',11);
  panel(c,-205,-140,410,280,'#e8e5db','#15181d',3);
  type(c,'RESCUE DISPATCH',-176,-91,24,{font:'Mono',color:'#454750'});
  line(c,-176,-65,176,-65,2,'#777D87');
  type(c,'2 DISTRESS CALLS',-176,-19,37,{color:'#101114'});
  type(c,'RIDGE   /   VALLEY',-176,30,26,{font:'Mono',color:'#613935'});
  panel(c,-176,70,352,44,'#323742');
  type(c,'1 RELAY AVAILABLE',0,92,24,{font:'Mono',align:'center'});
  c.restore();
}
function sceneCaption(c,shot,t) {
  const cue=shot.caption;
  if(!cue?.text||t<cue.start||t>=cue.end)return;
  c.save();c.font='700 36px Inter, sans-serif';
  let row='';
  const rows=[];
  for(const word of cue.text.split(/\s+/)){
    const candidate=row?row+' '+word:word;
    if(row&&c.measureText(candidate).width>795){rows.push(row);row=word;}
    else row=candidate;
  }
  if(row)rows.push(row);c.restore();
  const first=Math.max(1120,1458-43*rows.length);
  panel(c,112,first-22,856,rows.length*43+23,'rgba(16,17,20,.90)','#4b4d55',7);
  c.fillStyle=PV.red;c.fillRect(112,first-22,6,rows.length*43+23);
  rows.forEach((text,i)=>type(c,text,142,first+i*43,36,{outline:4}));
}
function pairScene(c,plan,shot,t) {
  const end=shot.end-shot.start;
  const camera=shot.camera, preset=camera.preset;
  const isDecision=preset==='decision';
  relayRoom(c,shot.environment==='relay_room');
  const actors=shot.actors?.length ? shot.actors : [
    {id:plan.characters[0]?.id,role:'officer',x:337,y:1259,s:709,flip:1,action:'look'},
    {id:plan.characters[1]?.id,role:'technician',x:737,y:1243,s:675,flip:-1,
     action:preset==='establish'?'walk':preset==='interaction'?'point':'hold',from:821,target:[541,849]}
  ];
  const actorAt=(spec,t)=>{
    const human=plan.characters.find(c=>c.id===spec.id);
    const hand=spec.hand??'R', flip=spec.flip??1;
    const move=['walk','run'].includes(spec.action)?motion.locomotion(t,{from:spec.from??spec.x+100,to:spec.x,y:spec.y,
      s:spec.s,start:0,end:Math.min(end,1.8),mode:spec.action,flip}):{};
    const ready=spec.ready??[spec.x+.20*spec.s*flip,spec.y-.32*spec.s];
    const target=spec.target??[spec.x+.22*spec.s*flip,spec.y-.44*spec.s];
    const targets=['reach','grab','hold','release','point','press','push','pull'].includes(spec.action)?
      {[hand]:spec.action==='hold'?target:motion.action(t,{kind:spec.action,start:spec.start??0,end:spec.end??end,ready,target,hand,root:{x:spec.x,y:spec.y,s:spec.s,flip,lean:0}})}:{};
    const turn=spec.action==='turn'?motion.turning(t,{start:0,end,from:flip}):{};
    return [actorPV(human?.look??spec.role??'technician',spec.x,spec.y,spec.s,{flip,...move,...turn,targets,
      gaze:spec.gaze??target,emotion:spec.action==='react'?motion.ramp(t,0,.68):0,pointing:spec.action==='point'?hand:null,time:t}),spec];
  };
  const posed=actors.map(spec=>actorAt(spec,t));
  for(const [actor] of posed)paintActorPV(c,actor);
  c.save();c.translate(0,-62);desk(c);c.restore();
  if(shot.assets?.some(a=>a.id==='dispatch')) {
    const asset=shot.assets.find(a=>a.id==='dispatch');
    const contacts=asset.contacts??(asset.attach?[{at:0,offset:[-82,85],...asset.attach}]:[]);
    const attached=motion.attachment(t,asset.position??[552,1130],contacts,(id,hand,time)=>{
      const spec=actors.find(a=>a.id===id);
      if(!spec)throw new Error(`Missing attachment character ${id}`);
      return actorAt(spec,time)[0].solved.hands[hand];
    });
    dispatch(c,...attached.position,asset.scale??.55,asset.angle??-.12);
    if(attached.contact) {
      const holder=posed.find(([,spec])=>spec.id===attached.contact.actor)[0];
      paintGripPV(c,holder,attached.contact.hand);
    }
  }
  foreground(c);
  if(isDecision)return;
  if(shot.lighting?.hazard)light(c,505,340,750,'255,59,48',shot.lighting.hazard);
}
function sceneShots(plan) {
  return plan.shots.map(shot=>({start:shot.start,end:shot.end,tr:shot.transition==='fade'?'cut':shot.transition,draw(c,t,absolute){
    const preset=shot.camera.preset;
    if(preset==='evidence') {
      relayRoom(c,shot.environment==='relay_room');
      facet(c,[[-180,552],[877,490],[1180,1470],[0,1610]],'#46484c');
      const asset=shot.assets?.find(a=>a.id==='dispatch');
      if(asset) dispatch(c,...(asset.position??[540,973]),asset.scale??1.8,asset.angle??-.11);
      light(c,782,534,880,'255,59,48',shot.lighting?.hazard??.18);
    } else {
      const cam=shot.camera, defaultZoom=preset==='interaction'?1.15:1;
      c.save();c.translate(cam.x??(defaultZoom===1?0:-65),cam.y??(defaultZoom===1?0:-115));
      c.scale(cam.zoom??defaultZoom,cam.zoom??defaultZoom);
      pairScene(c,plan,shot,t);
      c.restore();
    }
    if(preset==='decision') vote(c,{
      context:plan.title.toUpperCase(),question:plan.decision.question,choices:plan.decision.choices,
    });
    else sceneCaption(c,shot,absolute);
    for(const effect of shot.effects??[]) {
      if(effect.id==='hazard_pulse')light(c,540,350,480,'255,59,48',.13*(.5+.5*Math.sin(t*5)));
    }
    if(shot.transition==='fade'&&preset!=='decision'){
      const alpha=1-motion.ramp(t,0,.15);
      c.fillStyle=`rgba(16,17,20,${alpha})`;c.fillRect(0,0,W,H);
    }
  }}));
}
