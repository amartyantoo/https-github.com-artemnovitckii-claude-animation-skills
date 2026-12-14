// Hooks for the existing articulated rig. Clothes follow the original paths and IK.
function jacket(c,kit) {
  const officer=kit==='officer';
  facet(c,[[-.16,-.64],[-.018,-.53],[-.02,-.26],[-.16,-.27]],officer?'#7d8593':'#625159');
  facet(c,[[.025,-.58],[.18,-.61],[.16,-.27],[.018,-.27]],officer?'#4c5566':'#2e292f');
  facet(c,[[-.102,-.605],[-.018,-.54],[-.065,-.505],[-.113,-.546]],'#b2b4b5');
  facet(c,[[.10,-.605],[.018,-.54],[.062,-.505],[.116,-.546]],'#4d4b52');
  line(c,0,-.530,0,-.281,.006,'#25272d');
  if(officer) {
    panel(c,-.099,-.492,.070,.047,'#333b48','#3a414c',.005);
    line(c,-.09,-.474,-.037,-.474,.008,'#dcdcd1');
    line(c,.046,-.49,.099,-.49,.010,'#db6862');
  } else {
    line(c,-.109,-.441,.108,-.429,.019,'#96665d');
    line(c,-.109,-.438,.108,-.426,.004,'#d58b7d');
  }
  line(c,.09,-.578,.116,-.48,.006,'#ff746d');
}
function sleeve(c,kit,points) {
  c.beginPath();c.moveTo(...points[0]);c.lineTo(...points[1]);c.lineTo(...points[2]);
  c.lineCap=c.lineJoin='round';
  c.strokeStyle=PV.ink;c.lineWidth=.066;c.stroke();
  c.strokeStyle=kit==='officer'?'#676f7f':'#43363c';c.lineWidth=.045;c.stroke();
  const [x,y]=points[2];
  circle(c,x,y,.026);fillStroke(c,'#d1cfca',.011);
}
function headKit(c,kit,x,y,r) {
  c.beginPath();c.arc(x,y,r-.008,-1.2,-.28);
  c.lineWidth=.007;c.strokeStyle='#e9766e';c.stroke();
  if(kit==='technician') {
    const fit=(x1,y1,x2,y2)=>line(c,x1,y1,x2,y2,.007,'#4c505a');
    for(const s of [-1,1]) {
      rrect(c,x+s*.071-.054,y-.034,.108,.073,.018);
      c.fillStyle='rgba(99,119,135,.19)';c.fill();
      c.strokeStyle='#4c505a';c.lineWidth=.008;c.stroke();
    }
    fit(x-.018,y,x+.018,y);
    fit(x-.126,y-.007,x-.179,y-.035);
    fit(x+.126,y-.007,x+.171,y-.033);
  }
}
function handPoint(c,points) {
  const [x,y]=points[2], angle=points[3];
  const tx=x+Math.cos(angle)*.038,ty=y+Math.sin(angle)*.038;
  line(c,x,y,tx,ty,.025,PV.ink);
  line(c,x,y,tx,ty,.014,'#d1cfca');
}
