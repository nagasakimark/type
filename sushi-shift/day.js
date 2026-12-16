// Keep the active interaction in the middle. Only a second seat needs a switch cue.
const Day=(()=>{
  const D=TM.draw,ink='#211c39',cream='#fff8e3',mint='#74f0cd',gold='#ffcd63';
  const names=['Morning','Lunch','Dinner'],jp=['朝の営業','ランチ','夜の営業'];
  const hours=[8,12,18],tones=['#ffd484','#89e4db','#c1b7ff'];
  function text(c,t,x,y,size,color=cream){
    D.text(c,t,x,y,{size,color});
  }
  function panel(c,x,y,w,h,color,r=25){
    c.fillStyle=color;c.fill(D.P.rr(x,y,w,h,r));
  }
  function washStart(g){
    g.breakMode='wash';g.cleaned=0;g.washYen=0;g.soap=0;g.shine=0;
    g.platesToWash=[['wash','洗う'],['rinse','すすぐ'],['dry','ふく']].map(([t,ja])=>
      new TM.Typer({t,ja,q:ja,hint:ja,len:t.length,words:1,kind:'word',first:t[0]}));
    TM.hint.reset();
  }
  function washKey(g,k){
    const ty=g.platesToWash[g.cleaned];
    if(!ty||!/[a-z]/.test(k))return;
    const r=ty.feed(k);g.keyResult(r);
    if(r==='miss')return;
    g.soap=1;
    if(r==='done'){
      g.wordDone(ty,null,null);
      const pay=ty.errors?50:100;
      Market.earn(g,pay);g.washYen+=pay;g.cleaned++;
      g.shine=1;g.fx.stars(960,425,11);TM.sfx.pop();
    }
  }
  function washTick(g,dt){
    g.soap=Math.max(0,g.soap-dt*3);
    g.shine=Math.max(0,g.shine-dt);
    const ty=g.platesToWash[g.cleaned];
    if(ty)ty.shake=Math.max(0,ty.shake-3*dt);
    else if(!g.shine){g.breakMode='shop';g.shopTime=0}
  }
  function wash(g,c){
    const v=g.vw(),ty=g.platesToWash[g.cleaned],n=g.cleaned,f=ty?.progress||0;
    function oval(x,y,w,h,color){
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
    }
    panel(c,v.x,v.y,v.w,v.h,'#0b203bbd',0);
    text(c,'朝の営業 おわり！',960,128,66,gold);
    text(c,'ランチの前に お皿をピカピカにしよう',960,209,38);
    panel(c,346,270,1228,465,'#163646',70);
    panel(c,346,255,1228,455,'#bbd8e4',70);
    panel(c,382,284,1156,398,'#458eac',60);
    panel(c,382,310,1156,374,'#51c7d2',58);
    for(let i=0;i<25;i++){
      const x=427+(i*151)%1065,y=349+(i*179)%292+Math.sin(g.t*2+i)*7;
      oval(x,y,11+i%14,8+i%12,'#e2feff88');oval(x-3,y-4,5,3,'white');
    }
    // The same ceramic plate goes through three states.
    oval(960,509,279,161,'#257f99');oval(960,484,278,165,'#cb423d');
    oval(960,468,278,164,'#ff7260');oval(960,468,253,147,'#ffe5a5');
    oval(960,468,245,142,'#fff8e9');oval(960,468,203,111,'#f9e9d4');
    for(let i=0;i<16;i++){
      const a=i*2.4,x=960+Math.cos(a)*Math.sqrt(i)*45,y=468+Math.sin(a)*Math.sqrt(i)*25;
      if(n===0&&i>=f*16)oval(x,y,16+i%6,9+i%5,'#ad6036');
      if((n===0&&i<f*16)||(n===1&&i>=f*16)){
        oval(x,y,29,25,'#c7ecfb');oval(x-6,y-5,16,13,'#fff');
      }
      if(n===2&&i>=f*16)oval(x,y,13,8,'#66c2ed');
    }
    if(n===1){
      for(let i=0;i<5;i++)panel(c,930+i*15,287,12,171+11*Math.sin(i+g.t*10),'#85dfffdf',6);
    }else if(n<3){
      c.save();c.translate(835+250*f+g.soap*30,475+Math.sin(4*Math.PI*f)*46);c.rotate(-.21+g.soap*.38);
      panel(c,-76,-38,152,98,n===0?'#437755':'#4465a7',20);
      panel(c,-76,-54,152,96,n===0?'#ffd84d':'#92b3f9',20);
      for(let i=0;i<4;i++)panel(c,-55+31*i,-33,13,55,'#ffffff65',6);
      c.restore();
    }
    if(ty){
      D.chip(c,960,TM.settings.keyboard?727:801,ty,{size:63,accent:'#087b6d',locked:true});
      if(!TM.settings.keyboard)text(c,(n+1)+' / 3   '+ty.item.ja+'    +¥'+g.washYen,960,931,42);
    }else text(c,'ピカピカ！   +¥'+g.washYen,960,805,62,gold);
  }
  function opening(g,c){
    const level=g.level,u=Math.min(1,(g.opening||0)/2.5);
    c.save();c.globalAlpha=Math.min(1,u*6);
    const food=Kitchen.menu[g.feature];
    if(level===0){
      panel(c,330,322,1260,188,'#1c1938ed',46);
      text(c,(g.day<Story.LAST?'ランク   '+Story.rank(g.day):g.day===Story.LAST?'すしボスに 挑戦！':'すしボス')+'     •     きょうは '+Story.total(g.day)+' 人',960,378,50,gold);
      text(c,Story.headline(g.day),960,456,43,mint);
    }
    panel(c,438,531,1044,136,'#1c1938ed',42);
    c.drawImage(g.plates[g.feature],468,531,136,136);
    text(c,'Day '+g.day+'   •   本日のおすすめ   '+food.ja+'   +¥100',1028,603,40,gold);
    panel(c,266,689,1388,266,'#1c1938ed',46);
    text(c,hours[level].toString().padStart(2,'0')+':00    '+names[level]+'   /   '+jp[level],960,765,61,tones[level]);
    for(let i=0;i<3;i++){
      const x=525+435*i;
      if(i<2)panel(c,x,868,435,7,i<level?mint:'#59556e');
      D.pill(c,x-21,850,42,42,i<=level?tones[i]:'#59556e');
      text(c,i<level?'✓':String(i+1),x,874,29,ink);
      text(c,names[i],x,918,31,i===level?'#fff':'#bbb8c9');
    }
    c.restore();
  }
  function bar(g,c){
    const v=g.vw(),a=g.jobs[g.focus];
    panel(c,v.x,0,v.w,98,'#191631eb',0);
    text(c,g.critic?'評論家  '+(g.critic.course+1)+' / 3 品目':'Day '+g.day+(g.day<=Story.LAST?'/'+Story.LAST:'')+'  '+names[g.level]+'  '+g.served+'/'+g.quota,196,54,g.critic?38:33,tones[g.level]);
    if(g.diff!=='gentle')text(c,'♥'.repeat(Math.max(0,3-g.lost)),432,52,37,'#ff878e');
    const status=g.freeze>0?'FREEZE  '+Math.ceil(g.freeze)+'s':g.score.combo>=3?'×'+g.score.mult+'   '+g.score.combo+' combo':'';
    text(c,status,719,53,36,mint);
    text(c,'↓  '+g.speed+'×  ↑',1090,54,35,'#dedbf4');
    text(c,g.score.score.toLocaleString()+' pt',1400,54,42);
    text(c,'¥'+g.wallet.toLocaleString(),1730,54,44,gold);
    if(!a||a.age<1.95)return;
    const both=g.jobs.every(Boolean);
    g.jobs.forEach((o,i)=>{
      if(!o)return;
      const x=both?(i?1245:675):960,on=g.focus===i;
      const label=(both?'['+(i+1)+']  ':'')+(o.critic?'評論家  ':o.vip?'VIP ':'')+(o.featured?'★ ':'')+
        (o.age<1.95?'ご来店':o.phase<2?'注文':Kitchen.menu[o.dish].ja)+(o.phase>=2?'   ¥'+o.price:'');
      panel(c,x-261,108,522,88,on?'#201c38ee':'#211c39bb',30);
      const size=label.length>17?27:33;
      text(c,label,x+38,139,size,o.vip||o.featured||o.critic?gold:on?mint:'#dedbe7');
      Story.face(g,c,x-218,154,46,o);
      panel(c,x-164,165,404,19,'#ffffff2b',9);
      const w=404*Story.left(o);
      if(o.hurt>0){c.globalAlpha=Math.min(1,o.hurt*1.5);panel(c,x-164,165,Math.max(19,404*o.from),19,'#fff',9);c.globalAlpha=1}
      if(w>19)panel(c,x-164,165,w,19,Story.tone(o),9);
      // The same face floats over the customer, with the time left as a ring.
      const head=g.heads?.[i];
      if(head)Story.face(g,c,head.x+(i?1:-1)*(g.critic?165:125),Math.max(285,head.y+70),48,o,true);
    });
  }
  function prompt(g,c,a){
    const kbd=TM.settings.keyboard,recall=TM.mode()==='ja2en';
    const cooking=a.phase===2,recipe=Kitchen.menu[a.dish];
    const stage=a.index-2;
    const action=recipe.steps?.[stage]?.[1]||['ご飯を広げる','具をのせる',recipe.roll?'巻く':'にぎる','切る'][stage];
    const role=cooking?(stage+1)+'/4   '+action+'   '+a.prep.quality+'点':a.role;
    const y=kbd?710:828;
    const size=Math.min(73,73*1510/D.chipSize(c,a.typer,73).w);
    const h=D.chipSize(c,a.typer,size).h;
    const top=y-h*.54-50,w=cooking?580:260;
    const color=a.role==='お客さん'||a.role==='評論家'?'#992f57':'#086456';
    panel(c,960-w/2,top-35,w,70,color,35);
    text(c,role,960,top+3,39);
    D.chip(c,960,y,a.typer,{size,accent:color,locked:true});
    if(!kbd&&!recall&&!cooking)D.text(c,a.typer.item.ja,960,966,{size:41,color:'white',outline:12});
  }
  return {bar,opening,prompt,washStart,washKey,washTick,wash};
})();
