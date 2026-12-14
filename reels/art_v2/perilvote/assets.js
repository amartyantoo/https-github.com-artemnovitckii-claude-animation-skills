const PV={ink:'#101114',paper:'#F5F5EF',red:'#FF3B30',steel:'#777D87'};
function facet(c,points,color) {path(c,points);fillStroke(c,color,0);}
function panel(c,x,y,w,h,body,edge='#08090b',r=6) {rrect(c,x,y,w,h,r);fillStroke(c,body,3,edge);}
function type(c,s,x,y,px,opts={}) {
  const {color=PV.paper,align='left',font='Inter',weight=700,outline=0}=opts;
  c.save();
  c.font=`${weight} ${px}px ${font}, sans-serif`;
  c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
  if(outline){c.strokeStyle=PV.ink;c.lineWidth=outline;c.strokeText(s,x,y);}
  c.fillStyle=color;c.fillText(s,x,y);c.restore();
}
function light(c,x,y,w,rgb,alpha) {
  const g=c.createRadialGradient(x,y,0,x,y,w);
  g.addColorStop(0,`rgba(${rgb},${alpha})`);g.addColorStop(1,`rgba(${rgb},0)`);
  c.fillStyle=g;c.fillRect(x-w,y-w,w*2,w*2);
}
function wallConsole(c,x,y,s) {
  c.save();c.translate(x,y);c.scale(s,s);
  panel(c,0,0,330,229,'#30353d','#121419',11);
  panel(c,15,16,300,163,'#161c23','#0b0d10',5);
  for(let i=0;i<5;i++) line(c,31,43+i*27,297,43+i*27,1,'#343c46');
  for(let i=0;i<9;i++) line(c,34+i*32,32,34+i*32,161,1,'#343c46');
  path(c,[[31,135],[71,135],[83,101],[94,135],[138,135],[149,78],[170,78],[182,132],[233,132],[245,64],[284,64],[298,51]],false);
  c.strokeStyle='#bc6862';c.lineWidth=3;c.stroke();
  for(let i=0;i<7;i++) panel(c,21+i*30,194,17,10,i===2?'#b74a43':'#514c4c');
  for(let i=0;i<4;i++) line(c,265,190+i*6,304,190+i*6,2,'#0e1114');
  c.restore();
}
function controlRoom(c) {
  c.fillStyle='#202329';c.fillRect(0,0,W,H);
  facet(c,[[0,0],[1080,0],[924,372],[238,372],[0,570]],'#111317');
  facet(c,[[0,570],[238,372],[238,1120],[0,1440]],'#2a2d34');
  facet(c,[[924,372],[1080,157],[1080,1280],[924,1118]],'#181a20');
  facet(c,[[0,1440],[238,1120],[924,1118],[1080,1280],[1080,1920],[0,1920]],'#2c3037');
  for(const x of [-500,-110,300,670,1040,1400]) line(c,540+(x-540)*.23,1119,x,1920,3,'#454850');
  for(const y of [1220,1360,1570,1840]) line(c,0,y,1080,y,4,'#1c1e23');
  for(const x of [241,461,688,921]) {
    line(c,x,375,x,1120,8,'#15171a');
    line(c,x+6,375,x+6,1110,2,'#555760');
  }
  for(const y of [379,800,1090]) line(c,241,y,921,y,5,'#4e4e53');
  facet(c,[[245,385],[921,382],[913,772],[249,782]],'#171b23');
  for(const x of [252,460,668,875]) {
    facet(c,[[x,389],[x+38,389],[x+14,764],[x-24,775]],'#2b3038');
  }
  panel(c,267,427,618,302,'#373b42','#090b0d',5);
  panel(c,281,443,590,272,'#11161e','#0b0d10');
  for(let i=0;i<7;i++) line(c,301,473+i*37,850,473+i*37,2,'#2c343f');
  for(let i=0;i<13;i++) line(c,310+i*44,456,310+i*44,697,2,'#272e37');
  type(c,'FLOOD CONTROL',318,493,29,{color:'#9aa3ae',font:'Mono'});
  facet(c,[[339,608],[381,608],[381,567],[547,567],[547,621],[648,621],[648,567],[784,567],[784,665],[339,665]],'#343c46');
  panel(c,686,581,62,47,'#be3d35');
  type(c,'04',716,605,27,{align:'center',font:'Mono'});
  facet(c,[[0,724],[190,598],[190,1020],[0,1221]],'#171b22');
  wallConsole(c,-25,740,.54);
  wallConsole(c,809,866,.64);
  for(let i=0;i<6;i++) line(c,65,344-i*21,612,290-i*21,4,'#33363d');
  facet(c,[[190,319],[788,255],[916,278],[331,350]],'#454148');
  facet(c,[[229,321],[790,264],[850,277],[313,335]],'#fe6a60');
  facet(c,[[220,327],[810,271],[936,1136],[47,1288]],'rgba(255,59,48,.048)');
  light(c,504,350,565,'255,59,48',.25);
  light(c,400,1170,520,'164,181,203',.15);
  for(let i=0;i<7;i++) {
    panel(c,53,1280+i*51,149,32,'#1b1e24','#12151a');
    line(c,76,1296+i*51,172,1296+i*51,3,'#464d56');
  }
}
function desk(c) {
  facet(c,[[182,1164],[786,1131],[1020,1329],[59,1421]],'#6b686a');
  facet(c,[[202,1183],[774,1152],[950,1307],[107,1380]],'#373a40');
  facet(c,[[59,1421],[1020,1329],[1013,1424],[61,1522]],'#202228');
  line(c,65,1425,1014,1332,5,'#90929a');
  facet(c,[[92,1518],[148,1514],[149,1760],[91,1790]],'#15171b');
  facet(c,[[906,1440],[960,1432],[959,1686],[906,1708]],'#17191e');
}
function foreground(c) {
  facet(c,[[0,1580],[186,1514],[232,1597],[172,1920],[0,1920]],'#111318');
  line(c,0,1579,185,1515,6,'#56575e');
  facet(c,[[1080,1443],[963,1510],[925,1920],[1080,1920]],'#14161a');
  line(c,1080,1444,963,1510,7,'#5b3739');
}
function order(c,x,y,s,angle=0) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  panel(c,-221,-151,442,307,'#171b20','#0f1115',11);
  panel(c,-205,-145,410,282,'#cfd0c8','#15181d',3);
  c.fillStyle='#eeeae0';c.fillRect(-193,-132,384,252);
  panel(c,-43,-157,86,24,'#777D87');
  type(c,'FLOOD AUTHORITY',-162,-95,20,{color:'#40444c',font:'Mono'});
  line(c,-162,-73,162,-73,2,'#8e9296');
  type(c,'SEAL BAY 04',-162,-35,39,{color:'#11161d'});
  type(c,'CREW STILL INSIDE',-161,7,23,{color:'#7a2925',font:'Mono'});
  type(c,'AUTHORIZED BY',-162,53,15,{color:'#484d55',font:'Mono'});
  type(c,'M. VALE',-162,83,27,{color:'#161b22',font:'Mono'});
  for(let i=0;i<25;i++) c.fillRect(81+i*3.1,70,1.1+(i%3)*.35,22);
  c.restore();
}
function operator(c,role,x,y,s,target,t) {
  const officer=role==='officer', facing=officer?1:-1;
  drawStick(c,{
    x,y,s,hat:'none',belt:false,cols:officer?['#6d7482','#6d7482']:['#44353b','#44353b'],
    kit:officer?'officer':'technician',
    legs:{L:[.33,-.27],R:[.20,-.26]},
    arms:officer?{L:[.37,-.46],R:{ik:target,bend:-1}}:{L:{ik:target,bend:1},R:[.38,-.6]},
    face:{mouth:'flat',eyeR:.030,browAng:officer?.25:.14,look:[facing,t],turn:facing*.35,blink:Math.max(0,1-Math.abs(t-.76)*9)},
    headTilt:facing*(.045+t*.04)
  });
}
function captionPV(c,a,b) {
  panel(c,114,1353,852,116,'rgba(16,17,20,.89)','#4b4d55',7);
  c.fillStyle=PV.red;c.fillRect(114,1353,6,116);
  type(c,a,145,1383,25,{color:'#FF8178',font:'Mono',outline:3});
  type(c,b,145,1431,38,{outline:4});
}
function vote(c,{context,question,choices}) {
  if(typeof question==='string') question=voteLines(c,question);
  const fade=c.createLinearGradient(0,620,0,1500);
  fade.addColorStop(0,'rgba(12,13,16,0)');fade.addColorStop(.24,'rgba(12,13,16,.91)');fade.addColorStop(1,'#101114');
  c.fillStyle=fade;c.fillRect(0,620,W,1300);
  type(c,context,112,821,26,{font:'Mono',color:'#FF8178',outline:4});
  const size=question.length>2?42:53;
  question.forEach((s,i)=>type(c,s,112,(question.length>2?852:882)+i*(size+6),size,{font:'Inter Tight',outline:6}));
  line(c,112,978,968,978,2,'#5f626b');
  const layout=choiceCards(c,choices,706);
  const height=Math.max(78,Math.ceil(layout.rows*layout.leading+20));
  choices.forEach((s,i)=>{
    const top=992+i*(height+10);
    panel(c,112,top,856,height,'#1e2026','#555761',4);
    type(c,'ABC'[i],154,top+height/2,34,{font:'Mono',color:'#FF8178'});
    layout.lines[i].forEach((row,j)=>{
      const y=top+height/2+(j-(layout.lines[i].length-1)/2)*layout.leading;
      type(c,row,224,y,layout.px);
    });
  });
  type(c,'Vote A, B or C and explain why.',112,Math.max(1394,992+3*(height+10)+23),32,{color:'#d8d8d4',outline:3});
}

function voteLines(c,question) {
  c.save();c.font='700 53px "Inter Tight", sans-serif';
  const lines=[''];
  for(const word of question.trim().split(/\s+/)) {
    const last=lines.at(-1), candidate=last?last+' '+word:word;
    if(last && c.measureText(candidate).width>850) lines.push(word);
    else lines[lines.length-1]=candidate;
  }
  c.restore();return lines;
}

function choiceCards(c,choices,width) {
  function wrap(text) {
    // Keep every non-breaking grapheme, even in a single long token.
    const graphemes=new Intl.Segmenter(undefined,{granularity:'grapheme'});
    const rows=[];
    for(const paragraph of text.split(/\r?\n/)){
      let line='';
      for(const token of paragraph.match(/\S+|[^\S\n]+/g)??[]){
        if(line.trim()&&c.measureText(line+token).width>width){
          rows.push(line.trimEnd());line='';
        }
        if(c.measureText(token).width>width){
          for(const {segment} of graphemes.segment(token)){
            if(line&&c.measureText(line+segment).width>width){rows.push(line);line='';}
            line+=segment;
          }
        } else if(line||token.trim())line+=token;
      }
      rows.push(line.trimEnd());
    }
    return rows;
  }
  c.save();
  for(let px=37;px>=25;px--){
    const leading=Math.ceil(px*1.16);
    c.font=`700 ${px}px Inter, sans-serif`;
    const lines=choices.map(wrap);
    const rows=Math.max(...lines.map(x=>x.length));
    if((rows*leading+30)*3<=440){c.restore();return {lines,rows,px,leading};}
  }
  c.restore();
  throw new Error('Voting text exceeds the readable area even with multiline wrapping. Preserve the original choices and review the composition.');
}
