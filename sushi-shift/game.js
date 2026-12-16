(() => {
  'use strict';
  const unit='nh5-u6', D=TM.draw;
  // Keep this lesson local to the page. Never overwrite the Arcade's saved selection.
  TM.deck.ids=()=>[unit];
  const menu=Kitchen.menu;

  function ticket(dish,diff,serial,drink,dialogue,made){
    const {rows,...bill}=made||Service.make(dish,serial,drink,dialogue);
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
    const serial=g.sales-g.daySales+g.jobs.filter(Boolean).length;
    const featured=seat===0&&(g.level===0||g.level===2&&g.day>1);
    const dish=featured?g.feature:g.specials.shift()??
      (g.day>1&&g.level===1&&seat===0&&g.feature!==12?12:
       g.day>1&&g.level===2&&seat===g.quota-1&&g.feature!==13?13:g.menu.pop());
    const dialogue=g.dialogues[serial];
    const a=ticket(dish,g.diff,serial,g.sides[serial],dialogue===4&&g.level!==2?2:dialogue);
    a.featured=dish===g.feature;
    a.vip=g.day>=4?g.level>0&&seat%2===1:g.level===2&&seat%3===1;
    // Patience is measured in typing work, spent at the current adaptive rate.
    a.limit=(a.load+12)*(g.owned[2]?1.5+.2*(g.ranks[2]-1):1)*(a.vip?.92:1)*(TM.mode()==='ja2en'?1.3:1);
    a.time=a.limit;
    g.jobs[i]=a;
    if(!g.jobs[g.focus])g.focus=i;
    if(a.vip&&!g.demo){TM.sfx.star(1);g.fx.pop(i?1410:510,390,'VIP ×2',{color:TM.C.gold,size:68})}
  }
  function serveCritic(g,seated){
    const {dish,bill}=Story.course(g),a=ticket(dish,g.diff,0,null,0,bill);
    a.critic=true;a.age=seated?1.6:0;
    a.limit=a.time=(a.load+14)*(g.owned[2]?1.5+.2*(g.ranks[2]-1):1)*(TM.mode()==='ja2en'?1.3:1);
    g.jobs[0]=a;g.focus=0;TM.hint.manual=0;TM.hint.focus=a.typer;
  }
  function depart(g,i,sold){
    const order=g.jobs[i],x=i?1350:570;
    if(sold){
      if(!g.tried.includes(order.dish))g.tried.push(order.dish);
      g.sales++;g.served++;g.quality+=order.prep.quality;
      g.cash+=order.paid-order.change;
      Market.earn(g,order.price+(order.featured?100:0));
      if(order.featured)g.fx.pop(x,255,'★ +¥100',{size:55,color:TM.C.gold});
      if(order.time>order.limit*.3){
        const tip=(order.vip?200:50)+(g.owned[2]?100:0)+100*Math.max(0,g.ranks[1]-1);
        g.score.add(order.vip?500:100);
        Market.earn(g,tip);
        g.fx.pop(x,385,'TIP ¥'+tip,{size:51,color:'#67ffba'});
      }
      g.fx.pop(x,510,'¥'+order.price,{size:80,color:TM.C.gold});
      g.fx.stars(x,550,20);
      TM.sfx.star(2);
    }else{
      g.lost++;g.totalLost++;g.chain=0;
      g.adapt.fail();g.adapt.relief=.85;
      g.missWord(order.typer.item);
      g.fx.pop(x,510,'またね…',{size:60,color:'#ff878e'});
    }
    if(g.critic){
      // The critic stays seated. A missed course is ordered again.
      if(g.lost>=3){Story.retry(g);return}
      if(sold)g.critic.course++;
      if(g.critic.course===3)Story.ending(g);else serveCritic(g,true);
      return;
    }
    g.jobs[i]=null;
    g.wait[i]={delay:3.6,away:0};
    const clear=g.served===g.quota;
    if(g.lost>=3){
      Story.retry(g);
    }else if(clear){
      if(g.level===2&&g.day===Story.LAST){Story.callCritic(g);return}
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
  function finish(g){
    Story.save(g);
    g.end({win:g.day>Story.LAST,saved:true,targetMet:!g.totalLost,title:'Day '+g.day+' クリア！ セーブしたよ',
      sub:g.sales+' 人に 提供　 •　売上 ¥'+g.cash+'　 •　残高 ¥'+g.wallet});
  }
  function enter(g){
    if(Story.is(g)){if(Story.enter(g))openDay(g);return}
    if(g.breakMode==='shop'){
      if(g.level===2)Story.save(g);
      Rounds.begin(g,(g.level+1)%3);arrive(g,0);TM.sfx.star(2);
    }else Rounds.stopPour(g);
  }
  function openDay(g){
    Rounds.begin(g,0);arrive(g,0);TM.sfx.star(2);
  }
  function type(g,k){
    if(Story.is(g)){
      if(g.breakMode==='resume'&&Story.choose(g,k))openDay(g);
      return;
    }
    if(k==='+'||k==='='||k==='-'){
      Rounds.changeSpeed(g,k==='-'?-1:1);return;
    }
    if(g.pour||g.opening>0||g.breakMode==='close')return;
    if(g.breakMode==='wash'){Day.washKey(g,k);return}
    if(g.breakMode==='belt'){Rounds.feed(g,k);return}
    if(g.breakMode==='shop'){
      if(k==='0'&&g.level===2)finish(g);
      else if(k==='8'&&g.devBot)enter(g);
      else if(/^[1-7]$/.test(k)){Market.buy(g,Number(k)-1);if(g.level===2)Story.save(g)}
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
    if(r==='miss'){g.chain=0;Story.annoy(g,a,.05)}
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
        g.chain=0;g.freeze=6+2*Math.max(0,g.ranks[0]-1);TM.sfx.star(1);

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
    if(Story.is(g)){Story.tick(g,dt,()=>serveCritic(g,false));return}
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
        if(!g.critic&&Story.pair(g)&&w.away>=w.delay&&g.served+g.jobs.filter(Boolean).length<g.quota)arrive(g,i);
        continue;
      }
      a.age+=dt*g.speed;a.since+=dt;a.hurt=Math.max(0,(a.hurt||0)-dt*1.6);
      if(g.focus===i&&a.age>=1.95)a.elapsed+=dt;
      a.typer.shake=Math.max(0,a.typer.shake-dt*3);
      const covered=(g.owned[0]&&g.jobs[g.focus]?.phase===2)||(g.owned[1]&&g.focus!==i);
      a.held=!!g.freeze||covered;
      if(a.age>=1.95&&!a.held){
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
      id:'sushi-shift',ownWords:true,name:'Sushi Boss',accent:'#ff705e',bg:'#edb87c',
      tagline:'おすし屋さんで 英語に チャレンジ！',
      howto:['店員と お客さんの セリフを 全部 タイプ！ おつりは 金額を 英語で 打とう。','朝・昼・夜の３ラウンド。1 と 2 で 注文を 切りかえ。ドリンクは 緑の わくで Enter！','↑ ↓ で スピード調整。ミスなし３回で ６秒間 待ち時間が 止まるよ。','回転ずしは 英語で！ 1 ～ 7 で 買い物。夜のあと Enter で 翌日、0 で セーブして 終了。','Day 5 の 夜に 来る フード評論家に ３品 出せたら すしボス！','顔と バーは お客さんの きげん。ミスや ドリンクの 失敗で 下がるよ。１日に３人 帰ると その日を やりなおし。ゆっくり モードは お客さんが 帰らないよ。'],
      music:TM.audio.song({bpm:112,roots:[43,38,40,36],chords:[[55,59,62],[54,57,62],[55,59,64],[55,60,64]],
        lead:[74,null,76,79,81,null,79,null,76,74,null,71,74,null,null,null,79,null,76,74,71,null,69,null,67,69,71,null,74,null,null,null],wave:'sine',drums:false}),
      reset(g){
        g.quality=g.sales=g.cash=g.lost=0;
        Market.reset(g);
        g.adapt=new TM.Adapt(g.diff,{game:'sushi-shift'});
        g.speed=1;g.gear=2;
        g.day=g.totalLost=0;g.critic=null;g.tried=[];
        Rounds.begin(g,0);
        arrive(g,0);
        if(g.demo){arrive(g,1);g.jobs.forEach(a=>a.age=2)}
        Story.open(g);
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
