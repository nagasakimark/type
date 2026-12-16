function drawPour(g,c){
  const D=TM.draw,p=g.pour,v=g.vw(),ink='#191735';
  const color='#'+p.drink.color.toString(16).padStart(6,'0');
  function rect(x,y,w,h,f,r=0){c.fillStyle=f;c.fill(D.P.rr(x,y,w,h,r))}
  function oval(x,y,w,h,f){c.fillStyle=f;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()}
  function text(t,x,y,size,fill='#fff'){D.text(c,t,x,y,{size,color:fill})}
  rect(v.x,v.y,v.w,v.h,'#100e27bd');
  const bottom=818,y=bottom-535*p.fill,target=bottom-535*p.target;
  text(p.drink.ja+'   /   '+p.drink.word,960,110,65);
  oval(960,850,330,52,'#100d22a6');
  oval(960,832,290,55,'#a4663d');oval(960,820,290,48,'#f7c680');
  const body=new Path2D();
  body.moveTo(747,258);body.lineTo(1173,258);body.lineTo(1135,797);
  body.quadraticCurveTo(1132,868,960,864);body.quadraticCurveTo(788,868,785,797);body.closePath();
  c.fillStyle='#142642';c.fill(body);c.lineWidth=13;c.strokeStyle='#bde6ed';c.stroke(body);
  oval(960,259,214,36,'#ccebf7');oval(960,260,200,28,'#101931');
  c.save();c.clip(body);
  rect(720,y,480,890-y,color);
  const tint=c.createLinearGradient(755,0,1165,0);
  tint.addColorStop(0,'#1d294355');tint.addColorStop(.37,'#ffffff04');tint.addColorStop(1,'#11244366');
  rect(730,y,480,880-y,tint);
  oval(960,y,211,24,color);
  for(let j=0;j<30;j++){
    const x=817+(j*77)%290,h=(g.t*74+j*51)%530;
    if(bottom-h>y+14)oval(x,bottom-h,4+j%6,4+j%6,'#ffffff95');
  }
  rect(826,310,18,438,'#ffffff49',10);
  for(let i=0;i<9;i++)rect(1065,312+i*56,i%2?33:54,6,'#83bdd3',3);
  c.restore();
  if(!p.done){
    rect(940,192,40,y-186,color,12);
    rect(949,192,7,y-190,'#ffffff88',4);
    for(let i=0;i<10;i++){
      const a=(g.t*2+i*.31)%1;
      oval(960+(i%2?1:-1)*a*93,y-Math.sin(a*Math.PI)*57,6,9,color);
    }
  }
  rect(852,157,216,32,'#7998a9',14);
  rect(912,171,96,44,'#d7e3eb',12);
  for(const z of [-1,1]){
    rect(719,target+z*59-6,482,12,ink,6);
    rect(719,target+z*59-3,482,6,'#42ffc8',3);
    const x=960+z*284;
    text(z===1?'◀':'▶',x,target,52,'#58ffcd');
  }
  // A dark edge marks the surface even when the liquid is milk.
  rect(769,y-6,382,12,ink,6);rect(769,y-3,382,6,'#ffd13e',3);
  rect(558,918,804,96,ink,48);
  text(p.done?(p.hit?'Perfect!   +250':p.level+'   きげんが 下がった！'):'黄色の線が 緑の間にきたら  Enter',960,971,43,p.hit?'#ffda64':p.done?'#ff9d94':'#fff');
  const guest=g.jobs[g.focus];
  if(guest)Story.face(g,c,1390,500,82,guest,true);
}
