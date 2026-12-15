(()=>{
  const mint='#35c5ac',pink='#ff7269',yellow='#ffc651';
  const X=i=>400+560*i;
  function arrive(g){
    const id=g.arrivals++,vip=id===g.goal-1||id%5===4;
    const count=vip?3:id<2?1:2;
    const order=TM.U.shuffle([0,1,2]).slice(0,count);
    if(id===1&&order[0]===g.queue[0].order[0])order[0]=(order[0]+1)%3;
    const limit=g.pace*(count+.9);
    g.queue.push({id,vip,order,count,limit,time:limit,x:2140,cat:(id*3)%5})
  }
  function suggest(g){
    const first=g.queue[0];
    return first?first.order[0]:1
  }
  function leave(g,a,sold){
    g.queue.splice(g.queue.indexOf(a),1);
    g.walk.push({...a,sold,age:0});
    if(sold){
      g.sales++;g.streak++;
      const cash=(a.vip?2:1)*(a.count*100+(a.time>a.limit*.5?50:0));
      g.money+=cash;
      g.fx.pop(a.x,285,'¥'+cash,{size:65,color:yellow});g.fx.stars(a.x,410,18);
      if(g.streak%3===0){
        g.freeze=6;TM.sfx.star(2)
      }
    }else{
      g.streak=0;g.lost++;
      g.fx.pop(a.x,300,'またね…',{size:46,color:pink})
    }
    if(g.sales===g.goal||g.lost>=3){
      const win=g.sales===g.goal;
      g.stopRound({win,targetMet:win&&!g.lost,title:win?'完売！ ありがとう！':'お店を しめよう…',
        sub:g.sales+' にん  •  ¥'+g.money+'  •  にがした お客さん '+g.lost+' にん'})
    }else if(!g.queue.length)arrive(g)
  }
  TM.field({
    id:'neko-mart',name:'Neko Mart',accent:mint,bg:'#ffdca7',x:(g,i)=>X(i),suggest,
    tagline:'注文を みて、商品を ふくろに いれよう！',
    howto:['ねこの ほしいものを みて、同じ 商品の ことばを タイプ！','注文が そろうと おかいけい！ 同じ 商品は 先に きた お客さんから。','ゲージが なくなるまえに わたそう。３にん 帰ると おしまい。','３にん れんぞくで 時間が ストップ！ 王さまの おかいものは ２ばい！'],
    music:TM.audio.song({bpm:102,roots:[41,43,40,45],chords:[[57,60,64],[59,62,65],[55,59,62],[57,60,64]],
      lead:[72,null,null,76,null,null,79,null,null,null,76,null,74,null,null,null,71,null,74,null,null,null,79,null,81,null,null,null,79,null,null,null],wave:'sine',drums:false}),

    begin(g){
      g.goal=[5,8,12][g.level];g.pace=[15,8,5][g.level]*(TM.mode()==='ja2en'?1.65:1);
      g.queue=[];g.walk=[];g.flights=[];g.arrivals=g.sales=g.money=g.lost=g.freeze=g.streak=0;
      g.next=g.pace*.4;g.stock=[3,3,3];g.blink=[0,0,0];g.clock=0;
      arrive(g);g.queue[0].x=X(0);arrive(g);g.queue[1].x=X(1)
    },
    hud:g=>({progress:g.sales/g.goal,right:g.sales+' / '+g.goal+' 人  •  ¥'+g.money}),
    stroke(g,i){g.blink[i]=.15;g.fx.stars(X(i),572,2,yellow)},
    complete(g,i){
      if(!g.stock[i]){
        g.stock[i]=3;g.fx.pop(X(i),545,'+3',{size:58,color:mint});return 1
      }
      const a=g.queue.find(a=>a.order.includes(i));
      if(!a){
        g.fx.pop(X(i),498,'注文を みてね！',{size:40,color:pink});
        g.streak=0;g.queue[0].time-=g.pace*.25;return .1
      }
      g.stock[i]--;a.order.splice(a.order.indexOf(i),1);
      g.flights.push({i,age:0,a});
      if(a.order.length===0)leave(g,a,true);
      else a.time=Math.min(a.limit,a.time+g.pace*.6);
      return a.vip?3:1.5
    },
    step(g,dt){
      g.clock+=dt;g.freeze=Math.max(0,g.freeze-dt);
      g.blink=g.blink.map(v=>Math.max(0,v-dt));
      for(const a of g.walk){a.age+=dt;if(a.age>.45)a.x-=dt*1540}
      g.walk=g.walk.filter(a=>a.x>-220);
      for(const f of g.flights)f.age+=dt;
      g.flights=g.flights.filter(f=>f.age<.43);
      if(g.finish)return;
      g.queue.forEach((a,i)=>{
        a.x=Math.max(X(i),a.x-dt*1600);
        if(!g.freeze&&a.x===X(i))a.time-=dt*(i===0?1:.55)
      });
      for(const a of [...g.queue])if(a.time<=0&&!g.finish)leave(g,a,false);
      if(g.finish)return;
      g.next-=dt;
      if(g.next<=0&&g.queue.length<3&&g.sales+g.queue.length<g.goal){
        arrive(g);g.next=g.pace*(g.sales>=g.goal/2 ? .65 : 1)
      }
      const cur=g.cards[g.pick];
      if(!cur.pos&&!g.pinned&&!g.queue.some(a=>a.order.includes(g.pick))){
        g.pick=suggest(g);TM.hint.focus=g.cards[g.pick]
      }
    },
    scene(g,{ink,cream,box,oval,poly,star,at,label,cat,chip}){
      const v=g.vw(),t=g.t;
      function food(i,x,y,k){
        at(x,y,k,()=>{
          if(!i){
            poly([-60,22,-22,-43,0,-51,22,-43,60,22,57,39,43,47,-43,47,-57,39],'white');
            box(-21,5,42,43,4,'#375863',null)
          }else if(i===1){
            oval(0,0,46,48,pink);
            poly([-36,-47,-9,-42,0,-62,9,-42,36,-47,16,-25,-16,-25],mint,ink,5);
            for(let j=0;j<5;j++)oval((j%3)*22-22+(j>2?11:0),j>2?20:-5,4,6,cream,null)
          }else{
            poly([-52,35,-39,-36,39,-36,52,35,35,43,-35,43],yellow);
            oval(0,-34,40,13,'#995140');oval(0,-53,15,15,pink,ink,5)
          }
        })
      }

      box(v.x,v.y,v.w,v.h,0,'#ffedc1',null);
      for(let i=-10;i<=10;i++){
        const x=960+i*220;
        box(x-110,120,220,355,8,'#98e0e4','#5697aa');
        oval(x+24,329,92,87,'#74c59a',null);
        oval(x-55,356,69,80,'#a6d788',null);
        box(x-110,-180,110,365,42,pink,'#984848',4);
        box(x,-180,110,365,42,cream,'#984848',4)
      }
      box(292,100,1336,91,38,ink);
      label('NEKO MART',544,150,49,cream,411);
      label(g.freeze?'TIME STOP  '+Math.ceil(g.freeze):'あと '+(g.goal-g.sales)+' にん！',962,151,41,g.freeze?'#68f8ee':yellow);
      label('♥ '.repeat(3-g.lost),1375,150,58,pink);
      box(v.x,422,v.w,770,0,'#219782',ink);
      box(v.x,437,v.w,104,0,'#895858');
      for(let j=-14;j<15;j++)box(j*131+(g.clock*135)%131,453,109,68,13,'#ffcf8b',null);
      for(const a of [...g.walk,...g.queue]){
        const px=a.x,walking=a.age!=null;
        const y=368+Math.sin(t*5+a.id)*5-(walking&&a.sold?Math.sin(Math.min(1,a.age*3)*Math.PI)*46:0);
        cat(px-93,y,.92,a.cat,t,walking&&a.sold);
        if(a.vip)poly([px-145,y-76,px-147,y-123,px-115,y-108,px-95,y-144,px-69,y-108,px-42,y-123,px-46,y-76],yellow);
        if(walking){
          label(a.sold?'♥':'…',px+57,y-40,79,pink);
          if(a.sold)box(px-25,y+34,113,100,14,yellow);
          continue
        }
        box(px+30,y-124,222,145,32,'white');
        a.order.forEach((item,j)=>food(item,px+141+(j-(a.order.length-1)/2)*67,y-70,a.order.length===1?.72:.5));
        box(px+48,y-13,185,18,9,'#efdbce',null);
        box(px+48,y-13,185*a.time/a.limit,18,9,g.freeze?'#5bcaff':a.time<a.limit*.32?pink:mint,null);
        box(px+48,429,190,88,14,'#efac63');
        box(px+42,419,202,28,9,'#ffde93');
        for(let j=0;j<a.count-a.order.length;j++)star(px+92+j*52,477,.64,cream)
      }
      for(let i=0;i<3;i++){
        const a=X(i),wanted=g.queue.some(c=>c.order.includes(i)),n=g.stock[i];
        box(a-263,551,526,275,35,wanted?'#fff3ca':'#b9ded2',g.pick===i?yellow:ink,9);
        if(n){
          for(let j=0;j<n;j++)food(i,a+(j-(n-1)/2)*93,609-55*g.blink[i],.74);
          if(wanted)star(a-191,611,.99,'#ffa122')
        }else label('ほじゅう +3',a,614,42,ink);
        if(!g.demo)chip(g,i,a,710,465,58)
      }
      for(const f of g.flights){
        const p=f.age/.43;
        food(f.i,X(f.i)*(1-p)+(f.a.x+135)*p,602-162*p-225*Math.sin(Math.PI*p),1.1)
      }
      if(!TM.settings.keyboard){
        box(304,920,1312,84,39,ink,null);
        label('注文と おなじ 商品を タイプ！    ３にん れんぞくで 時間ストップ    '+g.streak%3+' / 3',960,965,34,cream,1250)
      }
    }
  })
})()