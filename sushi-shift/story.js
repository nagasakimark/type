// Five days from trainee to Sushi Boss, with a food critic as the final customer.
// Progress is saved after every cleared day. Beating the critic opens endless days.
const Story=(()=>{
  const key='sushi-shift.story.v1',D=TM.draw,ink='#1c1938',gold='#ffcd63',mint='#74f0cd',LAST=5;
  const ranks=['見習い','コック','シェフ','ヘッドシェフ','すしボス'];
  const plans=[[1,2,3],[2,2,3],[2,3,3],[2,3,4],[2,2,2]];
  const news=['英語で せっ客の きほんを おぼえよう','NEW   だんごと ラーメンが 登場！','NEW   ランチから お客さんが ２人 同時に 来るよ！',
    'NEW   VIPが ふえて、回転ずしも スピードアップ！','最終日！  夜に フード評論家が やってくる…'];
  const panels=['resume','retry','critic','ending'];
  const is=g=>panels.includes(g.breakMode);
  const rank=day=>ranks[Math.min(LAST,day)-1];
  function quota(day,level){
    if(day<=LAST)return plans[day-1][level];
    return level+1+Math.floor((Math.min(9,day-1)+2-level)/3);
  }
  const total=day=>[0,1,2].reduce((n,l)=>n+quota(day,l),0);
  // A second seat opens for dinner on day 2 and from lunch on day 3.
  const pair=g=>g.day>=3?g.level>0:g.day===2&&g.level===2;
  const headline=day=>news[day-1]||'エンドレス営業   •   どこまで 続けられるかな？';

  /* saving */
  function load(){
    const s=TM.store.get(key,null);
    return s&&Number.isInteger(s.day)&&s.day>1&&Array.isArray(s.ranks)?s:null;
  }
  function save(g){
    if(g.demo||g.devBot)return;
    TM.store.set(key,{day:g.day+1,wallet:g.wallet,ranks:g.ranks,sales:g.sales,cash:g.cash,quality:g.quality,totalLost:g.totalLost,tried:g.tried});
  }
  function open(g){
    g.critic=null;g.tried=[];g.saved=g.demo||g.devBot?null:load();
    if(g.saved){g.breakMode='resume';g.opening=0;TM.hint.reset()}
  }
  function choose(g,k){
    if(k!=='1'&&k!=='2')return false;
    const s=g.saved;
    if(k==='1'){
      const n=v=>Number.isFinite(v)&&v>=0?v:0;
      g.day=s.day-1;g.wallet=n(s.wallet);
      g.ranks=[0,1,2].map(i=>Math.min(3,n(s.ranks[i])|0));
      g.ranks.forEach((r,i)=>g.owned[i]=r>0);
      for(const f of ['sales','cash','quality','totalLost'])g[f]=n(s[f]);
      g.tried=(s.tried||[]).filter(id=>Kitchen.menu[id]);
    }else g.day=0;
    return true;
  }

  /* food critic */
  function callCritic(g){
    const picks=TM.U.shuffle([...new Set(g.tried)]).concat([0,12,13]);
    g.critic={course:0,dishes:g.critic?.dishes||[...new Set(picks)].slice(0,3)};
    g.breakMode='critic';g.panelTime=4;g.lost=0;g.served=0;g.quota=3;g.freeze=0;
    g.jobs=[null,null];g.focus=0;g.wait=[{away:2,delay:0},{away:2,delay:0}];
    TM.hint.reset();TM.sfx.star(2);
  }
  function course(g){
    const n=g.critic.course,dish=g.critic.dishes[n],food=Kitchen.menu[dish],rows=[];
    const add=(role,phase,t,meaning)=>rows.push({role,phase,t,meaning,kind:'talk'});
    add('店員',0,...[['Welcome!','いらっしゃいませ！'],['What would you like next?','次は 何に なさいますか？'],['Anything else?','ほかに ご注文は？']][n]);
    add('評論家',1,["I'd like ",'Can I have ','Now, I want '][n]+food.order+['.','?','.'][n],food.ja+['を ください。','を もらえますか？','が 食べたい。'][n]);
    rows.push(...Service.make(dish,0,null).rows.filter(r=>r.phase===2));
    add('店員',3,'Here you are.','はい、どうぞ。');
    add('評論家',4,...[["It's delicious!",'おいしい！'],['This is great!','すばらしい！'],['You are the Sushi Boss!','あなたこそ すしボスだ！']][n]);
    return {dish,bill:{rows,price:food.price*2,paid:food.price*2,change:0,drink:null,choices:[]}};
  }

  function retry(g){
    g.breakMode='retry';g.panelTime=1;g.jobs=[null,null];g.pour=null;TM.hint.reset();TM.sfx.lose();
  }
  function again(g){
    if(g.critic){callCritic(g);return false}
    // Money and upgrades stay. Only this day's sales start over.
    g.sales=g.daySales;g.cash=g.dayCash;g.quality=g.dayQuality;g.day--;
    return true;
  }
  const average=g=>Math.round(g.quality/Math.max(1,g.sales));
  const stars=g=>1+(g.totalLost<=2)+(average(g)>=80);
  function ending(g){
    g.breakMode='ending';g.panelTime=0;g.jobs=[null,null];g.wait[0].away=0;
    TM.hint.reset();TM.sfx.win();save(g);
  }
  function finale(g){
    g.end({win:true,stars:stars(g),delay:200,title:'すしボスに なった！',
      sub:g.sales+' 人に 提供　 •　売上 ¥'+g.cash.toLocaleString()+'　 •　エンドレス営業が はじまるよ！',
      stats:[['りょうりの 点',average(g)],['帰った お客さん',g.totalLost]]});
  }
  // Returns true when the day itself has to begin.
  function enter(g){
    if(g.breakMode==='resume')return choose(g,'1');
    if(g.breakMode==='retry'&&g.panelTime<=0)return again(g);
    if(g.breakMode==='ending'&&g.panelTime>2)finale(g);
    return false;
  }
  function tick(g,dt,serve){
    if(g.breakMode==='ending'){
      const before=Math.floor(g.panelTime*2);
      g.panelTime+=dt;
      if(Math.floor(g.panelTime*2)!==before)g.fx.stars(260+Math.random()*1400,180+Math.random()*420,14);
      if(g.panelTime>9)finale(g);
      return;
    }
    g.panelTime-=dt;
    if(g.breakMode==='critic'&&g.panelTime<=0){g.breakMode='';serve()}
  }

  /* drawing */
  const text=(c,t,x,y,size,color='#fff',outline)=>D.text(c,t,x,y,{size,color,outline});
  function panel(c,x,y,w,h,color,r=40){c.fillStyle=color;c.fill(D.P.rr(x,y,w,h,r))}
  const full=(g,c,color)=>{const v=g.vw();c.fillStyle=color;c.fillRect(v.x,v.y,v.w,v.h)};
  function star(c,x,y,r,on){
    c.beginPath();
    for(let i=0;i<10;i++){
      const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.48:r;
      c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);
    }
    c.closePath();c.lineJoin='round';c.lineWidth=14;c.strokeStyle=ink;c.stroke();c.fillStyle=on?gold:'#7d7892';c.fill();
  }
  function draw(g,c){
    const t=g.panelTime;
    if(g.breakMode==='resume'){
      const s=g.saved;full(g,c,'#16112ee0');
      text(c,'どちらで あそぶ？',960,190,74,gold);
      panel(c,310,290,1300,260,'#fff6e4');panel(c,345,325,100,100,ink,30);text(c,'1',395,379,62);
      text(c,'つづきから   Day '+s.day,1010,385,70,ink);
      text(c,(s.day>LAST?'エンドレス営業':rank(s.day))+'   •   ¥'+(s.wallet||0).toLocaleString(),1010,480,44,'#8a3d2e');
      panel(c,310,600,1300,200,'#dbd9e6');panel(c,345,635,100,100,ink,30);text(c,'2',395,689,62);
      text(c,'はじめから   Day 1',1010,705,62,ink);
      text(c,'1 か 2 を おしてね   •   レシピ帳は そのまま 使えるよ',960,893,40);
    }else if(g.breakMode==='retry'){
      full(g,c,'#16112ed0');
      text(c,g.critic?'評論家が 帰っちゃった…':'３人 帰っちゃった…',960,340,82,'#ff9aa0');
      text(c,g.critic?'評論家に もう一度 チャレンジしよう！':'Day '+g.day+' を もう一度 やってみよう！',960,480,56);
      text(c,'お金と アップグレードは そのまま 使えるよ',960,570,42,mint);
      if(t<=0){panel(c,610,680,700,110,mint,52);text(c,'Enter    もう一度  ▶',960,740,52,ink)}
    }else if(g.breakMode==='critic'){
      const v=g.vw();panel(c,v.x,330,v.w,400,'#2b0f2ee8',0);
      panel(c,v.x,330,v.w,10,gold,0);panel(c,v.x,720,v.w,10,gold,0);
      text(c,'FINAL CUSTOMER',960,420,60,gold);
      text(c,'フード評論家  が  やってきた！',960,525,80);
      text(c,'３品 ぜんぶ 出せたら  すしボス！',960,640,50,mint);
    }else{
      const pop=Math.min(1,t*3),n=stars(g);
      c.save();c.translate(960,185);c.scale(pop,pop);
      text(c,'SUSHI  BOSS!',0,0,160,gold,34);c.restore();
      for(let i=0;i<3;i++)if(t>.8+i*.45)star(c,770+i*190,345,78,i<n);
      panel(c,330,800,1260,190,'#1c1938ee');
      text(c,'“The best sushi in the world!”',960,862,60);
      text(c,'世界一の おすしだ！   •   りょうりの 点  '+average(g),960,942,40,mint);
    }
  }

  /* patience: a face that changes, inside a ring or beside a bar that runs down */
  const left=a=>Math.max(0,Math.min(1,a.time/a.limit));
  const tone=(a,u=left(a))=>a.held?'#7cc9ff':u>.6?'#5fdc8b':u>.3?'#ffcf4a':'#ff6a5c';
  // Mistakes cost patience: a small slice per typo, a big one for a bad pour.
  // A held-down key counts once, not dozens of times.
  function annoy(g,a,share,always){
    if(!a||g.demo||(!always&&g.t-(a.annoyed??-9)<.25))return;
    a.annoyed=g.t;a.from=left(a);a.hurt=1;
    a.time=Math.max(0,a.time-a.limit*share);
  }
  function face(g,c,x,y,r,a,ring){
    const u=left(a),color=tone(a),upset=u<=.3&&!a.held;
    const hop=TM.settings.reduceMotion?0:a.hurt>0?Math.sin(g.t*45)*r*.22*a.hurt:upset?Math.sin(g.t*13)*r*.09:0;
    c.save();c.translate(x+hop,y);c.lineCap='round';
    if(ring){
      c.fillStyle='#1c1938e6';c.beginPath();c.arc(0,0,r*1.42,0,7);c.fill();
      c.lineWidth=r*.23;c.strokeStyle='#ffffff30';c.beginPath();c.arc(0,0,r*1.22,0,7);c.stroke();
      c.strokeStyle=color;c.beginPath();c.arc(0,0,r*1.22,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(.01,u));c.stroke();
    }
    c.fillStyle=a.hurt>.35?'#ff6a5c':color;c.beginPath();c.arc(0,0,r,0,7);c.fill();
    c.fillStyle=c.strokeStyle=ink;c.lineWidth=r*.14;
    for(const s of [-1,1]){
      c.beginPath();c.ellipse(s*r*.36,-r*.12,r*.12,r*.17,0,0,7);c.fill();
      if(u<=.3||a.hurt>.35){c.beginPath();c.moveTo(s*r*.6,-r*.55);c.lineTo(s*r*.2,-r*.36);c.stroke()}
    }
    c.beginPath();
    if(a.hurt>.35)c.arc(0,r*.72,r*.36,1.18*Math.PI,1.82*Math.PI);
    else if(u>.6)c.arc(0,r*.12,r*.42,.15*Math.PI,.85*Math.PI);
    else if(u>.3){c.moveTo(-r*.34,r*.42);c.lineTo(r*.34,r*.42)}
    else c.arc(0,r*.72,r*.36,1.18*Math.PI,1.82*Math.PI);
    c.stroke();c.restore();
  }
  return {LAST,is,rank,quota,total,pair,headline,save,open,choose,callCritic,course,retry,enter,ending,tick,draw,annoy,face,tone,left};
})();
