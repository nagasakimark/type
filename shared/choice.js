// Shared drawing and deck controls. Each scene owns its targets, clock and win condition.
TM.field = function(game){
  const ink='#362740', cream='#fff5d8', X=i=>410+550*i;
  let c;
  function paint(f,s,w){
    if(f){c.fillStyle=f;c.fill()}
    if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}
  }
  function box(x,y,w,h,r,f,s=ink,l=7){
    c.beginPath();c.roundRect(x,y,w,h,r);paint(f,s,l)
  }
  function oval(x,y,w,h,f,s=ink,l=7){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);paint(f,s,l)
  }
  function poly(a,f,s=ink,l=7){
    c.beginPath();c.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    if(f)c.closePath();paint(f,s,l)
  }
  function at(x,y,k,fn,r=0){
    c.save();c.translate(x,y);c.rotate(r);c.scale(k,k);fn();c.restore()
  }
  function label(t,x,y,z,f=ink,w=500){
    c.font=/[^\x00-\x7f]/.test(t)?TM.draw.FONT_JA(z):TM.draw.FONT_DISPLAY(z);c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=f;c.fillText(t,x,y,w)
  }
  function star(x,y,k,f='#ffe780'){
    at(x,y,k,()=>poly([0,-30,7,-7,23,0,7,7,0,30,-7,7,-23,0,-7,-7],f,null))
  }
  function cat(x,y,k,n,t,happy){
    const fur=['#ffb450','#faf2df','#a19ac2','#ef9272','#e0ba95'][n%5];
    at(x,y,k,()=>{
      oval(0,78,80,76,fur);oval(0,90,50,55,cream,null);
      for(const d of [-1,1])at(75*d,-50,1,()=>{
        poly([-38,2,0,-56,38,2],fur);poly([-21,1,0,-32,21,1],'#fc9292',null)
      },d*.42);
      oval(0,0,116,88,fur);
      for(let i=-1;i<=1;i++)oval(i*23,-63,8,i?14:21,'#74425148',null);
      oval(0,34,59,38,cream,null);
      for(const d of [-1,1]){
        oval(d*67,24,18,10,'#ff9389',null);
        if(happy||Math.sin(t*2+n)>.994)poly([d*44-11,5,d*44,-4,d*44+11,5],null);
        else oval(d*44,1,9,14,ink,null);
        poly([0,24,d*10,33,d*21,27],null,ink,5);
        oval(d*69,100,24,20,fur);
      }
      oval(0,19,9,6,ink,null)
    })
  }
  const art={ink,cream,X,at,box,oval,poly,label,star,cat};

  art.chip=(g,i,x,y,width,size=52)=>{
    const t=g.cards[i],w=TM.draw.chipSize(c,t,size).w;
    TM.draw.chip(c,x,y,t,{size,scale:Math.min(1,width/(1.1*w)),locked:g.pick===i,
      accent:game.accent,dim:g.pick!==i&&(g.pinned||!!g.cards[g.pick].pos)});
    if(g.hint&&t.item.hint){
      box(x-width/2,y+51,width,37,17,ink,null);
      label(t.item.hint,x,y+71,25,cream,width-16)
    }
  };
  function deal(g,i){
    const avoidFirst=new Set(g.cards.filter((v,j)=>i!==j).map(t=>t.item.first));
    g.cards[i]=new TM.Typer(g.dealer.next({avoidFirst}))
  }
  function focus(g,i,pin=false){
    g.pick=i;g.pinned=pin;TM.hint.focus=g.cards[i]
  }
  function selectable(g){
    return g.state==='play'&&!g.finish&&!TM.ui.isModalOpen()&&!g.cards[g.pick].pos
  }
  TM.game({...game,
    init(g){
      window.addEventListener('keydown',e=>{
        if(!selectable(g)||!['ArrowRight','ArrowLeft'].includes(e.key))return;
        e.preventDefault();focus(g,(g.pick+(e.key==='ArrowLeft'?2:1))%3,true)
      });
      g.ctx.canvas.addEventListener('pointerdown',e=>{
        if(!selectable(g))return;
        const v=g.vw(),x=v.x+e.clientX*v.w/innerWidth;
        const xs=[0,1,2].map(i=>Math.abs(game.x(g,i)-x));
        focus(g,xs.indexOf(Math.min(...xs)),true)
      })
    },
    reset(g){
      g.finish=null;g.cards=[];g.level=['gentle','normal','turbo'].indexOf(g.diff);
      g.stopRound=result=>{
        if(g.finish)return;
        g.finish=result;g.rest=1.35;
        if(result.win)g.fx.confetti(960,320,72)
      };
      game.begin(g);
      for(let i=0;i<3;i++)deal(g,i);
      focus(g,game.suggest(g))
    },
    onBack(g){g.cards[g.pick].pos=0;g.pinned=false},
    nextKey:g=>g.finish?null:g.cards[g.pick].nextReq(),
    onKey(g,k){
      if(g.finish)return;
      let t=g.cards[g.pick];
      if(!g.pinned&&!t.pos&&!t.wouldAccept(k)){
        const i=g.cards.findIndex(v=>v.wouldAccept(k));if(i>=0)focus(g,i)
      }
      const i=g.pick;t=g.cards[i];
      const r=t.feed(k);g.keyResult(r);
      if(r==='miss')return;
      game.stroke(g,i,t);
      if(r!=='done')return;
      const bonus=game.complete(g,i,t);
      g.wordDone(t,null,null,{bonus});
      if(g.finish)return;
      if(game.refresh)g.cards=[];
      for(let j=0;j<3;j++)if(j===i||!g.cards[j])deal(g,j);
      focus(g,game.suggest(g))
    },
    update(g,dt){
      for(const t of g.cards)t.shake=Math.max(0,t.shake-dt*3);
      if(!g.live)return;
      game.step(g,dt);
      if(g.finish&&(g.rest-=dt)<=0)g.end(g.finish)
    },
    draw(g,ctx){
      c=ctx;c.lineJoin=c.lineCap='round';
      game.scene(g,art);
      if(g.finish){
        box(450,400,1020,180,50,ink);label(g.finish.title,960,498,76,cream,960)
      }
    }
  })
};