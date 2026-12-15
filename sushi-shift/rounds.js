// Three services with a conveyor challenge and a choice of perk between them.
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
  function bonus(g){
    g.breakMode='belt';g.caught=0;g.lock=null;
    g.beltTime=0;
    g.crossing=TM.U.clamp(10/g.adapt.demand,5,16)*(TM.mode()==='ja2en'?1.3:1);
    const words=TM.U.shuffle(g.level?['salmon','rice','egg','tuna','cucumber']:['sushi','ramen','egg','cucumber']);
    g.belt=words.map((word,i)=>{
      const w=TM.data.words[word];
      return {x:2200,start:i*.29,word,typer:new TM.Typer({...w,kind:'word',hint:w.ja,q:w.ja,first:word[0],len:word.length,words:1})};
    });
    TM.hint.reset();TM.sfx.star(2);
  }
  function advance(g,dt){
    if(g.breakMode!=='belt')return;
    g.beltTime+=dt*g.speed/g.crossing;
    for(const plate of g.belt){
      plate.x=1700-1640*(g.beltTime-plate.start);
      plate.typer.shake=Math.max(0,plate.typer.shake-3*dt);
      if(plate.x<115&&plate===g.lock)g.lock=null;
    }
    g.belt=g.belt.filter(p=>p.x>=115);
    if(!g.belt.length){
      g.breakMode='upgrade';
      TM.sfx.star(1);TM.hint.reset();
    }
  }
  function next(g){
    if(g.pour)return null;
    if(g.breakMode==='upgrade')return g.devBot?'1':null;
    if(g.breakMode==='belt')return (g.lock||g.belt.find(p=>p.x<=1700))?.typer.nextReq();
    return g.jobs[g.focus]?.typer.nextReq();
  }
  function feed(g,k){
    const p=g.lock||g.belt.find(p=>p.x<=1700&&p.typer.wouldAccept(k));
    if(!p)return;
    g.lock=p;
    const r=p.typer.feed(k);g.keyResult(r);
    if(r==='done'){
      g.wordDone(p.typer,p.x,620,{bonus:2});
      g.score.add(100);g.caught++;g.lock=null;
      g.fx.stars(p.x,540,12);
      g.belt=g.belt.filter(a=>a!==p);
    }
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
    if(g.demo)return;
    if(g.pour){glass(g,c);return}
    const stage=stages[g.level];
    const v=g.vw();
    if(g.breakMode){
      c.fillStyle='rgba(28,21,53,.72)';c.fillRect(v.x,v.y,v.w,v.h);
      if(g.breakMode==='belt'){
        label(c,'↓  '+g.speed+'×  ↑',1660,266,37,gold);
        label(c,'ROUND '+(g.level+1)+' CLEAR!',960,193,82,gold);
        label(c,'回転ずしボーナス！  流れる ことばを タイプ',960,295,49);
        c.fillStyle='#382e4d';c.fillRect(v.x,355,v.w,340);
        for(let i=-1;i<18;i++){
          const x=i*130-(g.beltTime*1640)%130;
          c.fillStyle='#706580';c.fill(D.P.rr(x,374,122,302,12));
        }
        for(const p of g.belt){
          if(p.x>1700)continue;
          const x=p.x;
          c.beginPath();c.ellipse(x,502,168,89,0,0,2*Math.PI);
          c.fillStyle=p===g.lock?gold:mint;c.fill();c.lineWidth=7;c.strokeStyle=ink;c.stroke();
          c.beginPath();c.ellipse(x,488,138,61,0,0,2*Math.PI);c.fillStyle='#fff8e9';c.fill();
          c.drawImage(g.plates[p.word],x-104,365,208,208);
          const size=Math.min(47,47*310/D.chipSize(c,p.typer,47).w);
          D.chip(c,x,610,p.typer,{size,accent:'#087b6d'});
        }
        label(c,'★ '+g.caught+'  ×  100 pt',960,732,53,gold);
      }else{
        const upcoming=stages[g.level+1];
        label(c,'ROUND '+(g.level+2)+'   '+upcoming[0],960,210,85,gold);
        label(c,upcoming[2],960,314,47);
        label(c,'次の ラウンドの パワーアップを 選ぼう！',960,422,44);
        for(const i of [0,1]){
          const x=585+750*i;
          c.fillStyle=i?gold:mint;c.fill(D.P.rr(x-340,485,680,240,46));
          label(c,i?'2   Bonus tips':'1   Extra time',x,566,57,ink);
          label(c,i?'ノーミスで +100 点':'待ち時間が 50% アップ',x,659,38,ink);
        }
        label(c,'1  または  2  キーで スタート',960,770,39);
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
