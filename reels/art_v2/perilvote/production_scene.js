const SHOTS=window.REELS_PLAN.shots.map(shot=>({
  start:shot.start,end:shot.end,tr:shot.transition,draw(c,t){productionShot(c,window.REELS_PLAN,shot,t);}
}));

function castStyle(person){
  const text=person.description.toLowerCase();
  const child=/child|newborn/.test(text)&&!/nonhuman/.test(text);
  return {
    child, nonhuman:/dragon|nonhuman|organism/.test(text),
    role:/doctor|research|engineer|officer|commander|fighter|captain|monarch|examiner/.test(text)?'officer':'crew',
    colors:/pale|doctor|laboratory|hospital/.test(text)?['#b4b1b8','#b4b1b8']:
      /work jacket|examiner/.test(text)?['#788490','#788490']:
      /monarch|mother|civilian|daughter/.test(text)?['#6d5665','#6d5665']:['#575e6f','#575e6f'],
    accent:/armor|spacesuit|uniform/.test(text)?'badge':/hoodie|child/.test(text)?'hood':'collar',
  };
}
function productionHuman(c,actor,style) {
  const {root,solved,option}=actor;
  const [a,b]=Object.values(solved.ankles);
  ellipse(c,(a[0]+b[0])/2,Math.max(a[1],b[1])+6,root.s*.18,root.s*.027,0);
  c.fillStyle='rgba(0,0,0,.47)';c.fill();
  drawStick(c,{...root,shadow:false,hat:'none',belt:false,kit:actor.role,solved,
    wardrobeAccent:style.accent,cols:style.colors,pointingArm:option.pointing,
    headTilt:solved.headTilt,face:{...solved.face,blink:Math.max(0,1-Math.abs((option.time??2)-.76)/.095)}});
}
function bodyAction(t,duration,kind,x,floor,s,flip,target) {
  const ease=(a,b)=>motion.ramp(t,a*duration,b*duration);
  if(kind==='walk'||kind==='run')return motion.locomotion(t,{
    from:x-107*flip,to:x,y:floor,s,start:0,end:duration*.72,flip,mode:kind});
  if(kind==='sit'||kind==='kneel'){
    const lowering=ease(0,.66),y=floor+s*(kind==='sit'?.13:.105)*lowering;
    return {y,lean:.12*lowering,
      feet:{L:[x-flip*.082*s,floor],R:[x+flip*.125*s,floor]},
      targets:{R:target}};
  }
  const ready=[x+flip*.165*s,floor-.31*s];
  const root={x,y:floor,s,flip,lean:.03};
  if(kind==='look'||kind==='react')return {lean:.03};
  if(kind==='hold')return {lean:.03,targets:{R:target}};
  return {lean:.03,targets:{R:motion.action(t,{kind,start:0,end:duration,ready,target,root,hand:'R'})}};
}
function insertArm(c,role,arm) {
  c.save();
  c.scale(W,W);
  sleeve(c,role,arm.slice(0,3).map(p=>p.map(value=>value/W)));
  c.restore();
}
function standingSet(c,y,macro) {
  const left=macro?-75:125,right=macro?1100:924;
  facet(c,[[left+57,y],[right-86,y-44],[right,y+29],[left,y+126]],'#5a5965');
  facet(c,[[left,y+126],[right,y+29],[right-7,y+96],[left+5,y+198]],'#252935');
  line(c,left+4,y+130,right-5,y+36,5,'#93868e');
  for(const [x,top] of [[left+87,y+186],[right-109,y+103]]){
    box(c,x,top,29,181,'#454857','#262a37','#171a24',12);
  }
  ellipse(c,527,y+269,443,46,-.08);fillStroke(c,'rgba(8,10,14,.2)',0);
}
function contactOffset(asset,t,scale,flip) {
  const values={coin:[89*(.38+.62*Math.abs(Math.cos(t*.9))),40],key:[123,12],seed:[45,66],fruit:[109,62],
    phone:[115,74],belt:[179,47],sample:[98,45],photo:[173,77],paper:[170,79],letter:[168,76],
    bag:[122,50],glove:[102,45]};
  const [x,y]=values[asset]??[130,50];
  return [-flip*x*scale,y*scale];
}
// Patient-specific composition: one child in bed, no duplicate standing actor.
function restingChildPV(c,x,y,s,t,{injured=false,asleep=true}={}){
  c.save();c.translate(x,y);c.scale(s,s);
  circle(c,-112,-56,32);fillStroke(c,'#f5f5ef',5,'#101114');
  if(asleep){
    line(c,-126,-58,-115,-56,2,'#101114');line(c,-108,-56,-97,-58,2,'#101114');
  }else{
    circle(c,-121,-56,2.7);fillStroke(c,'#101114',0);
    circle(c,-102,-56,2.7);fillStroke(c,'#101114',0);
  }
  if(injured){panel(c,-138,-82,52,15,'#bfc2c6','#777d87',4);}
  line(c,-118,-40,-106,-40,2,'#777d87');
  panel(c,-78,-79+1.5*Math.sin(t*1.6),225,96,'#777d87','#101114',23);
  line(c,-51,-61,116,-61,3,'#a4a8ae');c.restore();
}
function productionShot(c,plan,shot,t){
  const world=plan.registry.worlds[shot.environment],visual=shot.visual;
  const {layout,asset,label}=visual, isVote=shot.camera.preset==='decision';
  const d=shot.end-shot.start;
  const wide=layout==='wide'||layout==='tracking';
  const macro=!isVote&&(layout==='macro'||layout==='evidence'&&!['bed','dragon','train','bus'].includes(asset));
  const cast=shot.actors.map(x=>plan.characters.find(person=>person.id===x.id)).filter(Boolean);
  const repairedPatient=['PV_61_','PV_62_','PV_69_'].some(p=>plan.episode_id.startsWith(p));
  const childPatient=repairedPatient&&cast.some(p=>castStyle(p).child)&&
    (asset==='sleeping_child'||(asset==='bed'&&['healer_room','hospital_room'].includes(shot.environment)));
  const patientInBed=childPatient&&asset!=='sleeping_child';
  c.save();
  if(layout==='tracking')c.translate(13*(motion.ramp(t,0,d)-.5),0);
  if(macro){c.translate(-22,-47);c.scale(1.05,1.05);}
  productionSet(c,t,{...world,sceneAsset:asset});
  c.restore();

  const batchWorld=["suburb","sleeping_child","ward_gate","beast_pack","tunnel_beast","wedding_arch","festival_crowd","sim_chair","cell_calendar","door_leaf","family_group","crowded_cells","animal_herd","wildfire","herd_fence","crop_rows","harvester","ad_board","lighthouse","reef_ship","sea_creatures","claw_door","benefits_board","easel","pain_transfer","house_robot","modular_houses"].includes(asset);
  const newWorld91=["spirit_bridge_model","grandfather_spirit","bound_spirits","winter_convoy","bridge_scaffold","silent_city","vibration_beast","parked_car","rescue_fleet","factory_motor","quiet_group","debt_machine","factory_employment","passenger_seat","mimic_form","refugee_form","passenger_group","dream_screen","dream_recorder","nightmare_frame","empty_sack","grain_sacks","burned_crops","grain_cart","clock_network","exposed_graves","forgotten_spirits","old_ruins","moon_colony","colony_life","colony_infrastructure","ballot_box","ruined_village","giant_builder","giant_walking","six_markers","giant_prison","sealed_chest","moving_river","border_villages","moving_gold","gold_vault","mine_cart","mine_gate","rescue_boat","wrecked_boat","stranded_passengers","opening_locks","vault_door","sacred_flame","trial_dais","soldier_flame","defense_scene","reconstructor","rebuild_satellite","worker_spirits","radio_tower","fading_spirit"].includes(asset)&&/^PV_(9[1-9]|10[0-9]|110)_/.test(plan.episode_id);
  const worldProp=newWorld91||batchWorld||['train','bus','bed','bars','flag','thread'].includes(asset);
  if(newWorld91){
    if(plan.episode_id.startsWith('PV_91_')&&asset==='winter_convoy'){
      productionProp(c,asset,540,681,.63,t,label,visual.intensity);
    }else if(plan.episode_id.startsWith('PV_95_')&&['dream_screen','nightmare_frame'].includes(asset)){
      productionProp(c,asset,540,650,1.50,t,label,visual.intensity);
    }else if(plan.episode_id.startsWith('PV_98_')&&asset==='grandfather_spirit'){
      pv91Ghost(c,540,970,2.4,t,.85,false);
    }else{
      productionProp(c,asset,540,layout==='macro'?875:970,layout==='macro'?1.67:1.55,t,label,visual.intensity);
    }
  }
  if(batchWorld&&asset!=='sleeping_child')productionProp(c,asset,540,970,1.42,t,label,visual.intensity);
  if(asset==='sleeping_child'){
    // Existing room has a bed; use the actual bed anchor, not a second bed.
    restingChildPV(c,630,961,1.58,t,{asleep:true});
    if(shot.environment==='child_bedroom'){
      c.save();c.translate(835,440);c.scale(.48,.48);
      pvNewProp(c,'spy_camera',t,'');c.restore();
      line(c,835,392,835,340,9,'#777d87');
    }
  }else if(patientInBed){
    restingChildPV(c,630,961,1.58,t,{injured:plan.episode_id.startsWith('PV_62_'),asleep:false});
  }
  const targetX=visual.side===-1?436:650;
  const assetX=macro||wide?540:targetX;
  const assetY=macro?889:asset==='dragon'||asset==='alien'?922:1125;
  const human=[];
  cast.forEach((person,i)=>{
    const style=castStyle(person);
    if(style.nonhuman||(childPatient&&style.child)||(plan.episode_id.startsWith('PV_95_')&&asset==='dream_recorder'))return;
    const bedroom=['bedside','recovery','hotel_bed'].includes(world.feature);
    const childBed=bedroom&&style.child&&asset==='bed';
    const floor=newWorld91?1375:childPatient?(isVote?1050:1240):childBed?963:asset==='blanket'?1207:macro?1500:isVote?1040:worldProp?1229:wide?1385:1424;
    const scale=(newWorld91?480:childPatient?535:cast.length>2?520:macro?1050:isVote?648:wide?556:738)*(style.child?.63:1);
    const x=newWorld91?(i===0?215:i===1?870:540):childPatient?(i===0||!human.length?235:955):cast.length>2?[230,540,850][i]:childBed?663:bedroom&&asset==='bed'?325:macro?(i===0?853:213):cast.length>1?(i===0?323:769):assetX>540?383:731;
    const flip=x<assetX?1:-1;
    const socket=[x+flip*.246*scale,floor-(asset==='key'?.325:.484)*scale];
    const action=isVote?'look':asset==='bed'&&!childBed?'reach':asset==='blanket'?'hold':shot.actors[i]?.action??'look';
    const move=bodyAction(t,d,action,x,floor,scale,flip,socket);
    const actor=actorPV(style.role,move.x??x,move.y??floor,scale,{
      ...move,flip,armBends:move.targets?.R?{R:-1}:undefined,emotion:visual.intensity*motion.ramp(t,.1,.79),
      gaze:[macro?assetX:targetX,assetY-(asset==='alien'?250:52)],
      pointing:action==='point'?'R':null,time:t
    });
    human.push({actor,style,action});
  });

  if(shot.environment==='dragon_vault'&&asset!=='dragon_eye')
    reptile(c,591,855,1.23,t);
  if(!macro||['bed','bars','thread'].includes(asset)){
    for(const h of human)productionHuman(c,h.actor,h.style);
  }
  const h=human[0];
  const held=h&&['hold','grab','pull','push'].includes(h.action)&&
    ['photo','phone','letter','coin','key','paper','seed','fruit','belt','sample','glove','bag'].includes(asset);
  const insert=!caseFeature(shot.environment,asset)&&!worldProp&&asset!=='dragon'&&asset!=='hands';
  if(insert){
    if(!['alien','dragon_eye','pipe','blanket'].includes(asset)&&!held)standingSet(c,macro?1013:1169,macro);
    let x=assetX,y=assetY;
    const propScale=macro?1.55:wide?.79:.86;
    const scale=asset==='alien'?(macro?2.45:wide?1.31:1.55):asset==='dragon_eye'?1.82:propScale;
    const offset=held?contactOffset(asset,t,scale,h.actor.root.flip):[0,0];
    if(held&&!macro)[x,y]=motion.grip([h.actor.solved.hands.R],[-offset[0],-offset[1]]);
    let arm;
    if(held&&macro){
      const neutralOffset=contactOffset(asset,0,scale,h.actor.root.flip);
      arm=motion.closeupArm([x+offset[0],y+offset[1]],{
        width:W,entry:-h.actor.root.flip,neutralGrip:[x+neutralOffset[0],y+neutralOffset[1]]
      });
      [x,y]=motion.grip([arm[2]],[-offset[0],-offset[1]]);
    }
    const offsetX=layout==='tracking'&&!held?23*Math.sin(Math.PI*t/d):0;
    productionProp(c,asset,x+offsetX,y,scale,t,label,visual.intensity);
    if(held&&!macro)paintGripPV(c,h.actor,'R');
    if(arm)insertArm(c,h.actor.role,arm);
  }
  else if(asset==='hands'&&human[0]&&human[1]){
    const meeting=[545,1032];
    const contact=motion.ramp(t,.12,d*.62);
    for(let i=0;i<2;i++){
      const flip=i===0?1:-1;
      const wrist=[meeting[0]-flip*(76*(1-contact)+11),meeting[1]+15*(1-contact)];
      const arm=motion.closeupArm(wrist,{width:W,entry:-flip,neutralGrip:[meeting[0]-flip*11,meeting[1]]});
      insertArm(c,human[i].actor.role,arm);
    }
    if(contact>.9){ellipse(c,...meeting,24,17,-.16);fillStroke(c,'#d1cfca',5,'#141721');}
  }
  else if(['flag','thread'].includes(asset))productionProp(c,asset,526,851,.82,t,label);
  if(isVote){
    vote(c,{context:plan.title.toUpperCase(),question:plan.decision.question,choices:plan.decision.choices});
  } else if(shot.effects.some(x=>x.id==='hazard_pulse')){
    light(c,549,605,571,'255,59,48',.12*(.5+.5*Math.sin(t*5)));
  }
}
function caseFeature(environment,asset){
  return (environment==='dragon_vault'&&asset==='pipe')||
    (environment==='rail_disaster'&&asset==='train')||
    (environment==='evacuation_staging'&&asset==='bus');
}
