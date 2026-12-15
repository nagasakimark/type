// Three services with a conveyor challenge and a restaurant shop between them.
const Rounds=(()=>{
  const D=TM.draw,ink=TM.C.ink,gold='#ffce49',mint='#54dfbc';
  const stages=[
    ['Morning','朝の仕込み','最初の お客さんに おすしを 作ろう！',1,.78],
    ['Lunch','ランチ','２つの 注文と ドリンク！  1・2 で 切りかえ',2,1],
    ['Dinner','夜の営業','VIP は 得点２倍！ 金色の 注文を 先に 出そう',3,1.18]
  ];
  const speeds=[.5,.75,1,1.25,1.5,2];
  function changeSpeed(g,n){
    g.gear=Math.max(0,Math.min(speeds.length-1,g.gear+n));
    g.speed=speeds[g.gear];
    TM.sfx.click();
  }
  function begin(g,level){
    g.level=level;
    const stage=stages[level];
    g.rate=stage[4];g.quota=stage[3];g.served=g.issued=0;
    g.jobs=[null,null];g.focus=0;
    g.wait=[{away:2,delay:0},{away:2,delay:level===2?4:7}];
    g.pour=null;g.banner=3.2;g.breakMode='';g.freeze=0;g.chain=0;
    g.belt=[];g.lock=null;g.pace=g.adapt.demand;
    TM.hint.reset();
  }
  const bonus=Belt.start,feed=Belt.feed;
  function advance(g,dt){
    if(g.breakMode==='belt')Belt.advance(g,dt);
    else g.shopTime=Math.max(0,g.shopTime-dt);
  }
  function next(g){
    if(g.pour)return null;
    if(g.breakMode==='shop')return g.devBot?'0':null;
    if(g.breakMode==='belt')return Belt.next(g);
    return g.jobs[g.focus]?.typer.nextReq();
  }
  function label(c,t,x,y,size,color='#fff'){
    D.text(c,t,x,y,{size,color});
  }
  function pill(c,x,y,w,h,color=ink){
    D.pill(c,x-w/2,y-h/2,w,h,color,{stroke:ink,lw:5});
  }
  function stopPour(g){
    const p=g.pour;
    if(!p||p.done)return;
    p.done=true;p.hold=.85;
    p.hit=Math.abs(p.fill-p.target)<=.11;
    if(p.hit){
      g.score.add(250);TM.sfx.star(2);g.fx.stars(960,440,14);
    }else TM.sfx.pop();
  }
  function pourTick(g,dt){
    const p=g.pour;
    if(p.done){
      p.hold-=dt;
      if(p.hold<=0)g.pour=null;
      return;
    }
    p.fill=Math.min(1,p.fill+dt*g.speed/(g.level===1?4.3:3.5));
    if(p.fill===1)stopPour(g);
  }
  function glass(g,c){
    const p=g.pour,x=960,bottom=730;
    c.fillStyle='#201937bd';c.fillRect(0,0,1920,1080);
    label(c,p.drink.ja+'  •  '+p.drink.word,960,220,65);
    const cup=D.P.rr(x-155,301,310,440,46);
    c.fillStyle='#e7eeff';c.fill(cup);
    c.save();c.clip(cup);
    c.fillStyle='#'+p.drink.color.toString(16).padStart(6,'0');
    c.fillRect(x-155,bottom-421*p.fill,310,450);
    if(!p.done)c.fillRect(x-19,301,38,439);
    c.fillStyle='#ffffff80';c.fillRect(x-120,335,23,365);c.restore();
    c.lineWidth=12;c.strokeStyle=ink;c.stroke(cup);
    const y=bottom-421*p.target;
    c.strokeStyle='#05bc8f';c.lineWidth=10;
    c.strokeRect(x-169,y-46,338,92);
    label(c,'▶',750,y,52,mint);label(c,'◀',1170,y,52,mint);
    pill(c,960,827,950,100);
    label(c,p.done?(p.hit?'Perfect!   +250':'ドリンク 完成！'):'緑の わくで  Enter  を押そう！',960,834,53,p.hit?gold:'#fff');
  }
  function draw(g,c){
    document.body.classList.toggle('shopping',g.breakMode==='shop');
    document.body.classList.toggle('conveyor',g.breakMode==='belt');
    if(g.demo)return;
    if(g.pour){glass(g,c);return}
    const stage=stages[g.level];
    const v=g.vw();
    if(g.breakMode){
      if(g.breakMode==='belt')Belt.draw(g,c);
      else{
        c.fillStyle='rgba(22,17,46,.87)';c.fillRect(v.x,v.y,v.w,v.h);
        Market.draw(g,c);
      }
    }else{
      pill(c,294,179,450,66);
      label(c,'R'+(g.level+1)+'   '+stage[0]+'   '+g.served+'/'+g.quota,294,183,39,gold);
      const cooking=g.jobs[g.focus]?.phase===2;
      const speedY=cooking?344:258;
      pill(c,1660,speedY,390,57);
      label(c,'↓  '+g.speed+'×  ↑   スピード',1660,speedY+3,32);
      if(g.banner>0){
        c.save();c.globalAlpha=Math.min(1,g.banner*2);
        pill(c,960,375,1190,105);
        label(c,stage[2],960,380,46,mint);c.restore();
      }
      if(g.freeze>0||g.chain){
        const streakY=cooking?344:253;
        pill(c,288,streakY,362,52);
        label(c,g.freeze>0?'FREEZE   '+Math.ceil(g.freeze)+' s':'コンボ  '+g.chain+' / 3',288,streakY+3,32,mint);
      }
    }
  }
  return {stopPour,pourTick,begin,bonus,advance,next,feed,draw,changeSpeed};
})();
