/* Native Canvas production sets. The ground, structure and prop anchors share
 * the portrait stage and are sampled from the same clock as the character rig. */
const PSET={ink:'#101114',white:'#f5f5ef',grey:'#777d87',red:'#ff3b30'};
function box(c,x,y,w,h,top,face,side,depth=30) {
  facet(c,[[x,y],[x+w,y],[x+w+depth,y-depth],[x+depth,y-depth]],top);
  facet(c,[[x+w,y],[x+w+depth,y-depth],[x+w+depth,y+h-depth],[x+w,y+h]],side);
  panel(c,x,y,w,h,face,'#17191d',2);
}
function arch(c,x,y,w,h,fill,stroke='#17181d',lineWidth=13) {
  c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+w/2);
  c.arc(x+w/2,y+w/2,w/2,Math.PI,0);c.lineTo(x+w,y+h);c.closePath();
  fillStroke(c,fill,lineWidth,stroke);
}
function pipes(c,t,x,y,n=3) {
  for(let i=0;i<n;i++){
    const a=y+i*48;
    path(c,[[x,a],[x+265,a],[x+312,a+49],[x+592,a+49]],false);
    c.lineJoin='round';c.lineWidth=28;c.strokeStyle='#15171e';c.stroke();
    c.lineWidth=17;c.strokeStyle='#68646c';c.stroke();
    line(c,x+20,a-4,x+245,a-4,2,'#a4a0a9');
    for(let k=0;k<4;k++){
      const q=(t*.19+k*.24+i*.1)%1;
      circle(c,x+q*241,a,3);fillStroke(c,'#f87b72',0);
    }
  }
}
function city(c,t,family) {
  for(let row=0;row<3;row++){
    for(let i=0;i<13;i++){
      const x=i*102-row*24,y=670+row*174-(70+(i*53+row*84)%234),w=74+(i*43)%37,h=1040-y;
      box(c,x,y,w,h,row===0?'#687181':'#5d5866',row===0?'#383d4b':row===1?'#292d38':'#20242c','#252433',13);
      for(let a=1;a<Math.floor(h/61);a++)for(let b=0;b<3;b++){
        if((a*3+b*5+i*2+row)%6!==0){
          c.fillStyle=(i===5&&b===1&&row>0)?'#a85a52':'#6d717b';c.fillRect(x+10+15*b,y+17+a*53,7,12);
        }
      }
    }
  }
  if(family==='arena_crowd'){
    for(let y=0;y<4;y++)for(let i=0;i<21;i++){
      const x=18+52*i,yy=940+y*68+12*Math.sin(i*4);
      circle(c,x,yy,12);fillStroke(c,y%2?'#2a2a33':'#77727a',2,'#191a1f');
      line(c,x,yy+12,x,yy+53,17,'#41424c');
    }
    for(let i=0;i<3;i++) flagSet(c,181+i*361,879-i*45,t+i);
  }
  else for(let i=0;i<6;i++)line(c,111+i*170,882,164+i*170,1057,2,'rgba(249,125,109,.45)');
}
function flagSet(c,x,y,t) {
  line(c,x,y-176,x,y+34,8,'#29262e');
  path(c,[[x,y-175],[x+107,y-162+8*Math.sin(t*2)],[x+93,y-85],[x,y-91]]);
  fillStroke(c,'#a64445',3,'#493031');
}
function landscape(c,t,feature) {
  const ice=feature==='glacier', dream=feature==='dream';
  const peaks=[[0,715],[170,388],[285,573],[427,299],[589,533],[717,357],[852,654],[995,388],[1080,655]];
  facet(c,[[0,982],...peaks,[1080,1051]],ice?'#8494a2':dream?'#666077':'#5f6675');
  for(let i=1;i<peaks.length-1;i+=2){
    const [x,y]=peaks[i];
    facet(c,[[x,y],[x-85,y+128],[x-19,y+105],[x+8,y+143],[x+60,y+160]],ice?'#c5ced5':'#818491');
  }
  facet(c,[[0,1068],[257,867],[670,890],[1080,823],[1080,1920],[0,1920]],ice?'#6c7f89':dream?'#34323f':'#4a4b54');
  for(let i=0;i<16;i++){
    const x=(i*163)%1080,y=940+(i*241)%790;
    facet(c,[[x,y],[x+53,y-22],[x+94,y+6],[x+17,y+15]],ice?'#aab5bf':'#565966');
  }
  if(feature==='derailment'){
    for(const offset of [-170,32])line(c,470+offset,897,870+offset,1696,13,'#23242b');
    for(let i=0;i<9;i++)line(c,282+i*46,1000+i*80,530+i*56,1050+i*80,13,'#5e5156');
    c.save();c.translate(545,877);c.rotate(-.16);
    box(c,-352,-148,643,198,'#6e6972','#414b58','#242938',45);
    for(let i=0;i<7;i++)panel(c,-323+i*81,-117,61,65,'#191f2a','#8e9298',5);
    line(c,-345,4,284,4,8,'#b95652');c.restore();
    for(let i=0;i<2;i++)light(c,833+i*70,1006-i*23,140,'255,59,48',.13+.16*(.5+.5*Math.sin(t*6+i)));
  }
  if(feature==='battlement'){
    box(c,-40,901,1120,340,'#78747d','#42414b','#252730',60);
    for(let i=0;i<14;i++)box(c,i*89-23,818,48,100,'#79737a','#4e4b54','#292a34',26);
    flagSet(c,213,864,t);flagSet(c,835,864,t+2);
  }
  if(feature==='evacuation'){
    for(let i=0;i<2;i++){
      const x=211+239*i,y=802+151*i;
      box(c,x,y,526,193,'#a6a4a1','#646973','#2f343d',31);
      for(let z=0;z<6;z++)panel(c,x+28+z*79,y+31,61,73,'#232d3a','#747e8b',5);
      for(const wx of [x+107,x+420]){circle(c,wx,y+176,35);fillStroke(c,'#191a21',4,'#565963');}
    }
  }
  if(dream){
    for(let i=0;i<6;i++){
      const x=133+i*145,y=880+37*Math.sin(i*2);
      light(c,x,y-124,168,'246,92,77',.12);
      arch(c,x,y,78,118,'#37323f','#222331',6);
      c.fillStyle='#41404c';c.fillRect(x-13,y+114,96,10);
    }
  }
}
function furnishings(c,t,family,feature,lit,dark) {
  if(family==='lab'){
    box(c,110,902,792,149,lit,'#30343e','#191f2c',38);
    if(feature==='chronometer'){
      for(const [r,color] of [[262,'#4e5565'],[231,'#171f2a'],[208,'#767d87'],[178,'#212937']]){
        circle(c,544,674,r);fillStroke(c,color,8,'#111923');
      }
      for(let i=0;i<30;i++){
        const a=i/30*Math.PI*2;
        line(c,544+193*Math.cos(a),674+193*Math.sin(a),544+226*Math.cos(a),674+226*Math.sin(a),5,i%5===0?'#e77b73':'#69717f');
      }
      const a=t*.49;
      line(c,544,674,544+157*Math.cos(a),674+157*Math.sin(a),10,'#b85c58');
    } else {
      panel(c,190,503,696,359,'#313e42','#81898c',12);
      for(let i=0;i<9;i++)line(c,208,535+34*i,861,535+34*i,2,'#515f61');
      for(let i=0;i<6;i++)productionPlant(c,247+i*105,827,1.08+(i%3)*.17,t,i);
    }
  }
  if(family==='ward'){
    if(feature==='lockers'){
      for(let i=0;i<7;i++) {
        const x=149+i*111;
        box(c,x,544,91,491,lit,'#3a424e','#242936',14);
        for(let a=0;a<5;a++)line(c,x+21,596+12*a,x+73,596+12*a,3,'#161c29');
        panel(c,x+63,838,12,39,'#737986','#262934',3);
      }
      box(c,168,1137,702,55,'#8a6c68','#4a3c43','#31282d',49);
    } else {
      panel(c,190,542,215,271,'#2c3643','#6f7782',9);
      panel(c,213,572,169,130,'#161f2b','#434c5a',6);
      plot(c,229,629,138,43,t,'pulse');
      line(c,308,815,308,1049,11,'#767b86');
      productionBed(c,636,962,1.63);
      for(let i=0;i<10;i++)line(c,827+25*i,496,827+25*i,946,6,'#717481');
    }
  }
  if(family==='vault'){
    for(let i=0;i<4;i++)arch(c,62+i*252,328+32*(i%2),199,729,'#343541','#68626c',18);
    pipes(c,t,54,620,3);
    if(feature==='sound_archive'){
      for(let i=0;i<5;i++){
        box(c,127+i*166,815,139,145,'#696a78','#303541','#1b202c',9);
        circle(c,171+i*166,867,26);fillStroke(c,'#7c7f8d',5,'#141922');
        circle(c,228+i*166,867,25);fillStroke(c,'#545966',5,'#141922');
        line(c,153+i*166,906,248+i*166,906,3,'#be625a');
      }
    }
  }
  if(family==='gallery'){
    for(let i=0;i<4;i++){
      const x=111+i*225;
      arch(c,x,461,190,473,'#272633','#76616a',10);
      for(let j=0;j<3;j++){
        line(c,x+14,677+j*96,x+180,677+j*96,8,'#80646a');
        for(let k=0;k<5;k++)panel(c,x+21+k*30,626+j*96,21,49,'#5d4a57','#1d1b25',2);
      }
    }
    box(c,195,1071,647,112,'#78616a','#4d3e48','#301f29',62);
  }
  if(family==='office'){
    for(let i=0;i<3;i++){
      const x=103+i*302;
      panel(c,x,503,268,298,'#242b3a','#687484',7);
      for(let a=1;a<5;a++)line(c,x+a*50,513,x+a*50,788,2,'#3e4b5c');
      for(let a=1;a<5;a++)line(c,x+7,513+a*53,x+258,513+a*53,2,'#3e4b5c');
      if(feature==='editing')plot(c,x+13,638,237,80,t+i,'pulse');
      else for(let j=0;j<7;j++)line(c,x+16,545+j*31,x+137+(j*33)%103,545+j*31,3,'#777c8c');
    }
    box(c,119,963,813,115,'#737684','#3c424d','#282b35',43);
  }
  if(family==='corridor'){
    for(const hand of [-1,1])for(let n=0;n<3;n++){
      const scale=1-n*.26,x=540+hand*(395-n*110)-74*scale,y=598+n*67;
      box(c,x,y,148*scale,460*scale,'#746773',dark,'#191a25',hand*25);
      if(feature==='bars')for(let k=0;k<7;k++)line(c,x+k*21*scale,y,x+k*21*scale,y+453*scale,5,'#656772');
      else {
        panel(c,x+14*scale,y+49*scale,120*scale,202*scale,feature==='hotel_doors'?'#75737d':'#3b3d4c','#212731',5);
        circle(c,x+112*scale,y+291*scale,8*scale);fillStroke(c,'#ae8077',2);
      }
    }
    if(feature==='arena_gate')for(let i=0;i<11;i++){
      const a=(i/10-.5)*Math.PI;
      line(c,548,822,548+440*Math.sin(a),822-370*Math.cos(a),2,'rgba(245,170,154,.35)');
    }
  }
  if(family==='palace'){
    for(let i=0;i<5;i++) {
      const x=69+i*226;
      arch(c,x,355,144,661,lit,'#4d3c45',14);
      line(c,x+20,622,x+20,1018,16,'#746270');
      if(i%2===0)flagSet(c,x+39,630,t+i*.4);
    }
    if(feature==='throne'){
      arch(c,438,553,216,391,'#785058','#2a2530',28);
      box(c,401,933,286,154,'#7d6a77','#564253','#301f2a',42);
    } else if(feature==='reception'){
      box(c,429,819,511,220,'#776477','#4d3d50','#2c2230',37);
      for(let i=0;i<12;i++){
        circle(c,510+i%6*56,634+55*Math.floor(i/6),7);fillStroke(c,'#a68379',2);
      }
    } else for(let i=0;i<4;i++)arch(c,252+i*150,731,108,306,'#555166','#211f2a',11);
  }
  if(family==='home'){
    panel(c,132,463,325,355,'#353848','#81707a',13);
    for(let i=1;i<3;i++)line(c,132+i*109,467,132+i*109,818,5,'#62515e');
    line(c,146,651,450,651,7,'#635461');
    if(feature==='hotel_bed')productionBed(c,635,955,1.85);
    else {
      panel(c,361,842,565,282,'#4f4052','#27202d',38);
      panel(c,377,847,259,183,'#715866','#352b39',24);
      panel(c,644,847,271,183,'#614c60','#352b39',24);
      box(c,138,1057,237,99,'#71606c','#4d4350','#2f2836',42);
    }
    light(c,158,799,273,'255,147,121',.19);
  }
  if(family==='space'){
    const x=206,y=469;
    panel(c,x,y,668,429,'#19212f','#748196',31);
    c.save();rrect(c,x+8,y+8,652,413,25);c.clip();
    for(let i=0;i<79;i++){ const xx=x+11+(i*97)%642, yy=y+11+(i*113)%402; circle(c,xx,yy,i%8===0?2.7:1.2);fillStroke(c,'#a5acc1',0); }
    ellipse(c,657,909,358,287,-.29);fillStroke(c,'#313f53',12,'#586d83');
    for(let i=0;i<6;i++)line(c,425+i*35,789+i*13,665+i*23,763+i*18,3,'#6e8599');
    c.restore();
    if(feature==='containment'){
      panel(c,287,535,519,606,'rgba(131,162,183,.12)','#697e8d',30);
      for(let i=0;i<9;i++)line(c,313,608+i*53,780,608+i*53,1,'rgba(172,187,198,.34)');
      box(c,267,1123,559,97,'#82909c','#343f4f','#1d2634',28);
    } else box(c,152,989,783,173,'#677389','#354354','#232a3d',43);
  }
  if(family==='warehouse'||family==='greenhouse'){
    for(let i=0;i<5;i++){
      const x=71+i*219;
      line(c,x,398,524,879,10,'#696d75');line(c,x,1110,x,457,8,lit);
      if(family==='greenhouse'){
        arch(c,x-38,519,207,531,'rgba(113,131,131,.15)','#596e70',8);
        box(c,x-14,963,175,87,lit,'#404a49','#293635',28);
        for(let j=0;j<3;j++) productionPlant(c,x+17+j*50,961,.57,t,i+j);
      } else {
        for(let y=622;y<=1004;y+=143){
          box(c,x-7,y,171,97,lit,'#49464d','#30303b',18);
          for(let k=0;k<3;k++)line(c,x+18+k*55,y+8,x+13+k*55,y+86,5,'#77717a');
        }
      }
    }
  }
  if(family==='tent'){
    facet(c,[[28,996],[496,402],[1080,958],[978,1120],[160,1120]],'#54505a');
    for(let i=0;i<7;i++)line(c,496,402,i*188-37,1097,3,'#7a717b');
    line(c,498,405,498,1088,13,'#302e37');
    if(feature==='briefing'){
      box(c,160,949,703,92,'#73727c','#4b4d55','#292a34',53);
      panel(c,565,521,286,232,'#5b5964','#353542',8);plot(c,585,602,228,64,t,'map');
    } else {
      productionBed(c,378,1006,1.2);productionBed(c,776,1005,1.08);
    }
  }
}
function productionBed(c,x,y,s) {
  c.save();c.translate(x,y);c.scale(s,s);
  box(c,-168,-32,310,91,'#b2a7af','#626675','#414858',44);
  facet(c,[[-166,-35],[-114,-94],[184,-94],[142,-35]],'#97969f');
  panel(c,-117,-82,94,34,'#c7c2c2','#74727d',12);
  for(const a of [-144,121])line(c,a,35,a,92,7,'#272d39');
  c.restore();
}
function productionPlant(c,x,y,s,t,i=0) {
  c.save();c.translate(x,y);c.scale(s,s);
  const a=.1*Math.sin(t*.72+i);
  c.rotate(a);
  line(c,0,0,0,-141,8,'#64776b');
  for(let j=0;j<5;j++){
    const hand=j%2===0?-1:1,yy=-27-j*22;
    ellipse(c,hand*26,yy-14,39-j*3,11,hand*.45);
    fillStroke(c,j%2?'#627468':'#879488',2,'#344942');
    line(c,0,yy,hand*55,yy-24,2,'#bab9a6');
  }
  c.restore();
}
function productionSet(c,t,world) {
  const {family,light:lit,dark,feature}=world;
  const g=c.createLinearGradient(0,200,600,1540);
  g.addColorStop(0,dark);g.addColorStop(.47,lit);g.addColorStop(1,'#151820');
  c.fillStyle=g;c.fillRect(0,0,W,H);
  if(family==='landscape'){landscape(c,t,feature);}
  else if(family==='city'){city(c,t,feature);}
  else {
    facet(c,[[0,128],[1080,128],[912,390],[214,390],[0,622]],dark);
    facet(c,[[0,620],[215,390],[215,1100],[0,1570]],lit);
    facet(c,[[914,390],[1080,147],[1080,1520],[914,1100]],dark);
    facet(c,[[0,1550],[216,1102],[914,1102],[1080,1549],[1080,1920],[0,1920]],'#282b35');
    for(let x=-910;x<1900;x+=214)line(c,540+(x-540)*.18,1096,x,1920,3,'#49505e');
    for(const y of [1140,1220,1360,1530,1800])line(c,0,y,W,y,3,'#1b1d25');
    line(c,215,405,214,1060,9,'#171b23');line(c,914,402,914,1060,9,'#161723');
    furnishings(c,t,family,feature,lit,dark);
    if(['vault','office','lab','tent','warehouse','corridor'].includes(family)){
      facet(c,[[258,355],[731,294],[816,302],[336,373]],'#302930');
      facet(c,[[283,355],[730,301],[769,308],[335,365]],'#ed6d62');
    }
  }
  light(c,543,480,640,'255,59,48',family==='landscape'?.15:.19);
  light(c,663,890,676,'172,186,202',.105);
  const r=rng(43);
  for(let i=0;i<280;i++){
    const x=r()*W,y=r()*1100+300;
    c.fillStyle=i%3?'rgba(234,229,240,.055)':'rgba(8,10,18,.10)';
    c.fillRect(x,y,1+r()*16,1+r()*3);
  }
}


// PV 61–70: distinctive native set dressing layered into the existing engine.
const previousProductionSet=productionSet;
function pvHouse(c,x,y,s,t=0){c.save();c.translate(x,y);c.scale(s,s);box(c,-100,-105,200,176,'#777d87','#45484e','#292c32',18);facet(c,[[-128,-105],[0,-216],[128,-105]],'#5a5e66');panel(c,-27,-20,54,91,'#23252b');for(const xx of [-75,39]){panel(c,xx,-76,39,39,'#b9b9b1','#25262b',3);line(c,xx+20,-76,xx+20,-37,2,'#42464a');}c.restore();}
function pvFence(c,x,y,w,t){for(let i=0;i<8;i++){const xx=x+i*w/7;box(c,xx-7,y-152,14,171,'#92959a','#51555d','#25272c',5);}for(let a of [y-119,y-59])line(c,x,a,x+w,a,11,'#767a82');}
function pvFields(c,t){facet(c,[[0,1064],[1080,1004],[1080,1920],[0,1920]],'#33373d');for(let i=0;i<12;i++){const x=i*150-300;facet(c,[[540+(x-540)*.18,1016],[540+(x-480)*.18,1016],[x+83,1920],[x,1920]],i%2?'#555960':'#454951');for(let j=0;j<8;j++){const f=(j+1)/9,xx=540+(x-540)*f,yy=1010+900*f;line(c,xx,yy,xx+5*Math.sin(t+i),yy-18*f,3,'#93958f');}}}
function pvNewSet(c,t,world){
 const f=world.feature;
 if(['farm_field','farm_fence','neighbor_fields','wildfire_ridge'].includes(f)){pvFields(c,t);if(f==='farm_fence')pvFence(c,70,1110,940,t);if(f==='neighbor_fields')for(let i=0;i<4;i++)pvHouse(c,140+i*245,940,.58);return;}
 if(['studio_street','housing_estate','ad_street'].includes(f)){for(let i=0;i<4;i++)pvHouse(c,120+i*275,1030,.82);if(f==='studio_street'){line(c,120,730,120,440,14,'#555a60');panel(c,80,440,110,66,'#101114','#777d87');circle(c,172,473,17);fillStroke(c,'#777d87',3,'#101114');}return;}
 if(f==='enchanted_gate'){box(c,45,625,990,450,'#747980','#484b52','#282b31',30);for(let i=0;i<9;i++)box(c,60+i*113,560,71,107,'#777d87','#4d5158','#303238',16);arch(c,350,675,380,420,'#24262c','#6d727b',18);return;}
 if(f==='aqueduct'){arch(c,200,377,680,820,'#202228','#777d87',24);facet(c,[[392,1020],[690,1020],[1040,1920],[60,1920]],'#41464e');for(let i=0;i<9;i++){let y=1100+i*83;line(c,260-i*19,y,820+i*19,y,2,'#878b91');}return;}
 if(f==='palace_garden'){for(let i=0;i<5;i++){const x=85+i*225;arch(c,x,490,131,490,'#42454d','#777d87',8);ellipse(c,x+64,930,75,43,0);fillStroke(c,'#62666d',0);}return;}
 if(['lighthouse_cliff','sea_cliff'].includes(f)){facet(c,[[0,962],[1080,810],[1080,1300],[0,1460]],'#4e545e');for(let i=0;i<10;i++){let x=i*130;line(c,x,1050+23*Math.sin(t+i),x+107,1033+23*Math.sin(t+i),4,'#959aa0');}facet(c,[[0,1030],[326,885],[470,1110],[550,1510],[0,1670]],'#292c31');return;}
 if(f==='construction_site'){for(let i=0;i<4;i++){let x=160+i*241;line(c,x,680,x,1150,18,'#777d87');line(c,x-60,810,x+60,810,10,'#555a62');}line(c,60,650,800,650,16,'#737982');line(c,800,650,800,950,7,'#53575f');return;}
 if(f==='child_room'||f==='healer_room'){productionBed(c,630,961,1.58);panel(c,114,454,242,318,'#383d45','#777d87',9);return;}
 if(f==='virtual_cell'){for(let i=0;i<13;i++)line(c,86+i*77,420,86+i*77,1120,13,'#5d6169');productionBed(c,520,960,1.25);return;}
 if(f==='renovation'){for(let i=0;i<5;i++)line(c,272+i*124,443,272+i*124,1000,17,'#646971');panel(c,551,510,226,180,'#17191e','#777d87');return;}
 if(f==='broadcast_wall'||f==='film_archive'){for(let i=0;i<6;i++){let x=235+i%3*208,y=430+Math.floor(i/3)*178;panel(c,x,y,188,149,'#21242a','#777d87',5);plot(c,x+13,y+75,160,40,t+i);type(c,'CAM '+(i+1),x+13,y+20,17,{font:'Mono'});}return;}
 if(f==='lamp_room'){circle(c,543,624,214);fillStroke(c,'#22252b',18,'#777d87');for(let i=0;i<8;i++)circle(c,543+170*Math.cos(i*Math.PI/4),624+170*Math.sin(i*Math.PI/4),9),fillStroke(c,'#b8b9b6',2);return;}
 if(f==='voice_studio'){for(let i=0;i<9;i++)panel(c,234+i*67,428,49,450,'#292c33','#4c5058');line(c,541,470,541,948,7,'#777d87');return;}
 if(f==='art_room'){for(let i=0;i<3;i++){panel(c,230+i*199,469,165,216,'#bdbeb9','#3a3b40',5);facet(c,[[244+i*199,647],[310+i*199,501],[380+i*199,647]],'#797e87');}return;}
 if(f==='career_school'||f==='policy_office'||f==='boardroom'||f==='legal_office'){box(c,228,935,636,138,'#71757e','#43464d','#26282e',38);for(let i=0;i<3;i++)panel(c,254+i*196,470,177,200,'#30343b','#686e77');return;}
 if(f==='pain_lab'||f==='simulation_lab'){for(let x of [295,755]){arch(c,x-106,477,212,438,'#272b32','#777d87',10);productionBed(c,x,1006,.87);}return;}
 if(f==='wedding_hall'||f==='treaty_chamber'){arch(c,369,389,342,673,'#4e4b50','#777d87',18);for(let i=0;i<4;i++)flagSet(c,135+i*264,640,t+i);return;}
 if(f==='farm_kitchen'||f==='keeper_cottage'||f==='home_entry'){box(c,205,900,450,148,'#77736e','#4e4c4a','#27282d',25);panel(c,743,503,192,505,'#34363b','#777d87',8);circle(c,775,762,10);fillStroke(c,'#9b9b94',2);return;}
 if(f==='design_workshop'){for(let i=0;i<3;i++)box(c,170+i*269,870,190,175,'#777d87','#4d515a','#292d35',25);return;}
 if(f==='school_corridor'){for(let i=0;i<5;i++){panel(c,137+i*162,510,141,452,'#494d55','#777d87',4);line(c,154+i*162,580,256+i*162,580,3,'#989aa0');}return;}
 if(f==='wedding_square'||f==='release_yard'||f==='monster_valley')return;
}
productionSet=function(c,t,world){
  if(world.feature==='wedding_square'){
    previousProductionSet(c,t,{...world,family:'landscape'});
    facet(c,[[0,1090],[1080,1070],[1080,1920],[0,1920]],'#383a40');
    box(c,336,603,410,460,'#777d87','#4d5159','#262931',27);
    for(let i=0;i<5;i++)box(c,346+i*79,558,47,80,'#8e929a','#575b63','#34373f',11);
    arch(c,466,810,151,247,'#25272c','#777d87',10);
    for(const x of [51,849]){
      box(c,x,757,185,305,'#777d87','#4f535b','#2d3036',17);
      facet(c,[[x-15,757],[x+92,630],[x+200,757]],'#41454d');
      arch(c,x+49,838,71,134,'#202329','#777d87',6);
      flagSet(c,x+92,638,t+x*.01);
    }
    for(let i=0;i<10;i++)line(c,0,1130+i*i*9,1080,1130+i*i*9,2,'#51545b');
    return;
  }
  previousProductionSet(c,t,world);pvNewSet(c,t,world);
};


// Story-specific sets for PV 91–110. Shared world coordinates, neutral steel palette.
const pvPriorSet91=productionSet;
function pv91Water(c,t,y=1060){facet(c,[[0,y-70],[1080,y-110],[1080,1920],[0,1920]],'#3a3f47');for(let j=0;j<12;j++){let yy=y+j*68;for(let i=0;i<8;i++){let x=i*150-50;line(c,x,yy+7*Math.sin(t*.8+i+j),x+100,yy-7+7*Math.sin(t*.8+i+j),2+j*.25,'#747a84');}}}
function pv91Mountains(c,t){for(let row=0;row<3;row++){for(let i=0;i<6;i++){let x=i*240-90,y=600+row*100;facet(c,[[x-180,y+310],[x+40,y-130+(i%3)*95],[x+225,y+310]],['#4a4e56','#393d45','#2c3037'][row]);facet(c,[[x+40,y-130+(i%3)*95],[x+225,y+310],[x+92,y+310]],'#252930');}}}
function pv91StoneBridge(c,x,y,s,t,scaffold=false){c.save();c.translate(x,y);c.scale(s,s);facet(c,[[-310,-95],[310,-95],[330,-54],[-330,-54]],'#9a9da0');box(c,-320,-54,640,52,'#90949a','#555a61','#2a2c32',14);for(let i=0;i<3;i++){let xx=-245+i*245;box(c,xx-36,-4,72,177,'#91969c','#626770','#373a41',12);arch(c,xx-116,-3,233,174,'#343941','#656b74',9);if(scaffold){line(c,xx-99,-45,xx+99,167,6,'#a5a6a4');line(c,xx+99,-45,xx-99,167,6,'#a5a6a4');}}for(let i=0;i<14;i++){let xx=-303+i*46;line(c,xx,-56,xx,-112,7,'#858a91');}line(c,-310,-112,310,-112,9,'#92969b');c.restore();}
function pv91Shelf(c,x,y,t){for(let i=0;i<4;i++){panel(c,x,y+i*105,230,92,'#24272d','#777d87',5);for(let j=0;j<7;j++)box(c,x+10+j*31,y+12+i*105,23,72,'#94989e','#555b64','#2b2e34',6);}}
function pv91Dome(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);arch(c,-130,-128,260,190,'#444a52','#a4a8aa',10);for(let i=0;i<5;i++)line(c,-102+i*50,-3,-102+i*50,62,4,'#7f8790');panel(c,-139,61,278,34,'#666c74','#24282c',5);c.restore();}
function pv91River(c,t){facet(c,[[0,1030],[1080,1030],[1080,1920],[0,1920]],'#41464d');let offset=Math.sin(t*.5)*95;let a=[],b=[];for(let i=0;i<=12;i++){let y=970+i*82,x=540+offset*(i/12)+130*Math.sin(i*.48+t*.33);a.push([x-33-i*9,y]);b.push([x+33+i*9,y]);}facet(c,[...a,...b.reverse()],'#7a8089');for(let i=0;i<5;i++)pvHouse(c,90+i*220,978,.57);}
function pv91Set(c,t,w){
 const f=w.feature;
 if(['spirit_bridge','bridge_underpass','bridge_works','rescue_harbor','river_village','river_valley','mountain_pass','mountain_mine','giant_village','enemy_village','burned_fields','medieval_square','memorial_square','lunar_surface'].includes(f)){
  if(f!=='lunar_surface')pv91Mountains(c,t);
  if(['spirit_bridge','bridge_underpass','bridge_works'].includes(f)){
    pv91Water(c,t);
    for(let i=0;i<4;i++)pvHouse(c,75+i*286,780,.47);
    if(f==='bridge_underpass')pv91StoneBridge(c,540,705,1.9,t);
    else if(!['spirit_bridge_model','bridge_scaffold'].includes(w.sceneAsset))pv91StoneBridge(c,540,870,1.42,t,f==='bridge_works');
    // Stone embankment is a physically solid foreground anchor, not water.
    facet(c,[[0,1150],[251,1125],[690,1190],[1080,1100],[1080,1920],[0,1920]],'#4d5158');
    facet(c,[[0,1150],[251,1125],[690,1190],[1080,1100],[1080,1140],[690,1230],[251,1165],[0,1190]],'#898d91');
    for(let row=0;row<5;row++){let yy=1235+row*104;line(c,0,yy,1080,yy,3,'#33373e');for(let i=0;i<8;i++){let x=i*150+(row%2)*75;line(c,x,yy,x,yy+104,3,'#33373e');}}
    return;
  }
  if(f==='rescue_harbor'){pv91Water(c,t,930);facet(c,[[0,875],[312,888],[460,1100],[0,1350]],'#30333a');line(c,0,886,312,888,12,'#8e929a');return;}
  if(f==='river_village'||f==='river_valley'){pv91River(c,t);return;}
  if(f==='lunar_surface'){
    c.fillStyle='#101114';c.fillRect(0,0,1080,1920);
    for(let i=0;i<46;i++){circle(c,((i*193+71)%1040)+20,((i*97+53)%660)+30,1+i%3*.55);fillStroke(c,'#f5f5ef',0);}
    // Earth above the lunar horizon: recognizable continents, no second Moon.
    c.save();circle(c,791,408,116);c.clip();c.fillStyle='#777d87';c.fillRect(670,285,245,245);
    facet(c,[[695,319],[752,303],[786,333],[766,357],[796,377],[771,423],[719,405],[708,365]],'#d2d4d0');
    facet(c,[[836,329],[886,344],[904,394],[865,404],[858,452],[825,426],[815,371]],'#d2d4d0');
    c.restore();circle(c,791,408,116);c.strokeStyle='#b8bab9';c.lineWidth=3;c.stroke();
    facet(c,[[0,930],[211,861],[410,902],[666,865],[874,928],[1080,885],[1080,1920],[0,1920]],'#555a62');
    facet(c,[[0,1015],[320,985],[690,1031],[1080,972],[1080,1920],[0,1920]],'#474c54');
    for(let i=0;i<7;i++){ellipse(c,55+i*178,1100+(i%3)*124,76,21,.1);fillStroke(c,'#343840',3,'#696e76');}return;
  }
  if(f==='mountain_mine'){arch(c,355,591,370,425,'#15171a','#777d87',22);line(c,488,1003,370,1920,12,'#71757c');line(c,590,1003,813,1920,12,'#71757c');return;}
  if(f==='medieval_square'){for(let i=0;i<4;i++){pvHouse(c,118+i*277,1004,.91);flagSet(c,118+i*277,720,t+i);}return;}
  if(f==='giant_village'||f==='enemy_village'){for(let i=0;i<5;i++)pvHouse(c,77+i*239,996,.62);return;}
  if(f==='burned_fields'){pvFields(c,t);for(let i=0;i<8;i++){let x=i*145;line(c,x,970,x+12,742,14,'#25272c');line(c,x+7,830,x+58,778,7,'#25272c');}return;}
  if(f==='memorial_square'){for(let i=0;i<4;i++)box(c,100+i*270,946,92,155,'#96999c','#666b73','#383b42',12);return;}
  return;
 }
 if(f==='ancient_archive'||f==='restricted_archive'){for(let i=0;i<3;i++)pv91Shelf(c,165+i*260,454,t);return;}
 if(f==='silent_factory'||f==='winter_granary'){for(let i=0;i<5;i++){line(c,100+i*220,440,100+i*220,1090,18,'#727780');line(c,100+i*220,530,320+i*220,440,9,'#666b73');}if(f==='winter_granary')for(let i=0;i<4;i++)box(c,165+i*205,912,150,151,'#84888d','#565b62','#34373e',20);return;}
 if(f==='subterranean_tunnel'){arch(c,169,386,742,808,'#252931','#777d87',20);for(let j=0;j<4;j++)arch(c,219+j*59,470+j*78,642-j*118,674-j*135,'#20232a','#525861',8);return;}
 if(f==='passenger_ship'){for(let i=0;i<4;i++){let x=120+i*245;arch(c,x,425,193,235,'#14171c','#a5a7aa',9);for(let j=0;j<5;j++)circle(c,x+30+(j*37)%140,472+(j*29)%130,2.1),fillStroke(c,'#f5f5ef',0);}return;}
 if(f==='lunar_habitat'){
    for(let i=0;i<3;i++){let x=150+i*285;arch(c,x,408,230,290,'#171a20','#9da1a7',12);
      for(let j=0;j<5;j++){circle(c,x+25+(j*43)%182,460+(j*37)%120,2);fillStroke(c,'#f5f5ef',0);}
      facet(c,[[x+9,610],[x+65,581],[x+137,619],[x+221,589],[x+221,690],[x+9,690]],'#626870');
      line(c,x+115,432,x+115,690,5,'#777d87');
    }return;
  }
 if(['dream_cinema'].includes(f)){if(!['dream_screen','nightmare_frame'].includes(w.sceneAsset))panel(c,170,380,740,426,'#262a30','#969a9e',10);for(let row=0;row<3;row++)for(let i=0;i<5;i++)box(c,80+i*215,930+row*120,142,88,'#777d87','#4d5158','#303238',16);return;}
 if(['debt_lab','dream_lab','ship_medbay','reconstruction_lab'].includes(f)){for(let i=0;i<3;i++){let x=174+i*265;panel(c,x,445,211,240,'#252930','#777d87',5);plot(c,x+14,535,182,32,t+i);box(c,x,934,211,96,'#92969d','#535962','#33363d',21);}return;}
 if(f==='polling_hall'){for(let i=0;i<3;i++){let x=150+i*285;box(c,x,716,202,330,'#777d87','#454951','#292c32',14);panel(c,x+13,733,176,145,'#262a31','#8c929a',4);line(c,x+12,865,x+190,865,8,'#92969b');}return;}
 if(f==='sacred_temple'){for(let i=0;i<4;i++)arch(c,90+i*259,387,170,637,'#393c44','#777d87',11);return;}
 if(f==='royal_treasury'){for(let i=0;i<3;i++){arch(c,135+i*275,433,220,490,'#25282e','#747983',13);for(let j=0;j<4;j++)box(c,147+i*275,888-j*64,185,59,'#a6a8a4','#777b80','#43474e',11);}return;}
 if(f==='clock_workshop'){for(let i=0;i<5;i++)dial(c,150+i*192,565+(i%2)*87,62,t*.1+i);return;}
 if(f==='medieval_council'){for(let i=0;i<4;i++)arch(c,90+i*259,435,169,502,'#3f424a','#777d87',11);return;}
 if(f==='evacuation_office'||f==='ship_bridge'||f==='election_office'||f==='broadcast_tower'||f==='debt_office'||f==='dream_office'){for(let i=0;i<3;i++){let x=150+i*285;panel(c,x,425,232,224,'#22262d','#777d87',6);plot(c,x+19,531,194,44,t+i);}return;}
 if(f==='neighbor_home'||f==='volunteer_home'){pvHouse(c,540,800,.7);return;}
}
productionSet=function(c,t,w){
 const historic=['spirit_bridge','bridge_underpass','bridge_works','medieval_square','enemy_village','giant_village','memorial_square','mountain_pass','mountain_mine','river_valley','river_village'].includes(w.feature);
 pvPriorSet91(c,t,historic?{...w,family:'landscape'}:w);
 pv91Set(c,t,w);
};
