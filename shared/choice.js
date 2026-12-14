// Three selectable typing targets. Keep the shared game's input, hints and records.
TM.choice = function (game) {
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
  function deal(g,i){
    const others=g.cards.filter((v,j)=>j!==i);
    const item=g.dealer.next({avoidFirst:new Set(others.map(t=>t.item.first))});
    g.cards[i]=new TM.Typer(item)
  }
  function select(g,i){
    if(g.state!=='play'||g.cards[g.pick].pos||g.finish)return;
    g.pick=i;g.pinned=true;TM.hint.focus=g.cards[i]
  }
  TM.game({...game,
    init(g){
      window.addEventListener('keydown',e=>{
        if(TM.ui.isModalOpen()||g.state!=='play')return;
        if(['ArrowLeft','ArrowRight'].includes(e.key)){
          e.preventDefault();select(g,(g.pick+(e.key==='ArrowLeft'?2:1))%3)
        }
      });
      g.ctx.canvas.addEventListener('pointerdown',e=>{
        const v=g.vw(),x=v.x+e.clientX*v.w/innerWidth;
        select(g,Math.max(0,Math.min(2,Math.round((x-X(0))/550))))
      })
    },
    reset(g){
      g.cards=[];g.pick=1;g.pinned=false;g.finish=null;g.wait=0;g.pulse=0;
      g.goal={gentle:10,normal:16,turbo:24}[g.diff]||16;
      for(let i=0;i<3;i++)deal(g,i);
      game.begin(g);TM.hint.focus=g.cards[1]
    },
    nextKey:g=>g.cards?.[g.pick]?.nextReq(),
    onBack(g){
      g.cards[g.pick].pos=0;g.pinned=false
    },
    onKey(g,k){
      if(g.finish)return;
      if(!g.pinned&&!g.cards[g.pick].pos&&!g.cards[g.pick].wouldAccept(k)){
        const j=g.cards.findIndex(t=>t.wouldAccept(k));if(j>=0)g.pick=j
      }
      const i=g.pick,t=g.cards[i];TM.hint.focus=t;
      const r=t.feed(k);g.keyResult(r);
      if(r!=='done')return;
      const bonus=game.complete(g,i,t);
      g.wordDone(t,X(i),485,{bonus});g.fx.stars(X(i),500,12);
      g.last=i;g.pulse=TM.settings.reduceMotion?0:1;g.pinned=false;
      if(g.score.wordsDone>=g.goal){g.finish=game.result(g);g.wait=.95;return}
      if(game.refreshAll)g.cards=[];
      for(let j=0;j<3;j++)if(j===i||!g.cards[j])deal(g,j);
      TM.hint.focus=g.cards[i]
    },
    hud:g=>({progress:g.score.wordsDone/g.goal,right:game.status(g)}),
    update(g,dt){
      g.pulse=Math.max(0,g.pulse-dt*2);
      for(const t of g.cards)t.shake=Math.max(0,t.shake-3*dt);
      if(g.live&&g.finish&&(g.wait-=dt)<=0)g.end(g.finish)
    },
    draw(g,ctx){
      c=ctx;c.lineJoin=c.lineCap='round';
      game.scene(g,art);
      if(g.demo)return;
      g.cards.forEach((t,i)=>{
        const size=60,w=TM.draw.chipSize(c,t,size).w;
        TM.draw.chip(c,X(i),686,t,{size,scale:Math.min(1,450/w),accent:game.accent,
          locked:g.pick===i,dim:g.pick!==i&&(g.pinned||!!g.cards[g.pick].pos)})
        if(g.hint&&t.item.hint){
          box(X(i)-224,754,448,56,28,ink,null);
          label(t.item.hint,X(i),784,31,cream,421)
        }
      });
      if(!TM.settings.keyboard){
        box(475,928,970,69,34,ink,null);
        label('ことばを タイプ！   ← →  えらぶ     Backspace  えらびなおす',960,965,31,'white',920)
      }
    }
  })
}
