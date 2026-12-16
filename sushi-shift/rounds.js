// Three services with a conveyor challenge and a restaurant shop between them.
const Rounds=(()=>{
  const pace=[.78,1,1.18];
  const speeds=[.5,.75,1,1.25,1.5,2];
  function changeSpeed(g,n){
    g.gear=Math.max(0,Math.min(speeds.length-1,g.gear+n));
    g.speed=speeds[g.gear];
    TM.sfx.click();
  }
  function newDay(g){
    g.day++;
    g.daySales=g.sales;g.dayCash=g.cash;g.dayQuality=g.quality;g.lost=0;g.critic=null;
    g.feature=Market.feature(g);
    g.menu=Market.menu(g).filter(id=>id!==g.feature);
    g.sides=[];g.dialogues=[];
    for(let i=0;i<3;i++){
      g.sides.push(...Service.shift());
      g.dialogues.push(...TM.U.shuffle([0,1,2]),...TM.U.shuffle([3,4,5]));
    }
  }
  function begin(g,level){
    if(level===0)newDay(g);
    g.level=level;g.startCash=g.cash;
    const growth=Math.min(9,g.day-1);
    g.rate=pace[level]*(1+.04*growth);
    g.quota=Story.quota(g.day,level);
    g.served=g.issued=0;
    g.jobs=[null,null];g.focus=0;
    g.wait=[{away:2,delay:0},{away:2,delay:level===2?4:7}];
    g.pour=null;g.opening=g.demo?0:2.5;g.breakMode='';g.freeze=0;g.chain=0;
    g.belt=[];g.lock=null;g.pace=g.adapt.demand;
    TM.hint.reset();
  }
  function bonus(g){
    g.breakMode='close';g.intermission=g.level===2?3.4:1.85;TM.hint.reset();
    if(g.level===2)Story.save(g);
  }
  const feed=Belt.feed;
  function advance(g,dt){
    if(g.breakMode==='close'){
      g.intermission-=dt;
      g.wait.forEach(w=>w.away+=dt);
      if(g.intermission<=0){
        if(g.level===0)Day.washStart(g);else if(g.level===1)Belt.start(g);else g.breakMode='shop';
      }
    }else if(g.breakMode==='wash')Day.washTick(g,dt);
    else if(g.breakMode==='belt')Belt.advance(g,dt);
    else g.shopTime=Math.max(0,g.shopTime-dt);
  }
  function next(g){
    if(Story.is(g))return g.breakMode==='resume'&&g.devBot?'1':null;
    if(g.pour||g.opening>0||g.breakMode==='close')return null;
    if(g.breakMode==='wash')return g.platesToWash[g.cleaned]?.nextReq();
    if(g.breakMode==='shop')return g.devBot?(g.level===2?'0':'8'):null;
    if(g.breakMode==='belt')return Belt.next(g);
    const a=g.jobs[g.focus];return a?.age>=1.95?a.typer.nextReq():null;
  }
  function stopPour(g){
    const p=g.pour;
    if(!p||p.done)return;
    p.done=true;p.hold=1.1;
    p.hit=Math.abs(p.fill-p.target)<=.11;
    if(p.hit){
      g.score.add(250);TM.sfx.star(2);g.fx.stars(960,440,14);
    }else{
      p.level=p.fill<p.target?'少なすぎ…':'多すぎ…';
      Story.annoy(g,g.jobs[g.focus],.2,true);TM.sfx.miss();
    }
  }
  function pourTick(g,dt){
    const p=g.pour,guest=g.jobs[g.focus];
    if(guest&&!p.done)guest.hurt=0;
    if(p.done){
      p.hold-=dt;
      if(p.hold<=0)g.pour=null;
      return;
    }
    p.fill=Math.min(1,p.fill+dt*g.speed/(g.level===1?4.3:3.5));
    if(p.fill===1)stopPour(g);
  }
  function draw(g,c){
    const waiting=g.opening>0||g.pour||g.breakMode==='close'||(!g.breakMode&&g.jobs[g.focus]?.age<1.95);
    document.body.classList.toggle('waiting',!!waiting);
    document.body.classList.toggle('shopping',g.breakMode==='shop'||Story.is(g));
    document.body.classList.toggle('conveyor',g.breakMode==='belt');
    if(g.demo||g.state==='countdown')return;
    if(Story.is(g)){Story.draw(g,c);return}
    if(g.pour){drawPour(g,c);return}
    if(g.opening>0){Day.opening(g,c);return}
    const v=g.vw();
    if(g.breakMode==='wash')Day.wash(g,c);
    else if(g.breakMode==='belt')Belt.draw(g,c);
    else if(g.breakMode==='shop'){
      c.fillStyle='rgba(22,17,46,.87)';c.fillRect(v.x,v.y,v.w,v.h);
      Market.draw(g,c);
    }else if(g.breakMode==='close'){
      c.fillStyle='#14122d9c';c.fillRect(v.x,v.y,v.w,v.h);
      TM.draw.text(c,g.level===2?'Day '+g.day+' complete!':g.level?'Lunch complete!':'Morning complete!',960,456,{size:100,color:'#ffdd79',outline:12});
      TM.draw.text(c,(g.level===2?g.sales-g.daySales:g.quota)+' 人に 提供   •   売上  ¥'+(g.cash-(g.level===2?g.dayCash:g.startCash)),960,588,{size:51,color:'#fff',outline:8});
      if(g.level===2&&g.day<Story.LAST)TM.draw.text(c,'ランクアップ！   '+Story.rank(g.day)+'  →  '+Story.rank(g.day+1),960,712,{size:66,color:'#74f0cd',outline:11});
    }else Day.bar(g,c);
  }
  return {stopPour,pourTick,begin,bonus,advance,next,feed,draw,changeSpeed};
})();
