// Dynamic Perilvote motion study: all poses and props are deterministic on seek.
const SHOTS=[];
const mixPV=(a,b,u)=>a+(b-a)*u;
const rampPV=(t,a,b)=>ease(clamp((t-a)/(b-a),0,1));
const pulsePV=(t,at,width)=>Math.max(0,1-Math.abs(t-at)/width);
function liveRoom(c,t){
  controlRoom(c);
  const flash=.5+.5*Math.sin(t*5.5);
  light(c,504,350,565,'255,59,48',.08+.12*flash);
  panel(c,686,581,62,47,flash>.5?PV.red:'#963b37');
  type(c,'04',716,605,27,{align:'center',font:'Mono'});
  panel(c,316,667,520,30,'#171b21');
  c.fillStyle='#ff746d';c.fillRect(322,674,Math.min(500,120+t*34),15);
  type(c,'BAY 04 / SEAL ARMED',580,646,23,{align:'center',font:'Mono',color:PV.paper});
}
function pairPV(c,t,{run=0,point=0,deliver=0,shock=0,scale=1,tx=0,ty=0}={}){
  c.save();c.translate(tx,ty);c.scale(scale,scale);
  liveRoom(c,t);
  const move=motion.locomotion(t,{from:1125,to:739,y:1243,s:675,start:0,end:1.15,mode:'run',flip:-1});
  const officer=actorPV('officer',337,1259,709,{time:t,gaze:[695,shock?1130:750],emotion:shock*.72,
    targets:{R:[462,1059-shock*105]}});
  const pointTarget=motion.blend([593,1051],[536,804],point);
  const target=deliver?[610,1051]:point?pointTarget:undefined;
  const technician=actorPV('technician',move.x,move.y,move.s,{...move,time:t+.4,
    gaze:[point?387:520,point?780:960],targets:target?{R:target}:{},pointing:point>.65?'R':null});
  paintActorPV(c,officer);
  paintActorPV(c,technician);
  c.save();c.translate(0,-62);desk(c);c.restore();
  if(deliver>0) {
    const [x,y]=motion.grip([technician.solved.hands.R],[-82,87]);
    order(c,x,y,.55,-.15);
    paintGripPV(c,technician,'R');
  }
  foreground(c);c.restore();
}
function gatePV(c,t){
  // Cutaway through the bay wall; gate is armed, not irreversibly sealed.
  c.fillStyle='#202329';c.fillRect(0,0,W,H);
  facet(c,[[0,280],[1080,280],[940,550],[140,550]],'#3c414a');
  facet(c,[[0,280],[140,550],[140,1450],[0,1710]],'#292d35');
  facet(c,[[1080,280],[940,550],[940,1450],[1080,1710]],'#15171b');
  panel(c,175,510,730,860,'#111419','#626773',14);
  c.save();c.beginPath();c.rect(195,530,690,820);c.clip();
  const water=1210-75*rampPV(t,0,1.5);
  c.fillStyle='#4b535f';c.fillRect(195,water,690,600);
  for(let i=0;i<5;i++){const y=water+20+i*32;line(c,200,y,880,y+7*Math.sin(t*5+i),4,'#9299a3');}
  paintActorPV(c,actorPV('crew',415,1260,410,{gaze:[415,680],targets:{L:[316,1045]},emotion:.5,time:t}));
  paintActorPV(c,actorPV('crew',655,1260,390,{gaze:[655,680],flip:-1,targets:{L:[753,1045]},emotion:.7,time:t+.3}));
  const gateY=410+185*rampPV(t,0,1.35);
  panel(c,195,gateY-440,690,440,'#535965','#111318',2);
  for(let i=0;i<8;i++){line(c,205,gateY-i*55,875,gateY-i*55,8,'#292d34');}
  c.fillStyle=PV.red;c.fillRect(195,gateY-18,690,12);
  c.restore();
  light(c,535,470,510,'255,59,48',.21);
  type(c,'BAY 04',540,420,48,{align:'center',font:'Mono'});
  type(c,'SEAL SEQUENCE ACTIVE',540,1490,30,{align:'center',font:'Mono',color:'#ff8178'});
}
function closeOrderPV(c,t){
  liveRoom(c,t+5);
  facet(c,[[-180,552],[877,490],[1180,1470],[0,1610]],'#4b4a4b');
  for(let i=0;i<7;i++)line(c,-50,662+i*126,1140,591+i*126,5,'#646467');
  const slide=1-rampPV(t,0,.5);
  const x=541+slide*175,y=1008-slide*110;
  order(c,x,y,1.66,-.11+slide*.11);
  // sleeve and hand follow the clipboard until contact, then withdraw.
  const retract=rampPV(t,.51,.95), hx=x+238+retract*240,hy=y-88-retract*120;
  line(c,1080,hy-118,hx,hy,86,PV.ink);line(c,1080,hy-118,hx,hy,62,'#44353b');
  circle(c,hx,hy,35);fillStroke(c,'#d1cfca',8,PV.ink);
}
function hesitationPV(c,t){
  liveRoom(c,t+8);
  facet(c,[[0,700],[1080,615],[1080,1500],[0,1650]],'#444850');
  panel(c,207,800,666,500,'#272b31','#15171b',22);
  type(c,'SEAL COMMAND',540,877,44,{align:'center',font:'Mono'});
  panel(c,360,956,360,180,'#171a20','#777D87',20);
  circle(c,540,1045,72);fillStroke(c,'#bd3c35',9,PV.ink);
  circle(c,540,1036,54);fillStroke(c,PV.red,5,PV.ink);
  const [x,y]=motion.action(t,{kind:'reach',start:0,end:2,ready:[880,1415],target:[665,1131],finish:[705,1171]});
  line(c,1080,1550,x,y,126,PV.ink);line(c,1080,1550,x,y,96,'#6d7482');
  circle(c,x,y,53);fillStroke(c,PV.paper,9,PV.ink);
  line(c,x-27,y-22,x-73,y-71,28,PV.ink);line(c,x-27,y-22,x-73,y-71,18,PV.paper);
  type(c,'AWAITING CONFIRMATION',540,1201,27,{align:'center',font:'Mono'});
}
SHOTS.push({start:0,end:1.5,tr:'cut',draw(c,t){pairPV(c,t,{run:rampPV(t,0,1.15)});captionPV(c,'SEAL ALERT','Your crew is trapped.');}});
SHOTS.push({start:1.5,end:3,tr:'cut',draw(c,t){pairPV(c,t+1.5,{run:1,point:rampPV(t,0,.45),scale:1.13,tx:-68,ty:-80});captionPV(c,'BAY 04','The gate is coming down.');}});
SHOTS.push({start:3,end:4.5,tr:'cut',draw(c,t){gatePV(c,t);captionPV(c,'CREW INSIDE','The seal is not final yet.');}});
SHOTS.push({start:4.5,end:6,tr:'cut',draw(c,t){closeOrderPV(c,t);captionPV(c,'THE ORDER','Someone authorized it.');}});
SHOTS.push({start:6,end:8,tr:'cut',draw(c,t){pairPV(c,t+6,{run:1,deliver:1,shock:rampPV(t,.12,.55),scale:1.30,tx:-91,ty:-93});captionPV(c,'SIGNED BY M. VALE','Your brother signed it.');}});
SHOTS.push({start:8,end:10,tr:'cut',draw(c,t){hesitationPV(c,t);captionPV(c,'YOU HAVE SECONDS','What will you do?');}});
SHOTS.push({start:10,end:17,tr:'cut',draw(c,t){pairPV(c,t+10,{run:1,deliver:1,shock:.4,scale:1.02,tx:-9,ty:-124});vote(c,{context:'BAY 04 / THE SEAL ORDER',question:['How do you handle','your brother’s order?'],choices:['Expose the order','Pause to verify it','Hand off the decision']});}});
