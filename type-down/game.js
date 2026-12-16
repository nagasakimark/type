/* Type Down — one tile is one metre. The collision map is also the persistent cutaway. */
(()=>{
'use strict';
const W=65,S=72,mid=32,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const {floor,abs,sin,cos,round}=Math;
const soil=1,lava=2,ore=3;
const gems=['#50ffd1','#ff689f','#64ceff','#fdd653'];
const ink='#141630',white='#fff9db',gold='#ffda51',mint='#52ffd1';
const hash=(x,y)=>Math.abs(Math.imul(x*1531+y*3119,2654435761)>>>8);
const places=[
  ['根っこの 洞くつ','森の スライム','#82eb76'],
  ['水晶の 神殿','クリスタルバット','#dc92ff'],
  ['氷の 遺跡','アイスゴーレム','#65edff'],
  ['火山の 城','マグマオニ','#ff8052'],
  ['サンゴの 海','深海クラゲ','#ff8db6'],
  ['砂の ピラミッド','黄金の スカラベ','#ffbc4c'],
  ['きのこの 森','おばけキノコ','#ff6479'],
  ['時計の 工場','ギアロボ','#81ffda'],
  ['星の 地底湖','星の ドラゴン',gold],
  ['月の 宮殿','月の フクロウ','#bca1ff'],
  ['海底都市','海の クラーケン','#50ffef']
];
const upgrades=['ワイドドリル','宝石マグネット','氷の バリア','ツインレーザー'];
const crossings=['橋を つくろう','トロッコで 進もう','ロープで わたろう','船で 進もう','空を 飛ぼう'];
const tasks={fight:'ボスを たおそう',rescue:'仲間を 助けよう',vault:'金庫を 開けよう',power:'電気を つけよう'};
const pets=['ひよこ','うさぎ','ねこ','ドラゴン'];
// Every start changes the opening, the first activity, the pet and the finale.
// Title previews and word-picker resets never consume a route.
function expedition(g){
  const prev=TM.store.get('down.last',{})||{};
  function order(items,last){
    TM.U.shuffle(items);
    if(items[0]===last)items.push(items.shift());
    return items
  }
  const route=order([0,1,2,3,4,5,6,7],prev.start).slice(0,4);
  const final=order([8,9,10],prev.final)[0];
  route.push(final);
  const travelModes=order([0,1,2,3,4],prev.travel);
  const events=order(['rescue','vault','power'],prev.extra).slice(0,2);
  // One battle and one discovery in each half.
  const first=prev.first==='fight'?events[0]:prev.first?'fight':TM.U.pick(['fight',events[0]]);
  const encounters=[first,first==='fight'?events[0]:'fight',...TM.U.shuffle(['fight',events[1]]),'fight'];
  const pet=order([0,1,2,3],prev.pet)[0];
  if(!g.demo)TM.store.set('down.last',{start:route[0],final,travel:travelModes[0],first,extra:events[0],pet});
  return {route,travelModes,encounters,pet,found:TM.store.get('down.found',0)|0,rescued:false,charged:false}
}
const level=g=>1+g.stage;
const zone=(g,y)=>clamp(floor(y/g.span),0,4);
const tile=(g,x,y)=>x<0||x>=W||y>=g.depth?soil:y<0?0:g.map[y][x];
const side=i=>i%2?-1:1;
const shaft=i=>mid+(i%2?4:-4);
function build(g){
  g.map=Array.from({length:g.depth},()=>new Uint8Array(W).fill(soil));
  for(let y=2;y<g.depth;y++){
    const row=g.map[y];
    for(let x=1;x<W-1;x++){
      if(Math.random()<.065)row.fill(ore+floor(Math.random()*4),x,x+2);
      if(y%12>=8&&abs(x-mid)>6&&sin(x*.5+y*.07)>.1)row[x]=y%12===11?lava:0
    }
    // A buried nest, a rich vein, then magma seams under the ice shield.
    const z=zone(g,y),local=y%g.span;
    if(local===floor(g.digs/2)*g.stride-1)row.fill(ore+z%4,shaft(z)-5,shaft(z)+6);
    if(z>=3&&local%24===13)row.fill(lava,mid-8,mid+9);
    if(y%g.stride===2)row[shaft(zone(g,y))]=ore+floor(Math.random()*4)
  }
  for(let i=0;i<g.route.length;i++){
    const floorY=(i+1)*g.span;
    for(let y=floorY-6;y<floorY;y++)g.map[y].fill(0,mid-9,mid+10);
    if(floorY<g.depth)g.map[floorY].fill(soil,mid-9,mid+10)
  }
}
function reset(g){
  const digs={gentle:6,normal:9,turbo:12}[g.diff];
  const stride=8,span=digs*stride;
  Object.assign(g,expedition(g));
  Object.assign(g,{digs,stride,span,depth:span*g.route.length,stage:0,phase:'camp',step:0,
    x:mid,y:-1,cx:mid,cy:-1,face:1,travel:0,kick:0,rich:0,loot:[],bits:[],rings:[],
    hp:3,damage:0,pace:new TM.Adapt(g.diff,{game:'type-down'}),remaining:0,limit:0,
    hintTime:0,ended:null,delay:0,deep:0,tiles:new Map(),hit:0,
    crowns:TM.store.get('down.crowns',0),perfect:0});
  build(g);deal(g)
}
function deal(g){
  g.word=new TM.Typer(g.dealer.next());TM.hint.focus=g.word;
  g.elapsed=0;
  g.required=g.word.chars.filter(ch=>!ch.opt).length;
  if(g.phase!=='fight')return;
  // Learn pace outside combat. Freeze the estimate for the entire fight so
  // one slow answer or one very quick answer cannot move the goalposts.
  const rate=clamp(g.pace.cps,.55,5)*{gentle:.61,normal:.82,turbo:1.04}[g.diff];
  const reading=TM.mode()==='ja2en'?2.5:0;
  const arrival=g.step===0?1.5:0;
  g.limit=arrival+reading+Math.max(3,1.2+g.required/(rate*(1+.045*g.stage)));
  g.remaining=g.limit
}
function bossAttack(g){
  g.missWord(g.word.item);
  g.hp--;g.damage=.48;
  TM.sfx.hurt();
  if(!TM.settings.reduceMotion){g.fx.shake(9,.2);g.fx.doFlash('#ff523c',.2)}
  if(g.hp>0)news(g,'ボスの 攻撃！  −1 ♥','#ff907f');
  else if(g.secondWind()){
    g.hp=1;news(g,'ラストチャンス！',mint)
  }else{
    g.ended={win:false,stars:1,title:'ボスに 負けた！',
      sub:places[g.route[g.stage]][1]+'  あと '+(taskWords(g)-g.step)+' 語で 勝利！',
      stats:[['深さ',g.deep+' m'],['宝石',g.rich]]};
    g.delay=1.55;return
  }
  // Keep the current answer and its hint state intact.
  g.remaining=g.limit
}
function news(g,msg,color=gold){
  g.news=msg;g.newsColor=color;g.hintTime=1.65
}
function finish(g){
  g.crowns=Math.min(3,g.crowns+1);
  TM.store.set('down.crowns',g.crowns);
  g.ended={win:true,targetMet:g.perfect>=g.score.wordsDone*.8,title:['地底の 星を 取りもどした！','月の 宮殿に 光が 戻った！','海底都市を 救った！'][g.route[4]-8],
    sub:['','金の 王冠','虹の 王冠','星の 王冠'][g.crowns]+' ゲット！  •  '+g.depth+' m',
    stats:[['発見した場所',g.found.toString(2).split('1').length-1+' / '+places.length],['宝石',g.rich]]};
  g.delay=2.4;g.fx.confetti(960,320,100);TM.sfx.big()
}
function excavate(g,x,y){
  const k=tile(g,x,y);
  if(!k||y>=g.depth)return;
  g.map[y][x]=0;
  let color=palette[g.route[zone(g,y)]][3];
  if(k>=ore){
    const value=k-ore+1+g.stage+Number(g.rescued);
    g.rich+=value;g.score.add(value*5);color=gems[k-ore];
    g.loot.push({x,y,color,life:0});
    if(g.loot.length<4)TM.sfx.pop()
  }
  if(!TM.settings.reduceMotion&&g.bits.length<120)for(let i=0;i<3;i++){
    g.bits.push({x,y,dx:Math.random()*8-4,dy:-Math.random()*6,size:6+Math.random()*14,color,life:.3+Math.random()*.34})
  }
}
function burst(g,x,y,r,mega){
  g.rings.push({x,y,r,age:0,mega});
  if(!TM.settings.reduceMotion)g.fx.shake(mega?10:4,.15);
  (mega?TM.sfx.boost:TM.sfx.splat)()
}
// Advance the logical tunnel immediately. The camera catches up independently, even on rapid input.
function mine(g,u,done){
  const end=(g.stage+1)*g.span;
  const target=g.stage*g.span+g.step*g.stride+floor(u*g.stride);
  const mega=done&&g.step%3===2;
  const width=(g.stage?1:0)+(g.charged?1:0);
  while(g.deep<target){
    if(tile(g,g.x,g.deep)===lava){
      for(let dx=-8;dx<=8;dx++)g.map[g.deep][g.x+dx]=ore+2;
      burst(g,g.x,g.deep,4,true);news(g,'マグマが 宝石に！',mint)
    }
    for(let dx=-4;dx<=4;dx++){
      const x=g.x+dx;
      if(abs(dx)<=width||(g.stage>=2&&tile(g,x,g.deep)>=ore))excavate(g,x,g.deep)
    }
    g.deep++
  }
  g.y=g.deep-1;
  if(!done)return;
  const radius=mega?6:2+width;
  const center=Math.min(g.deep-1,end-7);
  for(let dx=-radius;dx<=radius;dx++)for(let dy=-radius;dy<=radius;dy++){
    const y=center+dy;
    if(y>=g.stage*g.span&&y<g.deep&&dx*dx+dy*dy<=radius*radius)excavate(g,g.x+dx,y)
  }
  burst(g,g.x,center,radius,mega);
  if(mega)news(g,'MEGA DRILL!',mint);
  if(g.step+1===floor(g.digs/2)){
    if(!g.stage){news(g,pets[g.pet]+' が 生まれた！');TM.sfx.big()}
    else news(g,'宝石の 大当たり！')
  }
  if(++g.step===g.digs){
    g.found|=1<<g.route[g.stage];TM.store.set('down.found',g.found);
    g.phase='cross';g.step=0;g.face=side(g.stage);
    news(g,places[g.route[g.stage]][0]+' 発見！');TM.sfx.big()
  }
}
const taskWords=g=>3+g.stage;
function onKey(g,k){
  if(g.ended)return;
  const t=g.word,r=t.feed(k);g.keyResult(r);
  if(r==='miss')return;
  const done=r==='done',u=t.pos/t.chars.length,i=g.stage;
  g.kick=.17;
  if(done){
    if(g.phase!=='fight')g.pace.word(g.required,g.elapsed,t.errors);
    if(!t.errors&&t.assist<2)g.perfect++;
    g.wordDone(t,null,null,{bonus:g.phase==='fight'?1.5:1})
  }
  if(g.phase==='camp'){
    g.x=mid-g.step-u;
    if(done){
      TM.sfx.land();
      if(++g.step===4){g.phase='dig';g.step=0;g.face=1;news(g,'基地が 完成！')}
    }
  }else if(g.phase==='dig')mine(g,u,done);
  else if(g.phase==='cross'){
    g.x=shaft(i)+side(i)*(g.step+u)*2;
    if(done){
      TM.sfx.land();
      if(++g.step===2){
        g.phase=g.encounters[i];g.step=0;
        news(g,g.phase==='fight'?places[g.route[i]][1]+' が あらわれた！':tasks[g.phase])
      }
    }
  }else{
    g.hit=.24;
    if(done){
      burst(g,shaft(i+1),g.y-1,2,i===4);
      if(++g.step===taskWords(g)){
        const bonus=g.phase==='vault'?3:1;
        g.score.add(250*(i+1)*bonus);g.rich+=50*(i+1)*bonus;
        if(g.phase==='rescue')g.rescued=true;
        if(g.phase==='power')g.charged=true;
        for(let j=0;j<20;j++)g.loot.push({x:shaft(i+1)+sin(j)*1.6,y:g.y-1+cos(j*3),life:0,color:gems[j%4]});
        if(i===4){finish(g);return}
        if(g.phase==='fight'&&g.hp<3){
          g.hp++;g.fx.pop(960,285,'+1 ♥',{color:mint,size:46,life:1.4})
        }
        g.damage=0;
        const reward={power:'ドリル強化',vault:'宝石３倍',rescue:'仲間＋１',fight:'勝利！'};
        news(g,reward[g.phase]+'  ＋  '+upgrades[i],mint);TM.sfx.big();
        g.stage++;g.step=0;g.phase='dig';g.x=shaft(g.stage)
      }
    }
  }
  if(done)deal(g)
}
function update(g,dt){
  if(!g.live)return;
  if(!g.ended){
    g.elapsed+=dt;
    if(g.phase==='fight'&&(g.remaining-=dt)<=0)bossAttack(g)
  }
  if(g.ended&&(g.delay-=dt)<=0){g.end(g.ended);return}
  g.travel+=abs(g.x-g.cx)*dt*20;
  g.cx+=(g.x-g.cx)*(1-Math.exp(-dt*11));
  g.cy+=(g.y-g.cy)*(1-Math.exp(-dt*15));
  for(const k of ['damage','hit','kick','hintTime'])g[k]=Math.max(0,g[k]-dt);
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
  ['#192a4e','#244166','#34618a','#4687ac','#74bed4'],
  ['#39192c','#612238','#913036','#b54e37','#ff9861'],
  ['#152f48','#204364','#26627b','#55889a','#ff9db9'],
  ['#753f30','#9c5830','#c6823b','#e89e52','#ffde89'],
  ['#133437','#215044','#28624d','#428568','#86ca78'],
  ['#1c2537','#313d50','#445466','#677888','#a1c2c7'],
  ['#191435','#292457','#40367b','#6455af','#b799ff'],
  ['#281342','#422668','#603b85','#9358a9','#ffc2fa'],
  ['#09203d','#103453','#144c63','#1e7489','#64e8dd']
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
    box(a,b,S,S,palette[g.route[zone(g,j)]][0]);
    box(a+h%36,b+(h>>5)%48,18+(h>>10)%16,12,'#0a112342')
  }
  glow(X(g.x),Y(g.y),379,'#ffc26891');
  for(let j=Math.max(0,top);j<bottom;j++)for(let i=left;i<right;i++){
    const k=tile(g,i,j),x=X(i),y=Y(j),a=x-36,b=y-36,h=hash(i,j);
    if(!k){
      if(j>0&&tile(g,i,j-1)&&h%5===0){
        const len=18+h%36;box(a+12,b,6,len,'#387666');
        box(a+18,b+12,12,6,'#6bc776');box(a+6,b+len-9,12,7,'#54965e')
      }
      continue
    }
    if(j>=g.depth||i<0||i>=W){
      box(a,b,S,S,ink);box(a+3,b+4,S-6,12,'#62567d');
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
    const z=g.route[zone(g,j)],p=palette[z];
    c.drawImage(texture(g,z,h%16),a,b,S,S);
    if(!j){
      box(a,b,S,22,'#3a8f43');box(a,b,S,10,'#95e548');
      for(let l=0;l<6;l++)box(a+l*12,b+19,12,3+(h>>l)%16,'#3a8f43');
      if(h%4===0){box(a+12,b-20,6,20,'#399345');box(a+6,b-30,18,12,h%8===0?gold:'#ff7fae')}
    }else if(!tile(g,i,j-1))box(a,b,S,7,p[4]);
    if(!tile(g,i-1,j))box(a,b,6,S,p[3]);
    if(!tile(g,i+1,j))box(a+66,b,6,S,p[0]);
    if(!tile(g,i,j+1))box(a,b+64,S,8,p[0]);
    if(k>=ore){
      const f=gems[k-ore];gem(x-8,y+6,4,f);gem(x+13,y-11,3,f);
      if(sin(t*3+h)>.78)sunStar(x-17,y-7,8)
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
  const i=g.stage,kind=g.route[i],mode=g.travelModes[i];
  const aboard=g.phase==='cross'||(tasks[g.phase]&&!g.ended);
  const lift=aboard?[0,10,52,0,62][mode]:0;
  const px=X(g.cx),py=Y(g.cy)-lift+(lift?sin(t*5)*4:0);
  const u=g.word.pos/g.word.chars.length;
  if(surface>v.y){
    const x=X(mid)-115,y=surface,n=g.phase==='camp'?g.step+u:4;
    // The cabin goes up in four layers, one per word.
    c.save();c.beginPath();c.rect(x-60,y-222*n/4,360,222);c.clip();
    box(x,y-150,230,150,ink);
    for(let j=0;j<6;j++){
      box(x+8,y-142+j*23,214,20,'#aa5736');box(x+8,y-142+j*23,214,5,'#e8964d')
    }
    box(x+26,y-90,51,90,ink);box(x+34,y-82,35,82,'#663943');box(x+55,y-44,8,8,gold);
    for(let j=0;j<4;j++)box(x+123+j%2*35,y-96+floor(j/2)*32,29,26,gold);
    if(!g.pet)box(x+182,y-218,29,80,ink);
    for(let j=0;j<6;j++){
      box(x+35-j*13,y-211+13*j,160+j*26,19,ink);
      box(x+43-j*13,y-205+13*j,144+j*26,11,j%2?['#c33646','#396cb1','#138469','#6a468b'][g.pet]:['#fa5950','#64ccfa','#6de78a','#d58dfa'][g.pet])
    }
    if(g.pet===1){
      for(let j=0;j<4;j++)for(let k=1;k<8;k++){
        const a=j*Math.PI/2+t*.9;
        box(x+157+cos(a)*k*11,y-118+sin(a)*k*11,15,15,k>3?white:ink)
      }
      gem(x+164,y-111,3,gold)
    }else if(g.pet===2){
      box(x+111,y-218,8,65,ink);
      for(let k=0;k<7;k++)box(x+119+9*k,y-218+sin(t*5+k)*3,9,34-k*4,gold)
    }else if(g.pet===3){
      for(let j=-3;j<=3;j++)gem(x+114+j*31,y-161+abs(j)*9,3,gems[abs(j)])
    }
    c.restore();
    if(!g.pet&&n===4)for(let j=0;j<4;j++){
      const h=(t*37+j*24)%96;box(x+186+sin(h*.06)*12,y-228-h,16,16,'#ffffff88')
    }
  }
  // Vehicles stay with the miner until the chamber is cleared.
  const arena=aboard||g.damage>0;
  const chamber=i;
  if(arena){
    const y=Y((chamber+1)*g.span)-36;
    if(y>v.y-65){
      const dir=side(chamber),a=X(shaft(chamber)),b=X(shaft(chamber+1));
      const tint=places[g.route[chamber]][2];
      for(let d=-8;d<=8;d++){
        const x=X(mid+d);
        if(abs(d)>5){
          box(x-26,y-340,52,340,ink);box(x-17,y-340,13,340,'#ffffff25');
          for(let j=0;j<4;j++)box(x-34,y-80*j-18,68,15,'#ffffff30');
          glow(x,y-138,90,tint+'88');gem(x,y-138+sin(t*3+d)*8,6,tint)
        }
        if(abs(d)<=3){
          box(x-36,y-4,72,32,g.route[chamber]===3?'#ff6021':tint);
          box(x-36,y-8+sin(t*4+d)*5,72,8,white)
        }
      }
      const crossing=g.phase==='cross';
      const length=crossing?floor((g.step+u)*4):8;
      if(mode===0){
        for(let j=0;j<length;j++){
          const x=a+dir*(j+.5)*36;
          box(x-18,y-12,36,30,ink);box(x-16,y-8,32,18,'#b56541');box(x-16,y-8,32,6,gold)
        }
      }else if(mode===1){
        box(a,y-7,b-a,12,ink);
        for(let j=0;j<16;j++)box(a+dir*j*36,y-7,18,12,'#ac6844');
        box(px-55,py+7,110,35,ink);box(px-49,py+12,98,21,'#dd4d42');
        for(let d of [-1,1]){box(px+d*34-10,py+31,20,20,ink);box(px+d*34-5,py+36,10,10,white)}
      }else if(mode===2){
        box(a,y-157,b-a,9,ink);box(px-4,y-153,8,py-y+120,gold);
        box(px-16,y-164,32,22,ink);box(px-10,y-159,20,11,white)
      }else if(mode===3){
        const mast=px-dir*57;
        box(mast-4,py-92,8,130,ink);
        for(let j=0;j<9;j++)box(mast,py-91+j*10,-dir*(j+1)*9,10,j%3?white:'#ed525c');
        for(let j=0;j<4;j++)box(px-100+j*11,py+22+j*8,200-j*22,8,j===0?gold:'#b15a37')
      }else{
        for(let d of [-1,1]){
          box(px+d*35-9,py-14,18,43,ink);
          box(px+d*35-6,py-10,12,29,'#fc5857');
          box(px+d*35-6,py+27,12,19+sin(t*24)*8,gold)
        }
      }
      if(g.phase!=='fight'&&!crossing){
        const q=(g.step+u)/taskWords(g);
        glow(b,y-92,170,tint+'66');
        if(g.phase==='rescue'){
          const h=y-55+sin(t*5)*6;
          box(b-45,h-44,90,80,ink);box(b-38,h-36,76,65,tint);
          for(const d of [-1,1]){
            box(b+d*29-9,h-62,18,35,tint);box(b+d*18-6,h-16,12,19,ink)
          }
          box(b-9,h+6,18,8,white);
          for(let j=0;j<7;j++)box(b-90+j*28,y-175,11,175*(1-q),'#92b3cb');
          box(b-103,y-185,206,20,ink);box(b-103,y-16-159*q,206,16,gold)
        }else if(g.phase==='vault'){
          box(b-101,y-180,202,180,ink);box(b-91,y-170,182,160,'#758cab');
          box(b-80,y-158,160,136,'#283356');
          for(let j=0;j<8;j++){
            const angle=j*Math.PI/4+q*7;
            gem(b+52*cos(angle),y-90+52*sin(angle),3,j<q*8?gold:'#647092')
          }
          box(b-16,y-106,32,32,gold);box(b-6,y-99,12,19,ink)
        }else{
          box(b-73,y-192,146,192,ink);box(b-32,y-208,64,16,white);
          for(let j=0;j<7;j++)box(b-61,y-31-j*25,122,19,j<q*7?mint:'#3f4864');
          for(let j=-5;j<=5;j++){
            const lit=(j+5)<q*11;
            gem(X(mid+j),y-245,4,lit?gold:'#55587d');
            if(lit)glow(X(mid+j),y-245,65,'#ffd65288')
          }
        }
        if(g.hit>0)for(let j=0;j<9;j++)sunStar(px+(b-px)*j/9,py-45+sin(j*3+t*13)*12,7)
      }
      if(g.phase==='cross'){
        glow(b,y-60,154,tint+'77');
        for(let j=0;j<4;j++)box(b-50+10*j,y-23*j-24,100-20*j,24,ink);
        gem(b,y-71+sin(t*3)*8,6,tint)
      }
      if(g.phase==='fight'&&(!g.ended||g.damage>0)){
        const bx=b+dir*g.hit*100,by=y-91+sin(t*3)*(kind===1||kind===9?26:7);
        glow(bx,by,190,tint+'66');
        c.save();c.translate(bx,by);c.scale(dir,1);
        const skin=g.hit>.15?white:tint;
        if([1,8,9].includes(kind))for(const d of [-1,1])for(let j=0;j<6;j++){
          const h=88-j*9,yy=-45-j*(7+sin(t*7)*7);
          box(d*(65+j*18)-11,yy,23,h,ink);box(d*(65+j*18)-9,yy+8,18,h-20,skin)
        }
        if([2,3,7,8].includes(kind))for(const d of [-1,1]){
          const yy=sin(t*4)*13*d;
          box(d*104-30,yy,60,68,ink);box(d*104-21,yy+8,42,42,skin)
        }
        if(kind===4||kind===10){
          for(let j=-3;j<=3;j++)for(let k=0;k<8;k++){
            const x=j*24+sin(t*4+j+k*.5)*k*4;
            box(x-10,6+k*9,20,12,ink);box(x-6,6+k*9,12,9,k%2?skin:white)
          }
        }
        if(kind===5||kind===7){
          for(const d of [-1,1])for(let j=-1;j<=1;j++){
            box(d*90-20,j*37-12,40,25,ink);box(d*95-12,j*37-7,24,14,gold)
          }
          box(-6,-105,12,55,ink);gem(0,-106,4,skin)
        }
        for(let j=0;j<9;j++){
          const w=[0,4,10].includes(kind)?[35,51,66,75,81,86,93,93,81][j]:[55,70,77,77,77,77,77,69,57][j];
          box(-w-8,j*17-74,2*w+16,26,ink);box(-w,j*17-66,w*2,18,j>6?'#484070':skin)
        }
        for(const d of [-1,1]){
          if([1,2,3,8,9].includes(kind))for(let j=0;j<4;j++)box(d*(45+j*6)-20+j*4,-72-j*13,40-8*j,15,kind===1?skin:white);
          box(d*32-10,-13,20,29,ink);box(d*32-6,-9,7,8,white);
          box(d*47-11,23,22,9,'#c94767');
          if([1,3,8,10].includes(kind))box(d*20-6,37,12,16,white)
        }
        box(-25,32,50,8,ink);gem(0,-43,3,gems[kind%4]);
        if(kind===6){
          for(let j=0;j<6;j++)box(-48-j*12,-115+j*13,96+j*24,14,skin);
          for(let d=-1;d<=1;d++)box(d*53-12,-78-22*(1-abs(d)),24,24,white)
        }
        if(kind===9){
          for(let d of [-1,1]){
            box(d*33-28,-30,56,54,white);box(d*33-13,-17,26,30,ink);
            box(d*33-8,-14,9,9,gold)
          }
          box(-13,17,26,16,gold);box(-7,33,14,9,gold)
        }
        if(kind===7){box(-62,-19,124,39,ink);box(-48,-8,96,15,mint)}
        c.restore();
        if(g.damage>0){
          const x=TM.settings.reduceMotion?px:px+(bx-px)*(g.damage/.48)**3;
          glow(x,py,89,'#ff4326aa');gem(x,py,6,'#ff6047');sunStar(x,py,18)
        }else if(g.hit>0){
          for(const dy of i===4?[-17,17]:[0]){
            box(px+dir*30,py+dy-7,bx-px-dir*85,14,mint);box(px+dir*30,py+dy-3,bx-px-dir*85,6,white)
          }
          sunStar(bx-dir*65,py,28)
        }
        panel(b-166,y+12,332,74);print(places[g.route[i]][1],b,y+39,27,white,309);
        box(b-145,y+59,290,14,ink);box(b-145,y+59,290*(1-(g.step+u)/taskWords(g)),14,tint)
      }
    }
  }
  // The hatchling follows the miner and fires a second shot on word hits.
  if(g.deep>=floor(g.digs/2)*g.stride&&!g.ended){
    const x=px-g.face*70,y=py-62+sin(t*5)*9;
    if(g.phase==='fight'&&g.hit>0&&g.word.pos===0){
      box(x,y-4,X(shaft(i+1))-x,8,gold)
    }
    for(const d of [-1,1]){
      const h=sin(t*14)*8;
      box(x+d*26-10,y-6+h,20,13,ink);box(x+d*26-7,y-4+h,14,8,white)
    }
    box(x-21,y-16,42,32,ink);box(x-16,y-20,32,40,ink);
    const coat=[gold,white,'#ff9863',mint][g.pet];
    if(g.pet)for(const d of [-1,1]){
      const h=[0,26,12,17][g.pet];
      box(x+d*12-6,y-14-h,12,h+10,ink);box(x+d*12-3,y-11-h,6,h,g.pet===3?gold:coat)
    }
    if(g.rescued){
      const a=x-g.face*52;
      box(a-15,y-12,30,26,ink);box(a-12,y-9,24,20,'#ff94c5');
      for(const d of [-1,1])box(a+d*6-2,y-4,4,7,ink)
    }
    box(x-16,y-13,32,26,coat);box(x-12,y-16,24,32,coat);
    for(const d of [-1,1])box(x+d*8-2,y-6,5,8,ink);
    box(x-4,y+4,8,6,'#ec702c')
  }
  if(i>=3){
    c.strokeStyle=mint;c.lineWidth=4;c.beginPath();c.arc(px,py,54,0,7);c.stroke()
  }
  c.save();c.translate(px,py);c.scale(g.face,1);
  if(g.crowns){
    const col=[null,gold,gems[floor(t*3)%4],mint][g.crowns];
    box(-19,-41,38,9,col);
    for(let j=-1;j<=1;j++)box(j*15-4,-51,8,13,col);
    if(g.crowns===3)sunStar(0,-57,8)
  }
  for(let j=0;j<miner.length;j++)for(let i=0;i<16;i++){
    const f=colors[miner[j][i]];if(f)box(i*4-32,j*4-36,4,4,f)
  }
  for(const d of [-1,1])box(d*11-8,25+sin(g.travel)*d*4,17,11,ink);
  c.translate(22,12);c.rotate((g.phase==='dig'?1.2:0)-g.kick*4);
  box(-4,-9,42,18,ink);box(3,-5,31,10,gold);
  for(let j=0;j<4;j++)box(30+7*j,-15+3*j,8,30-6*j,j%2?'#526883':places[g.route[g.stage]][2]);
  c.restore();
  for(const p of g.loot){
    const u=p.life/.63;
    gem(X(p.x)*(1-u)+px*u,Y(p.y)*(1-u)+py*u-122*sin(u*Math.PI),3,p.color)
  }
  if(g.demo)return;
  panel(52,137,367,103);gem(104,188,5,mint);
  print(g.rich,204,195,47,white,122);print('Lv.'+level(g),333,195,39,gold);
  const goal={camp:'基地を つくろう',dig:places[g.route[i]][0]+' へ',cross:crossings[g.travelModes[i]],...tasks}[g.phase];
  const total={camp:4,dig:g.digs,cross:2}[g.phase]??taskWords(g);
  panel(610,145,700,68);
  print(g.hintTime?g.news:goal+'   '+g.step+' / '+total,960,182,35,g.hintTime?g.newsColor:white,660);
  panel(1510,137,350,103);
  g.route.forEach((id,j)=>gem(1557+j*64,186,j===i?6:4,j<=i?places[id][2]:'#505573'));
  if(g.phase==='fight'&&!g.ended){
    const ratio=g.remaining/g.limit,urgent=ratio<.3||g.remaining<1.5;
    const color=urgent?'#ff8067':gold;
    panel(625,222,670,63);
    print('攻撃まで '+Math.ceil(g.remaining)+' 秒',770,256,30,color,255);
    box(915,242,355,23,ink);box(915,242,355*ratio,23,color)
  }
  if(g.phase==='camp'){
    panel(1510,255,350,110);print('発見した場所',1685,289,28);
    places.forEach((z,j)=>gem(1540+j*29,332,2.6,g.found&(1<<j)?z[2]:'#55587d'))
  }
  if(g.phase==='dig'){
    panel(54,275,360,100);print('MEGA DRILL',234,310,31,gold);
    box(79,334,310,18,ink);box(79,334,310*(g.step%3+u)/3,18,mint)
  }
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
}
TM.game({
  id:'type-down',name:'Type Down',accent:gold,bg:ink,dark:true,
  tagline:'宝石を あつめて 地底の おたからを めざせ！',
  howto:['ことばを 打つだけ！ ４語で 基地を つくって 地下へ！','３語ごとに メガドリルが 自動で 発動！','トロッコや 船で 進もう！ 仲間を 助けたり 金庫を 開けたり できるよ。','ボスの 攻撃までに １語 打とう！ 間に合わないと ♥ が １つ 減るよ。ボスに 勝つと ♥ が １つ 回復！'],
  reset,update,draw,onKey,
  nextKey:g=>g.ended?null:g.word.nextReq(),
  hud:g=>({lives:g.hp,maxLives:3,progress:g.score.wordsDone/(4+5*(g.digs+2)+25),right:g.deep+' / '+g.depth+' m'})
})
})()
