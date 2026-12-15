(() => {
  'use strict';
  const unit='nh5-u6', D=TM.draw;
  // Keep this lesson local to the page. Never overwrite the Arcade's saved selection.
  TM.deck.ids=()=>[unit];
  const menu=Kitchen.menu;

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
    // Give the noodle and dessert courses reserved seats. A fresh unlock
    // takes priority if there are no more open seats after this one.
    const reserved=serial===1||serial===5;
    const dish=reserved&&g.specials.length<6-g.sales-g.jobs.filter(Boolean).length?(serial===1?12:13):
      g.specials.shift()??g.menu.pop();
    const a=ticket(dish,g.diff,serial,g.sides[serial],g.dialogues[serial]);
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
    if(g.pour||g.opening>0||g.breakMode==='close')return;
    if(g.breakMode==='wash'){Day.washKey(g,k);return}
    if(g.breakMode==='belt'){Rounds.feed(g,k);return}
    if(g.breakMode==='shop'){
      if(k==='0'&&g.devBot)enter(g);
      else if(/^[1-7]$/.test(k))Market.buy(g,Number(k)-1);
      return;
    }
    if(k==='1'||k==='2'){
      if(g.jobs[k-1]&&g.focus!==k-1){select(g,k-1);TM.sfx.click()}
      return;
    }
    const a=g.jobs[g.focus];
    if(!a||a.age<1.95||/[.,?!]/.test(k))return;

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
    g.wordDone(a.typer,null,null,{bonus:a.vip?2:1});
    if(!errors){
      const pts=a.kind==='count'?50:0;
      if(pts){g.score.add(pts);g.fx.pop(960,320,'+'+pts,{size:52,color:TM.C.gold})}
      if(++g.chain===3){
        g.chain=0;g.freeze=6;TM.sfx.star(1);

      }
    }
    if(a.index===a.steps.length-1){depart(g,g.focus,true);return}
    if(a.kind==='drink')g.pour={fill:0,target:.55+Math.random()*.29,drink:a.drink};
    Object.assign(a,a.steps[++a.index]);
    a.since=a.elapsed=0;
    if(a.phase===3){
      g.score.add(a.prep.quality*2);
      g.fx.pop(960,320,a.prep.quality+' / 100',{size:54,color:TM.C.gold});
      if(a.prep.quality>=80)g.fx.stars(960,460,12);
    }
  }
  function update(g,dt){
    if(!g.live)return;
    if(g.pour){Rounds.pourTick(g,dt);return}
    if(g.breakMode){Rounds.advance(g,dt);return}
    if(g.opening>0){
      g.opening=Math.max(0,g.opening-dt);
      // Hold the wide shot, then let the first guest walk up during the title.
      if(g.opening<1.2)g.jobs[0].age+=dt*g.speed;
      return;
    }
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
      if(g.focus===i&&a.age>=1.95)a.elapsed+=dt;
      a.typer.shake=Math.max(0,a.typer.shake-dt*3);
      const covered=(g.owned[0]&&g.jobs[g.focus]?.phase===2)||(g.owned[1]&&g.focus!==i);
      if(a.age>=1.95&&!g.freeze&&!covered){
        const demand=Math.max(.3,g.pace);
        a.time-=tick*demand*(i===g.focus?1:a.vip?.82:.46);
        if(a.time<=0){
          if(g.diff==='gentle'){a.time=0;continue}
          depart(g,i,false);return;
        }
      }
    }
  }
  function draw(g,c){
    shop(g,c);
    Rounds.draw(g,c);
    if(g.demo||g.state==='countdown'||g.opening>0||g.breakMode||g.pour)return;
    const a=g.jobs[g.focus];
    if(!a||a.age<1.95)return;
    if(!Service.draw(g,c,a))Day.prompt(g,c,a);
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
      howto:['店員と お客さんの セリフを 全部 タイプ！ おつりは 金額を 英語で 打とう。','朝・昼・夜の３ラウンド。1 と 2 で 注文を 切りかえ。ドリンクは 緑の わくで Enter！','↑ ↓ で スピード調整。ミスなし３回で ６秒間 待ち時間が 止まるよ。','回転ずしは ローマ字で！ お金を ためて 1 ～ 7 で お買い物。Enter で 次の営業へ。','３人 帰ると 閉店。ゆっくり モードは お客さんが 帰らないよ。'],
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

      nextKey:Rounds.next,
      onEnter:enter,onKey:type,update,draw
    });
    document.querySelector('.tm-deckbtn').disabled=true;
  }).catch(err=>{
    console.error(err);
    document.body.textContent='3D の読み込みに失敗しました。WebGL 2 を有効にして再読み込みしてください。';
  });
})();
