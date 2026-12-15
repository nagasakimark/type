(() => {
  'use strict';
  const unit='nh5-u6', D=TM.draw;
  // Keep this lesson local to the page. Never overwrite the Arcade's saved selection.
  TM.deck.ids=()=>[unit];
  const menu=Kitchen.menu;
  const colors=['#26cfad','#ff7795'];
  function ticket(dish,diff,serial,drink,dialogue){
    const {rows,...bill}=Service.make(dish,serial,drink,dialogue);
    const steps=rows.map(row=>{
      const {t,meaning:ja}=row;
      const item={t,ja,hint:ja,q:ja,first:t[0].toLowerCase(),kind:t.includes(' ')?'sentence':'word',
        words:t.split(' ').length,len:TM.typedLen(t)};
      if(row.kind==='count')item.q='おつりは？';
      return {...row,typer:new TM.Typer(item)};
    });
    const load=steps.reduce((n,s)=>n+s.typer.item.len,0);
    return {prep:Kitchen.start(),steps,index:0,dish,...bill,load,age:0,since:0,elapsed:0,...steps[0]};
  }
  function arrive(g,i){
    if(!g.menu.length)g.menu=Market.menu(g);
    const seat=g.issued++;
    const serial=[0,1,3][g.level]+seat%g.quota;
    const a=ticket(g.specials.shift()??g.menu.pop(),g.diff,serial,g.sides[serial],g.dialogues[serial]);
    a.vip=g.level===2&&seat%3===1;
    // Patience is measured in typing work, spent at the current adaptive rate.
    a.limit=(a.load+12)*(g.owned[2]?1.5:1)*(a.vip?.92:1)*(TM.mode()==='ja2en'?1.3:1);
    a.time=a.limit;
    g.jobs[i]=a;
    if(!g.jobs[g.focus])g.focus=i;
    if(a.vip&&!g.demo){TM.sfx.star(1);g.fx.pop(i?1410:510,390,'VIP ×2',{color:TM.C.gold,size:68})}
  }
  function depart(g,i,sold){
    const order=g.jobs[i],x=i?1350:570;
    if(sold){
      g.sales++;g.served++;g.quality+=order.prep.quality;
      g.cash+=order.paid-order.change;
      Market.earn(g,order.price);
      if(order.time>order.limit*.3){
        const tip=(order.vip?200:50)+(g.owned[2]?100:0);
        g.score.add(order.vip?500:100);
        Market.earn(g,tip);
        g.fx.pop(x,385,'TIP ¥'+tip,{size:51,color:'#67ffba'});
      }
      g.fx.pop(x,510,'¥'+order.price,{size:80,color:TM.C.gold});
      g.fx.stars(x,550,20);
      TM.sfx.star(2);
    }else{
      g.lost++;g.chain=0;
      g.adapt.fail();g.adapt.relief=.85;
      g.missWord(order.typer.item);
      g.fx.pop(x,510,'またね…',{size:60,color:colors[1]});
    }
    g.jobs[i]=null;
    g.wait[i]={delay:3.6,away:0};
    const clear=g.served===g.quota;
    if(g.lost>=3||clear&&g.level===2){
      const win=g.lost<3;
      if(win)g.fx.confetti(960,380,100);
      g.end({win,targetMet:win&&!g.lost,title:win?'全３ラウンド クリア！':'閉店です',
        sub:g.sales+' 人に 提供　 •　売上 ¥'+g.cash+'　 •　残高 ¥'+g.wallet});
    }else if(clear){
      Rounds.bonus(g);
    }else{
      if(!g.jobs[1-i])arrive(g,1-i);
      select(g,1-i);
    }
  }
  function select(g,i){
    for(const a of g.jobs)if(a)a.prep.last=a.prep.lastGap=null;
    g.focus=i;
    TM.hint.manual=0;TM.hint.focus=g.jobs[i].typer;
  }
  function enter(g){
    if(g.breakMode==='shop'){
      Rounds.begin(g,g.level+1);arrive(g,0);TM.sfx.star(2);
    }else Rounds.stopPour(g);
  }
  function type(g,k){
    if(g.breakMode==='belt'&&k==='-'&&g.lock){Rounds.feed(g,k);return}
    if(k==='+'||k==='='||k==='-'){
      Rounds.changeSpeed(g,k==='-'?-1:1);return;
    }
    if(g.pour)return;
    if(g.breakMode==='belt'){Rounds.feed(g,k);return}
    if(g.breakMode==='shop'){
      if(k==='0'&&g.devBot)enter(g);
      else if(/^[1-6]$/.test(k))Market.buy(g,Number(k)-1);
      return;
    }
    if(k==='1'||k==='2'){
      if(g.jobs[k-1]&&g.focus!==k-1){select(g,k-1);TM.sfx.click()}
      return;
    }
    const a=g.jobs[g.focus];
    if(!a||/[.,?!]/.test(k))return;
    g.banner=0;
    const r=a.typer.feed(k);
    g.keyResult(r);g.adapt.key(r!=='miss');
    if(r==='miss')g.chain=0;
    if(a.phase===2){
      Kitchen.input(a,r==='miss',g.playT,g.devBot?g.playT:performance.now()/1000);
      if(a.index===5&&r!=='miss')TM.sfx.pop();
    }
    if(r!=='done')return;
    const errors=a.typer.errors;
    g.adapt.word(a.typer.item.len,a.elapsed,errors,null,a.elapsed,a.time/a.limit);
    g.wordDone(a.typer,g.focus?1310:610,675,{bonus:a.vip?2:1});
    if(!errors){
      const pts=a.kind==='count'?50:0;
      if(pts){g.score.add(pts);g.fx.pop(960,320,'+'+pts,{size:52,color:TM.C.gold})}
      if(++g.chain===3){
        g.chain=0;g.freeze=6;TM.sfx.star(1);
        g.fx.pop(960,425,'FREEZE!',{size:70,color:'#8afaff'});
      }
    }
    if(a.index===a.steps.length-1){depart(g,g.focus,true);return}
    if(a.kind==='drink')g.pour={fill:0,target:.55+Math.random()*.29,drink:a.drink};
    Object.assign(a,a.steps[++a.index]);
    a.since=a.elapsed=0;
    if(a.phase===3){
      g.score.add(a.prep.quality*2);
      if(a.prep.quality>=80)g.fx.stars(960,460,16);
    }
  }
  function update(g,dt){
    if(!g.live)return;
    if(g.pour){Rounds.pourTick(g,dt);return}
    if(g.breakMode){Rounds.advance(g,dt);return}
    g.banner=Math.max(0,g.banner-dt);
    g.freeze=Math.max(0,g.freeze-dt);
    g.pace+=(g.adapt.demand-g.pace)*dt*1.5;
    const tick=dt*g.speed*g.rate;
    for(let i=0;i<2;i++){
      const a=g.jobs[i],w=g.wait[i];
      if(!a){
        w.away+=tick;
        if(w.away>=w.delay&&g.served+g.jobs.filter(Boolean).length<g.quota)arrive(g,i);
        continue;
      }
      a.age+=dt*g.speed;a.since+=dt;
      if(g.focus===i)a.elapsed+=dt;
      a.typer.shake=Math.max(0,a.typer.shake-dt*3);
      const covered=(g.owned[0]&&g.jobs[g.focus]?.phase===2)||(g.owned[1]&&g.focus!==i);
      if(a.age>1.6&&!g.freeze&&!covered){
        const demand=Math.max(.3,g.pace);
        a.time-=tick*demand*(i===g.focus?1:a.vip?.82:.46);
        if(a.time<=0){
          if(g.diff==='gentle'){a.time=0;continue}
          depart(g,i,false);return;
        }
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
    c.fillStyle=a.vip?'#ffd65f':on?color:'#fff7e5';c.fill(rect);
    c.strokeStyle=on?'#30234a':TM.C.ink;c.lineWidth=8;c.stroke(rect);
    D.pill(c,-205,-79,75,75,TM.C.ink);
    D.text(c,String(i+1),-168,-39,{size:53,color:'#fff'});
    D.text(c,menu[a.dish].ja+'  ¥'+a.price,38,-37,{size:menu[a.dish].ja.length>4?31:39});
    if(a.drink||a.vip){
      D.pill(c,-150,-155,300,59,TM.C.ink,{stroke:TM.C.ink,lw:4});
      D.text(c,(a.vip?'★ VIP ×2  ':'')+(a.drink?a.drink.ja+' +¥'+a.drink.price:''),0,-123,{size:a.vip?27:32,color:a.vip?TM.C.gold:'#fff'});
    }
    for(let j=0;j<a.steps.length;j++)D.pill(c,-188+j*385/a.steps.length,13,335/a.steps.length,16,j<a.index?TM.C.ink:j===a.index?'#ffc43c':'#ffffff99');
    D.pill(c,-190,48,380,24,TM.C.ink);
    const pct=a.time/a.limit;
    D.pill(c,-185,53,Math.max(14,370*pct),14,pct<.23?'#ff5050':'#a8ff71');
    c.restore();
  }
  function draw(g,c){
    shop(g,c);
    if(g.demo)return;
    Rounds.draw(g,c);
    if(g.breakMode||g.pour)return;
    g.jobs.forEach((a,i)=>drawOrder(g,c,a,i));
    const a=g.jobs[g.focus];
    if(!a)return;
    const color=a.vip?'#ffd65f':colors[g.focus],x=960;
    if(a.phase===2||a.phase===3)Kitchen.hud(g,c,a);
    else {
      const actor=a.role==='お客さん'?(g.focus?1315:605):960;
      D.pill(c,actor-127,146,254,65,color,{stroke:TM.C.ink,lw:6});
      D.text(c,(g.focus+1)+'  '+a.role,actor,183,{size:38});
    }
    const choosing=Service.draw(g,c,a);
    if(choosing)return;
    const width=D.chipSize(c,a.typer,65).w;
    D.chip(c,x,TM.settings.keyboard?742:818,a.typer,{size:65,scale:Math.min(1,792/width),accent:'#087b6d',locked:true,hint:false});
    if(!TM.settings.keyboard && TM.mode()!=='ja2en')D.text(c,a.typer.item.ja,x,933,{size:37,color:'#fff',outline:11});
    if(!TM.settings.keyboard)D.text(c,(g.owned[0]&&a.phase===2?'助手が お手伝い中　':g.owned[1]?'接客中　':'')+(g.level?'1 ・ 2　注文を きりかえ':'３回連続ノーミスで ６秒ストップ'),x,1020,{size:32,color:'#fff',outline:10});
  }
  // Do not grade time spent in the pause menu.
  window.addEventListener('keydown',e=>{
    if(['ArrowDown','ArrowUp'].includes(e.key)&&TM.current?.state==='play'&&!TM.ui.isModalOpen()){
      e.preventDefault();
      if(!e.repeat)Rounds.changeSpeed(TM.current,e.key==='ArrowUp'?1:-1);
    }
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
      howto:['店員と お客さんの セリフを 全部 タイプ！ おつりは 金額を 英語で 打とう。','朝・昼・夜の３ラウンド。1 と 2 で 注文を 切りかえ。ドリンクは 緑の わくで Enter！','↑ ↓ で スピード調整。ミスなし３回で ６秒間 待ち時間が 止まるよ。','回転ずしは ローマ字で！ お金を ためて 1 ～ 6 で お買い物。Enter で 次の営業へ。','３人 帰ると 閉店。ゆっくり モードは お客さんが 帰らないよ。'],
      music:TM.audio.song({bpm:112,roots:[43,38,40,36],chords:[[55,59,62],[54,57,62],[55,59,64],[55,60,64]],
        lead:[74,null,76,79,81,null,79,null,76,74,null,71,74,null,null,null,79,null,76,74,71,null,69,null,67,69,71,null,74,null,null,null],wave:'sine',drums:false}),
      reset(g){
        g.quality=g.sales=g.cash=g.lost=0;
        Market.reset(g);
        g.adapt=new TM.Adapt(g.diff,{game:'sushi-shift'});
        g.speed=1;g.gear=2;
        g.sides=Service.shift();
        g.dialogues=[...TM.U.shuffle([0,1,2]),...TM.U.shuffle([3,4,5])];
        g.menu=Market.menu(g);
        Rounds.begin(g,0);
        arrive(g,0);
        if(g.demo){arrive(g,1);g.jobs.forEach(a=>a.age=2)}
      },
      hud:g=>({progress:g.sales/6,lives:g.diff==='gentle'?null:3-g.lost,maxLives:g.diff==='gentle'?0:3,
        right:g.sales+' / 6 人　¥'+g.wallet}),
      nextKey:Rounds.next,
      onEnter:enter,onKey:type,update,draw
    });
    document.querySelector('.tm-deckbtn').disabled=true;
  }).catch(err=>{
    console.error(err);
    document.body.textContent='3D の読み込みに失敗しました。WebGL 2 を有効にして再読み込みしてください。';
  });
})();
