/* Type Down — one tile is one metre. The collision map is also the persistent cutaway. */
(()=>{
'use strict';
const W=65,S=72,mid=32,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const {floor,abs,sin,cos,round}=Math;
const soil=1,lava=2,ore=3,ice=7,heart=8,coil=9,bed=10;
const gems=['#50ffd1','#ff689f','#64ceff','#fdd653'];
const ink='#141630',white='#fff9db',gold='#ffda51',mint='#52ffd1';
const hash=(x,y)=>Math.abs(Math.imul(x*1531+y*3119,2654435761)>>>8);
const level=g=>g.words>=8?3:g.words>=3?2:1;
const zone=(g,y)=>clamp(floor(y*3/g.depth),0,2);
const tile=(g,x,y)=>x<0||x>=W||y>g.depth?soil:y<0?0:g.map[y][x];
function build(g){
  g.map=Array.from({length:g.depth+1},()=>new Uint8Array(W).fill(soil));
  const put=(x,y,k)=>{if(x>=0&&x<W&&y>=0&&y<g.depth)g.map[y][x]=k};
  for(let y=2;y<g.depth;y++){
    for(let x=0;x<W;x++)if(Math.random()<.065){
      const k=ore+floor(Math.random()*4);
      for(let n=0;n<3+zone(g,y);n++)put(x+floor(Math.random()*3)-1,y+floor(Math.random()*2),k)
    }
  }
  // Hollow out irregular chambers, leaving bridges and accessible crystal veins.
  for(let y=7;y<g.depth-3;y+=6){
    for(let x=3+floor(Math.random()*9);x<W;x+=9+floor(Math.random()*8)){
      const w=3+floor(Math.random()*4),h=1+floor(Math.random()*3);
      for(let dx=-w;dx<=w;dx++)for(let dy=-h;dy<=h;dy++){
        if(dx*dx/(w*w)+dy*dy/(h*h)<1.14)put(x+dx,y+dy,0)
      }
      put(x,y+h+1,TM.U.pick([coil,ice,heart]));
    }
  }
  for(let y=12;y<g.depth-4;y+=10){
    // Offset successive pools. Leave at least one open route around each one.
    for(let x=floor(Math.random()*8);x<W;x+=10+floor(Math.random()*5)){
      const w=2+floor(Math.random()*3);
      for(let j=0;j<w;j++){put(x+j,y,lava);put(x+j,y-1,0)}
      put(x-2,y-2,ice);put(x+w+1,y,coil)
    }
  }
  for(let j=-3;j<=3;j++)put(mid+j,2+abs(j),ore+(j+4)%4);
  put(mid,5,coil);put(mid-4,2,heart);put(mid+4,3,ice);
  // Bedrock galleries interrupt vertical shafts. Walk to a lit opening to continue.
  g.gates=[];
  for(let y=34;y<g.depth-12;y+=51){
    const offset=g.gates.length%2?1:8;
    g.gates.push(y);
    for(let x=0;x<W;x++){
      for(let j=1;j<=3;j++)put(x,y-j,0);
      put(x,y,(x+offset)%16<3?0:bed);
      put(x,y+1,0);put(x,y+2,ore+x%4)
    }
  }
  for(let x=0;x<W;x++)put(x,g.depth-1,0)
}
function reset(g){
  Object.assign(g,{depth:[106,174,246][['gentle','normal','turbo'].indexOf(g.diff)],
    x:mid,y:-1,cx:mid,cy:-1,vy:0,dir:0,face:1,keys:{},ground:true,walkTo:null,travel:0,
    hp:3,words:0,charge:0,shield:0,inv:0,kick:0,land:0,rich:0,loot:[],bits:[],rings:[],
    hintTime:0,news:'',ended:null,delay:0,deep:0,tiles:new Map(),cool:0});
  build(g);deal(g)
}
function deal(g){
  g.word=new TM.Typer(g.dealer.next());TM.hint.focus=g.word
}
function news(g,msg,color=gold){
  g.news=msg;g.newsColor=color;g.hintTime=1.65
}
function finish(g,win){
  if(g.ended)return;
  g.ended={win,targetMet:win&&g.rich>=g.depth*2,title:win?'地底の おたから 発見！':'マグマに きをつけよう！',
    sub:g.deep+' m   •   宝石 '+g.rich+' こ   •   Lv.'+level(g)};
  g.delay=win?2.1:1.55;
  if(win){g.fx.confetti(960,320,100);TM.sfx.big()}
}
function hurt(g,x,y){
  if(g.shield||g.inv||g.ended)return;
  g.hp--;g.inv=1.6;
  TM.sfx.hurt();g.fx.shake(14,.24);g.fx.doFlash('#ff4728',.25);
  news(g,'マグマ！  −1 ♥','#ff8974');
  if(!g.hp)finish(g,false)
}
function excavate(g,x,y,freeze=false){
  const k=tile(g,x,y);
  if(!k||k===bed||x<0||x>=W||y<0||y>=g.depth)return false;
  if(k===lava&&!freeze&&!g.shield)return false;
  g.map[y][x]=0;
  let color=['#ce8552','#9d83df','#81b2da'][zone(g,y)];
  if(k>=ore&&k<ice){
    const value=1+(k-ore)+zone(g,y);
    g.rich+=value;g.score.add(value*5);g.charge=Math.min(30,g.charge+value);color=gems[k-ore];
    g.loot.push({x,y,color,life:0});
    if(g.loot.length<4)TM.sfx.pop()
  }else if(k===heart){
    g.hp=Math.min(3,g.hp+1);color='#ff6692';news(g,'♥  回ふく！',color);TM.sfx.star(1)
  }else if(k===coil){
    g.charge=30;color=gold;news(g,'Enter で メガドリル！');TM.sfx.star(2)
  }else if(k===ice){
    g.shield=2;color=mint;news(g,'氷の バリア！',mint);TM.sfx.star(0)
  }
  if(!TM.settings.reduceMotion&&g.bits.length<185)for(let i=0;i<4;i++){
    g.bits.push({x,y,dx:Math.random()*8-4,dy:-Math.random()*6,size:6+Math.random()*14,color,life:.3+Math.random()*.34})
  }
  return true
}
function blast(g,x,y,r,mega){
  for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
    if(a*a+b*b<=(r+.28)**2)excavate(g,x+a,y+b,mega)
  }
  g.rings.push({x,y,r,age:0,mega});
  g.fx.shake(mega?17:5,.19);(mega?TM.sfx.boost:TM.sfx.splat)()
}
function mega(g){
  if(g.ended)return;
  if(g.charge<30){news(g,'宝石を あと '+(30-g.charge)+' こ！');return}
  if(g.cool){news(g,'あと '+g.cool+' 語で メガドリル！');return}
  g.charge=0;g.cool=3;
  blast(g,round(g.x)+g.dir*3,round(g.y)+(g.dir?0:3),6,true);
  // A burst can pay towards the next one, but never chain indefinitely.
  g.charge=Math.min(15,g.charge);news(g,'MEGA DRILL!',mint)
}
function aim(g){
  const dx=g.dir,dy=dx?0:1;
  let x=round(g.x),y=round(g.y);
  for(let n=1;n<=11;n++){
    x+=dx;y+=dy;
    if(tile(g,x,y))return {x,y}
  }
  return {x:round(g.x),y:round(g.y)+1}
}
function onKey(g,k){
  if(g.ended)return;
  const t=g.word,r=t.feed(k);g.keyResult(r);
  if(r==='miss')return;
  // Centre the miner on a narrow shaft if a stationary foot overhangs the lip.
  if(!g.dir&&g.ground&&!g.keys.ArrowLeft&&!g.keys.ArrowRight&&!solid(g,round(g.x),g.y))g.x=round(g.x);
  g.kick=.17;
  const {x,y}=aim(g),lv=level(g),value=g.rich;
  if(tile(g,x,y)===bed){
    news(g,'← → で ひかる あなへ！',mint)
  }else if(tile(g,x,y)===lava&&!g.shield){
    news(g,'マグマ！  ← → で よけよう','#ff9864')
  }else{
    excavate(g,x,y);
    if(lv>=2){
      for(const d of [-1,1])excavate(g,x+(g.dir?0:d),y+(g.dir?d:0))
    }
    if(lv===3)excavate(g,x+g.dir,y+(g.dir?0:1))
  }
  if(r!=='done')return;
  if(g.cool)g.cool--;
  if(g.shield)g.shield--; 
  g.words++;
  if(lv>1||g.words>=3)blast(g,x,y,level(g)===3?4:2,false);
  g.charge=Math.min(30,g.charge+3);
  g.wordDone(t,null,null,{bonus:1+Math.min(2,(g.rich-value)/10)});
  if(level(g)!==lv){news(g,'DRILL UP!   Lv.'+level(g));TM.sfx.boost()}
  deal(g)
}
function init(g){
  const arrows=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  window.addEventListener('keydown',e=>{
    if(!arrows.includes(e.key)||g.state!=='play'||TM.ui.isModalOpen()||g.ended)return;
    e.preventDefault();g.walkTo=null;g.keys[e.key]=true;
    if(e.key==='ArrowUp'){
      if(g.ground&&!e.repeat){g.vy=-11;g.ground=false;TM.sfx.jump()}
    }else{
      g.dir=e.key==='ArrowDown'?0:e.key==='ArrowLeft'?-1:1;
      if(g.dir)g.face=g.dir
    }
  });
  window.addEventListener('keyup',e=>{if(g.keys)delete g.keys[e.key]});
  window.addEventListener('blur',()=>g.keys={});
  g.ctx.canvas.addEventListener('pointerdown',e=>{
    if(g.state!=='play'||TM.ui.isModalOpen()||g.ended)return;
    const v=g.vw(),x=v.x+e.clientX*v.w/innerWidth,y=v.y+e.clientY*v.h/innerHeight;
    if(x>1380&&y>825){mega(g);return}
    g.dir=abs(x-960)<85?0:Math.sign(x-960);g.walkTo=clamp(g.cx+(x-960)/S,0,W-1);
    if(g.dir)g.face=g.dir
  })
}
// Body centre uses tile coordinates. Check both feet to allow standing on ledges.
function solid(g,x,y){
  for(const a of [-.31,.31])for(const b of [-.44,.44]){
    const k=tile(g,round(x+a),round(y+b));if(k&&k!==lava)return true
  }
  return false
}
function step(g,dt){
  if(g.walkTo!=null&&abs(g.walkTo-g.x)<.13)g.walkTo=null;
  const dx=g.walkTo!=null?Math.sign(g.walkTo-g.x):Number(!!g.keys.ArrowRight)-Number(!!g.keys.ArrowLeft);
  const crossing=tile(g,round(g.x),round(g.y)+1)===bed;
  const nx=g.x+dx*6.8*dt;
  if(!solid(g,nx,g.y)){g.x=nx;g.travel+=abs(dx)*dt*14}
  if(crossing&&tile(g,round(g.x),round(g.y)+1)===0)g.dir=0;
  const prev=g.vy;
  g.vy=Math.min(18,g.vy+29*dt);
  const ny=g.y+g.vy*dt;
  if(!solid(g,g.x,ny)){g.y=ny;g.ground=false}
  else{
    if(g.vy>0){
      if(!g.ground&&prev>6){TM.sfx.land();g.land=.14}
      g.ground=true;
      g.y=floor(ny+.44+.5)-.941
    }
    g.vy=0
  }
  for(const dx of [-.29,.29]){
    const x=round(g.x+dx),y=round(g.y+.38);
    if(tile(g,x,y)===lava){hurt(g,x,y);g.map[y][x]=0}
  }
  g.deep=Math.max(g.deep,Math.min(g.depth,round(g.y)+1));
  if(g.deep===g.depth)finish(g,true)
}
function update(g,dt){
  if(!g.live)return;
  if(!g.ended)step(g,dt);
  else if((g.delay-=dt)<=0){g.end(g.ended);return}
  g.cx+=(g.x-g.cx)*(1-Math.exp(-dt*11));
  g.cy+=(g.y-g.cy)*(1-Math.exp(-dt*15));
  for(const k of ['inv','kick','land','hintTime'])g[k]=Math.max(0,g[k]-dt);
  g.word.shake=Math.max(0,g.word.shake-dt*4);
  for(const p of g.bits){p.x+=p.dx*dt;p.dy+=18*dt;p.y+=p.dy*dt;p.life-=dt}
  g.bits=g.bits.filter(p=>p.life>0);
  for(const p of g.loot)p.life+=dt;
  g.loot=g.loot.filter(p=>p.life<.63);
  for(const p of g.rings)p.age+=dt;
  g.rings=g.rings.filter(p=>p.age<.42)
}
// Pixel artwork: 12 x 12 terrain tiles with continuous strata and exposed edges.
const palette=[
  ['#512e39','#844336','#a45a3b','#c87747','#eda75e'],
  ['#322748','#473666','#64508a','#8367aa','#ac92c9'],
  ['#192a4e','#244166','#34618a','#4687ac','#74bed4']
];
function texture(g,z,n){
  const id=z*16+n;
  if(g.tiles.has(id))return g.tiles.get(id);
  const b=document.createElement('canvas');b.width=b.height=12;
  const c=b.getContext('2d'),p=palette[z];
  c.fillStyle=p[2];c.fillRect(0,0,12,12);
  for(let j=0;j<18;j++){
    const h=hash(j+107,n+4);
    c.fillStyle=p[[1,1,3,3,0][j%5]];
    c.fillRect(h%12,(h>>6)%12,1+(h>>9)%3,1+(h>>13)%2)
  }
  g.tiles.set(id,b);return b
}
const miner=[
 '.....ooooooo....',
 '....oyyyyyyyo...',
 '...oywwwyygggo..',
 '..oyyyyyyoaaao..',
 '..oggggggoawwo..',
 '.oyyyyyyyyyyyyo.',
 '..oooooooooooo..',
 '..obbsssssssso..',
 '..obsssoossooo..',
 '..obspsssssspo..',
 '..oobssssssso...',
 '...orrrrrrrro...',
 '..orrraaarrooo..',
 '..ossauuuaosso..',
 '...oouuyuuooo...',
 '....oooooooo....'
];
const colors={o:ink,y:gold,w:'#fffceb',g:'#ec8925',a:mint,u:'#2676ae',s:'#ffd199',p:'#fa8267',r:'#ea4758',b:'#753936'};
const trees=['#144352','#146653','#329a54','#73c64c','#b1e75c'];
function draw(g,c){
  const v=g.vw(),t=g.t;
  c.imageSmoothingEnabled=false;
  const X=x=>round(960+(x-g.cx)*S),Y=y=>round(362+(y-g.cy)*S);
  const box=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(round(x),round(y),round(w),round(h))};
  const print=(s,x,y,n,f=white,max=900)=>{
    c.textAlign='center';c.textBaseline='middle';
    c.font=/[ぁ-龯]/.test(s)?TM.draw.FONT_JA(n):TM.draw.FONT_DISPLAY(n);
    c.fillStyle=f;c.fillText(s,x,y,max)
  };
  function panel(x,y,w,h){
    box(x+6,y,w-12,h,ink);box(x,y+6,w,h-12,ink);
    box(x+6,y+6,w-12,h-12,'#293052');box(x+9,y+6,w-18,4,'#565b82')
  }
  function glow(x,y,r,color){
    const f=c.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,color);f.addColorStop(1,'transparent');
    box(x-r,y-r,2*r,2*r,f)
  }
  function gem(x,y,k,f){
    c.save();c.translate(round(x),round(y));c.scale(k,k);
    for(let j=-4;j<=4;j++){
      const w=[4,4,3,2,1][abs(j)];
      box(-w-1,j,2*w+2,1,ink);if(abs(j)<4)box(-w,j,2*w,1,f)
    }
    box(-2,-2,2,3,'white');box(-3,0,1,1,'white');
    box(1,1,2,2,'#280c6044');c.restore()
  }
  function sunStar(x,y,r){
    box(x-r,y-2,r*2,4,white);box(x-2,y-r,4,r*2,white)
  }
  const surface=Y(0)-36;
  box(v.x,v.y,v.w,v.h,'#16182f');
  if(surface>v.y){
    const sky=c.createLinearGradient(0,surface-550,0,surface);
    sky.addColorStop(0,'#429be9');sky.addColorStop(1,'#b9f5eb');
    box(v.x,v.y,v.w,surface-v.y,sky);
    for(let j=-5;j<9;j++){
      const x=j*480-round(g.cx*9)+round(sin(t*.16)*31),y=surface-280-abs(j%3)*56;
      box(x,y,252,34,'#edffff');box(x+42,y-33,166,38,'#edffff');box(x+77,y-57,67,32,'#edffff')
    }
    for(let m=0;m<2;m++)for(let x=floor(v.x/16)*16;x<v.x+v.w;x+=16){
      const h=round((135-m*47+63*sin(x/153+g.cx*.21+m*3)+28*cos(x/64))/12)*12;
      box(x,surface-h,16,h,m?'#4caca0':'#6ac2cc')
    }
    for(let i=-2;i<25;i++){
      const j=i*4+1;
      if(abs(j-mid)<3)continue;
      const a=X(j),h=153+hash(j,5)%123;
      box(a-17,surface-h,35,h,'#5f3536');box(a-8,surface-h,12,h,'#995034');
      for(let l=0;l<3;l++)for(let b=0;b<6;b++){
        const w=24+b*14-l*6,y=surface-h+54-l*49+b*14;
        box(a-w,y,2*w,14,trees[b<2?3:1]);box(a-w+9,y,w,14,trees[b<2?4:2])
      }
    }
  }
  const top=floor(g.cy+(v.y-362)/S)-1,left=floor(g.cx+(v.x-960)/S)-1;
  const bottom=top+Math.ceil(v.h/S)+3,right=left+Math.ceil(v.w/S)+3;
  // A distant cave wall is visible through holes cut by the player.
  for(let j=Math.max(0,top);j<bottom;j++)for(let i=left;i<right;i++){
    const a=X(i)-36,b=Y(j)-36,h=hash(i,j);
    box(a,b,S,S,['#362234','#28203e','#132441'][zone(g,j)]);
    box(a+h%36,b+(h>>5)%48,18+(h>>10)%16,12,'#0a112342')
  }
  glow(X(g.x),Y(g.y),379,'#ffc26891');
  for(let j=Math.max(0,top);j<bottom;j++)for(let i=left;i<right;i++){
    const k=tile(g,i,j),x=X(i),y=Y(j),a=x-36,b=y-36,h=hash(i,j);
    if(!k){
      if(g.gates.includes(j)&&tile(g,i-1,j)!==bed&&tile(g,i+1,j)!==bed){
        glow(x,y-28,117,'#22ffc4aa');
        for(let l=0;l<2;l++)for(let m=-4;m<=4;m++)box(x+m*8-4,y-57+sin(4*t)*9+l*27-abs(m)*6,8,13,mint)
      }
      if(j>0&&tile(g,i,j-1)&&h%5===0){
        const len=18+h%36;box(a+12,b,6,len,'#387666');
        box(a+18,b+12,12,6,'#6bc776');box(a+6,b+len-9,12,7,'#54965e')
      }
      continue
    }
    if(k===bed||j>=g.depth||i<0||i>=W){
      box(a,b,S,S,ink);box(a+3,b+4,S-6,12,'#62567d');
      if(k===bed){
        box(a+6,b+20,60,37,'#343456');box(a+11,b+25,7,7,'#9597bd');box(a+54,b+25,7,7,'#9597bd');
        box(a+18,b+37,36,9,'#222139')
      }
      if(j===g.depth){box(a,b,S,9,gold);gem(x,y,5,gold)}
      continue
    }
    if(k===lava){
      box(a,b,S,S,'#b02b33');
      for(let l=0;l<6;l++){
        const f=round(6*sin(l*2+i*4+t*6));box(a+l*12,b+12+f,12,48-f,'#ff5921');
        box(a+l*12,b+8+f,12,10,'#ffe455')
      }
      box(a+h%49,y+sin(t*6)*13,12,7,'#ffa32d');glow(x,y-36,94,'#ff622877');continue
    }
    const z=zone(g,j),p=palette[z];
    c.drawImage(texture(g,z,h%16),a,b,S,S);
    if(!j){
      box(a,b,S,22,'#3a8f43');box(a,b,S,10,'#95e548');
      for(let l=0;l<6;l++)box(a+l*12,b+19,12,3+(h>>l)%16,'#3a8f43');
      if(h%4===0){box(a+12,b-20,6,20,'#399345');box(a+6,b-30,18,12,h%8===0?gold:'#ff7fae')}
    }else if(!tile(g,i,j-1))box(a,b,S,7,p[4]);
    if(!tile(g,i-1,j))box(a,b,6,S,p[3]);
    if(!tile(g,i+1,j))box(a+66,b,6,S,p[0]);
    if(!tile(g,i,j+1))box(a,b+64,S,8,p[0]);
    if(k>=ore&&k<ice){
      const f=gems[k-ore];gem(x-8,y+6,4,f);gem(x+13,y-11,3,f);
      if(sin(t*3+h)>.78)sunStar(x-17,y-7,8)
    }else if(k>=ice){
      const f=k===ice?mint:k===heart?'#ff6587':gold;
      box(x-29,y-29,58,58,ink);box(x-24,y-24,48,48,f);box(x-20,y-20,40,40,ink);
      const sprite=k===ice?['0011100','1111111','1111111','0111110','0111110','0011100','0001000']:
        k===heart?['0110110','1111111','1111111','1111111','0111110','0011100','0001000']:
        ['0001100','0011000','0111000','0111110','0001100','0011000','0010000'];
      sprite.forEach((row,r)=>{for(let a=0;a<7;a++)if(row[a]==='1')box(x-17+a*5,y-17+5*r,5,5,f)});
      box(x-7,y-11,5,5,white)
    }
  }
  if(g.deep>5)for(let i=0;i<44;i++){
    const x=(hash(i,44)%2070+23*sin(t+i))%1920,y=1080-(hash(i,17)+t*19)%1080;
    if(!tile(g,round(g.cx+(x-960)/S),round(g.cy+(y-362)/S)))box(x,y,4,4,'#ffdc8ea0')
  }
  for(const p of g.bits)box(X(p.x),Y(p.y),p.size,p.size,p.color);
  for(const p of g.rings){
    c.globalAlpha=1-p.age/.42;c.strokeStyle=p.mega?mint:gold;c.lineWidth=10;
    c.beginPath();c.arc(X(p.x),Y(p.y),p.r*S*(1-(1-p.age/.42)**3),0,7);c.stroke();c.globalAlpha=1
  }
  const px=X(g.x),py=Y(g.y),target=aim(g);
  if(!g.demo&&!g.ended&&target.x>=0&&target.x<W&&target.y<g.depth){
    const x=X(target.x),y=Y(target.y),f=tile(g,target.x,target.y)===lava?'#ff6943':white;
    for(const dx of [-1,1])for(const dy of [-1,1]){
      box(x+dx*32,y+dy*32,-dx*18,-dy*5,f);box(x+dx*32,y+dy*32,-dx*5,-dy*18,f)
    }
  }
  if(g.shield){
    glow(px,py,82,'#3fffee99');c.strokeStyle=mint;c.lineWidth=4;c.beginPath();c.arc(px,py,54,0,7);c.stroke()
  }
  c.save();c.translate(px,py+g.land*32);c.scale(g.face,1);
  if(g.inv&&sin(t*30)>0)c.globalAlpha=.45;
  for(let j=0;j<miner.length;j++)for(let i=0;i<16;i++){
    const f=colors[miner[j][i]];if(f)box(i*4-32,j*4-36,4,4,f)
  }
  for(const d of [-1,1])box(d*11-8,25+sin(g.travel)*d*4,17,11,ink);
  c.translate(22,12);c.rotate((g.dir?0:1.2)-g.kick*4);
  box(-4,-9,42,18,ink);box(3,-5,31,10,gold);
  for(let j=0;j<4;j++)box(30+7*j,-15+3*j,8,30-6*j,j%2?'#526883':[white,mint,gold][level(g)-1]);
  c.restore();
  for(const p of g.loot){
    const u=p.life/.63;
    gem(X(p.x)*(1-u)+px*u,Y(p.y)*(1-u)+py*u-122*sin(u*Math.PI),3,p.color)
  }
  if(g.demo)return;
  panel(52,137,367,103);gem(104,188,5,mint);
  print(g.rich,204,195,47,white,122);print('Lv.'+level(g),333,195,39,gold);
  if(g.shield)print('バリア  '+g.shield,235,271,34,mint);
  if(tile(g,round(g.x),round(g.y)+1)===bed){
    panel(610,145,700,68);print('← → で ひかる あなへ！',960,184,36,mint)
  }else if(g.hintTime) {panel(610,145,700,68);print(g.news,960,184,35,g.newsColor,660)}
  if(g.ended){
    if(g.ended.win){
      const q=clamp((2.1-g.delay)*2,0,1);
      glow(960,573,430,'#ffdf6590');
      box(817,545,286,134,ink);box(828,556,264,112,'#ac5631');
      box(828,566,264,19,gold);box(854,556,21,112,gold);box(1045,556,21,112,gold);
      box(931,555,58,54,ink);box(943,565,34,33,gold);
      for(let i=0;i<26;i++){
        const a=i*2.4+t*.72;
        gem(960+cos(a)*q*(160+i*11),530-q*(80+sin(a)*151),4+i%4,gems[i%4])
      }
      box(817,480-172*q,286,69,ink);box(828,490-172*q,264,48,'#d07837');
      box(828,520-172*q,264,18,gold)
    }
    panel(369,737,1182,162);print(g.ended.title,960,823,67,gold,1112);return
  }
  const cy=TM.settings.keyboard?659:836;
  const w=TM.draw.chipSize(c,g.word,67).w;
  TM.draw.chip(c,960,cy,g.word,{size:67,scale:Math.min(1,910/w),accent:mint,locked:true});
  if(g.hint&&g.word.item.hint){panel(585,cy+65,750,53);print(g.word.item.hint,960,cy+95,30,white,715)}
  const ready=g.charge===30&&!g.cool;
  panel(1420,861,449,148);
  print(ready?'Enter  •  MEGA!':g.cool?'あと '+g.cool+' 語':'MEGA  '+g.charge+' / 30',1645,912,40,ready?mint:white,410);
  box(1450,949,389,32,ink);box(1450,949,g.charge*389/30,32,ready?mint:gold);
  if(ready)sunStar(1842,877,12+5*sin(7*t));
  panel(52,861,425,148);
  print('← ↓ →  ほる向き',264,908,35,white,382);
  print('← →  歩く    ↑  ジャンプ',264,965,29,mint,385)
}
TM.game({
  id:'type-down',name:'Type Down',accent:gold,bg:ink,dark:true,
  tagline:'宝石を あつめて 地底の おたからを めざせ！',
  howto:['１文字で １ブロック！ ← ↓ → で ほる向きを かえるよ。','← → を おして 歩こう。↑ で ジャンプ！ マグマを よけよう。','３語と８語で ドリルが パワーアップ！ 宝石が たまったら Enter で 大きな あなを ほろう。','黒い 岩は ほれないよ。矢印まで 歩こう！ 氷の バリアで マグマも ほれるよ。いちばん 下まで おりたら クリア！'],
  init,reset,update,draw,onKey,onEnter:mega,
  nextKey:g=>g.ended?null:g.word.nextReq(),
  hud:g=>({lives:g.hp,maxLives:3,progress:g.deep/g.depth,right:g.deep+' / '+g.depth+' m'})
})
})()
