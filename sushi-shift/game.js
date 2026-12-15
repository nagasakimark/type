(() => {
  'use strict';
  const unit='nh5-u6', lesson=TM.data.decks[unit], D=TM.draw;
  // Keep this lesson local to the page. Never overwrite the Arcade's saved selection.
  TM.deck.ids=()=>[unit];
  const menu=Kitchen.menu;
  const colors=['#26cfad','#ff7795'];
  const staff='店員', guest='お客さん', cook='料理';
  function ticket(dish,diff,polite){
    const {word,order,ja,price}=menu[dish];
    const sentence=t=>lesson.sentences.find(s=>s.t===t);
    const request=sentence(polite?"I'd like spaghetti, please.":"I'd like pizza.");
    const sample=polite?'spaghetti':'pizza';
    const rows=[
      [staff,sentence('What would you like?')],
      [guest,{t:request.t.replace(sample,order),ja:request.ja.replace(polite?'スパゲッティ':'ピザ',ja)}],
      [cook,TM.data.words[word]],
      [staff,sentence('Here you are.')],
      [guest,sentence('How much is it?')],
      [staff,sentence(price===500?"It's five hundred yen.":"It's eight hundred yen.")],
      [guest,sentence('Thank you.')]
    ];
    // Keep all four cooking prompts in the preparation phase.
    rows.forEach((row,phase)=>row.push(phase));
    rows.splice(2,0,[cook,TM.data.words.rice,2]);
    rows.splice(4,0,[cook,TM.data.words.sushi,2],[cook,TM.data.words.cut,2]);
    const steps=rows.map(([role,r,phase])=>{
      const t=r.t,first=t[0].toLowerCase();
      const item={...r,first,hint:r.ja,q:r.ja,kind:role===cook?'word':'sentence',words:t.split(' ').length,len:TM.typedLen(t)};
      return {role,phase,typer:new TM.Typer(item)};
    });
    const limit=steps.reduce((n,s)=>n+s.typer.item.len,0)*(diff==='turbo'?.72:1.55)*(TM.mode()==='ja2en'?1.65:1);
    return {prep:Kitchen.start(),steps,index:0,dish,price,age:0,since:0,limit,time:limit,...steps[0]};
  }
  function arrive(g,i){
    if(!g.menu.length)g.menu=TM.U.shuffle(menu.map((_,i)=>i));
    const order=ticket(g.menu.pop(),g.diff,g.serial++%2===1);
    g.jobs[i]=order;
    if(!g.jobs[g.focus])g.focus=i;
  }
  function depart(g,i,sold){
    const order=g.jobs[i];
    const x=i?1350:570;
    if(sold){
      g.sales++;g.quality+=order.prep.quality;
      g.cash+=order.price;
      g.fx.pop(x,510,'¥'+order.price,{size:80,color:TM.C.gold});
      g.fx.stars(x,550,20);
      TM.sfx.star(2);
    }else{
      g.lost++;
      g.missWord(order.typer.item);
      g.fx.pop(x,510,'またね…',{size:60,color:colors[1]});
    }
    g.jobs[i]=null;
    g.wait[i]={delay:3.8,away:0};
    if(g.sales>=g.goal || g.lost>=3){
      const win=g.sales>=g.goal;
      if(win)g.fx.confetti(960,380,100);
      g.end({win,targetMet:win&&!g.lost,title:win?'ごちそうさま！':'閉店です',
        sub:g.sales+' 人に 提供　 •　売上 ¥'+g.cash+'　 •　料理 '+Math.round(g.quality/Math.max(1,g.sales))+'点'});
    }else{
      if(!g.jobs[1-i])arrive(g,1-i);
      g.focus=1-i;
    }
  }
  function type(g,k){
    if(k==='1'||k==='2'){
      if(g.jobs[k-1] && g.focus!==k-1){g.jobs[g.focus].prep.last=null;g.jobs[g.focus].prep.lastGap=null;g.focus=k-1;TM.hint.manual=0;TM.hint.focus=g.jobs[g.focus].typer;TM.sfx.click()}
      return;
    }
    const a=g.jobs[g.focus];
    if(!a)return;
    if(/[.,?!]/.test(k))return;
    const r=a.typer.feed(k);
    g.keyResult(r);
    if(a.phase===2){
      Kitchen.input(a,r==='miss',g.playT,g.devBot?g.playT:performance.now()/1000);
      if(a.index===5 && r!=='miss')TM.sfx.pop();
    }
    if(r!=='done')return;
    g.wordDone(a.typer,g.focus?1310:610,675);
    if(!a.typer.errors){
      const other=g.jobs[1-g.focus];
      if(other)other.time=Math.min(other.limit,other.time+4);
    }
    if(a.index===a.steps.length-1){depart(g,g.focus,true);return}
    Object.assign(a,a.steps[++a.index]);
    a.since=0;
    if(a.phase===3){
      g.score.add(a.prep.quality*2);
      if(a.prep.quality>=80)g.fx.stars(960,460,16);
    }
  }
  function update(g,dt){
    if(!g.live)return;
    for(let i=0;i<2;i++){
      const a=g.jobs[i],w=g.wait[i];
      if(!a){
        w.away+=dt;
        if(w.away>=w.delay && g.sales+g.jobs.filter(Boolean).length<g.goal)arrive(g,i);
        continue;
      }
      a.age+=dt;a.since+=dt;
      a.typer.shake=Math.max(0,a.typer.shake-dt*3);
      if(g.diff!=='gentle' && a.age>1.6){
        a.time-=dt*(i===g.focus?1:.53);
        if(a.time<=0){depart(g,i,false);return}
      }
    }
  }
  function drawOrder(g,c,a,i){
    if(!a)return;
    const x=i?1625:295, on=i===g.focus, color=colors[i];
    c.save();
    c.translate(x,828);
    if(!on)c.scale(.88,.88);
    const rect=D.P.rr(-225,-102,450,204,40);
    c.fillStyle=on?color:'#fff7e5';c.fill(rect);
    c.strokeStyle=TM.C.ink;c.lineWidth=8;c.stroke(rect);
    D.pill(c,-205,-79,75,75,TM.C.ink);
    D.text(c,String(i+1),-168,-39,{size:53,color:'#fff'});
    D.text(c,menu[a.dish].ja+'  ¥'+a.price,38,-37,{size:menu[a.dish].ja.length>4?31:39});
    for(let j=0;j<a.steps.length;j++)D.pill(c,-188+j*385/a.steps.length,13,335/a.steps.length,16,j<a.index?TM.C.ink:j===a.index?'#ffc43c':'#ffffff99');
    D.pill(c,-190,48,380,24,TM.C.ink);
    const pct=a.time/a.limit;
    D.pill(c,-185,53,Math.max(14,370*pct),14,pct<.23?'#ff5050':'#a8ff71');
    c.restore();
  }
  function draw(g,c){
    shop(g,c);
    if(g.demo)return;
    g.jobs.forEach((a,i)=>drawOrder(g,c,a,i));
    const a=g.jobs[g.focus];
    if(!a)return;
    const color=colors[g.focus],x=960;
    if(a.phase===2||a.phase===3)Kitchen.hud(g,c,a);
    else {
    const actor=a.role===guest?(g.focus?1315:605):960;
    D.pill(c,actor-127,146,254,65,color,{stroke:TM.C.ink,lw:6});
    D.text(c,(g.focus+1)+'  '+a.role,actor,183,{size:38});
    }
    const width=D.chipSize(c,a.typer,65).w;
    D.chip(c,x,TM.settings.keyboard?716:818,a.typer,{size:65,scale:Math.min(1,792/width),accent:'#087b6d',locked:true,hint:false});
    if(!TM.settings.keyboard && TM.mode()!=='ja2en')D.text(c,a.typer.item.ja,x,933,{size:37,color:'#fff',outline:11});
    if(!TM.settings.keyboard)D.text(c,'1 ・ 2　注文を きりかえ',x,1020,{size:32,color:'#fff',outline:10});
  }
  // Do not grade time spent in the pause menu.
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape')for(const a of TM.current?.jobs||[]){
      if(a)a.prep.last=a.prep.lastGap=null;
    }
  });
  let shop;
  buildShop().then(render=>{
    shop=render;
    TM.game({
      // The framework returns to the title after font loading. Keep an early Start press.
      init(g){if(g.state==='countdown')queueMicrotask(g.restart)},
      id:'sushi-shift',name:'Sushi Shift',accent:'#ff705e',bg:'#edb87c',
      tagline:'おすし屋さんで 英語に チャレンジ！',
      howto:['店員と お客さん、両方の セリフを タイプ！','ご飯 → 具 → すし → カット！ 一定の リズムで 打とう。速くなくても だいじょうぶ！','ミスを すると 切り口が ずれるよ。料理は 100点満点で ボーナスは その２倍！','1・2 キーで 注文を 切りかえよう。ミスなしで もう一人の 待ち時間が のびるよ。','３人 帰ると 閉店。ゆっくり モードは 時間制限なし！'],
      music:TM.audio.song({bpm:112,roots:[43,38,40,36],chords:[[55,59,62],[54,57,62],[55,59,64],[55,60,64]],
        lead:[74,null,76,79,81,null,79,null,76,74,null,71,74,null,null,null,79,null,76,74,71,null,69,null,67,69,71,null,74,null,null,null],wave:'sine',drums:false}),
      reset(g){
        g.quality=g.serial=g.sales=g.cash=g.lost=g.focus=0;
        g.goal=g.diff==='gentle'?3:g.diff==='turbo'?6:4;
        g.jobs=[null,null];// Alternate maki and nigiri so short shifts always include both.
        const rolls=TM.U.shuffle([0,2,4]),nigiri=TM.U.shuffle([1,3,5]);
        g.menu=rolls.flatMap((id,i)=>[id,nigiri[i]]).reverse();
        g.wait=[{away:2,delay:0},{away:2,delay:12}];
        arrive(g,0);
        if(g.demo){arrive(g,1);g.jobs.forEach(a=>a.age=2)}
      },
      hud:g=>({progress:g.sales/g.goal,lives:g.diff==='gentle'?null:3-g.lost,maxLives:g.diff==='gentle'?0:3,
        right:g.sales+' / '+g.goal+' 人　¥'+g.cash}),
      nextKey:g=>g.jobs?.[g.focus]?.typer.nextReq(),
      onKey:type,update,draw
    });
    document.querySelector('.tm-deckbtn').disabled=true;
  }).catch(err=>{
    console.error(err);
    document.body.textContent='3D の読み込みに失敗しました。WebGL 2 を有効にして再読み込みしてください。';
  });
})();
