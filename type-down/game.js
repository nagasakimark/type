(()=>{
  const X=i=>232+i*364, Y=515, H=264;
  const col=(g,i)=>Math.max(0,Math.min(2,g.col-1))+i;
  const x=(g,i)=>X(col(g,i));
  const gold='#ffce42',aqua='#68f8ee';
  function generate(g){
    // A rescue shaft with visible seams. Every third layer offers a battery.
    g.map=[];
    for(let r=0;r<g.bottom;r++){
      const row=Array.from({length:5},()=>TM.U.pick(['rock','gold','rock','rock','crystal','lava']));
      const center=1+Math.floor(Math.random()*3);
      row[center]=r%3===2?'cell':r%4===1?'shaft':'gold';
      if(r%3===2)row[2]='cell';
      if(r>=g.bottom-2)for(let j=0;j<5;j++)if(row[j]==='shaft')row[j]='crystal';
      g.map.push(row)
    }
    g.map.push(['lava','lava','rescue','lava','lava'])
  }
  const gain={cell:4,lava:-2,shaft:0,rock:0,crystal:0,gold:0,rescue:0};
  function kind(g,i){return g.map[g.row][col(g,i)]}
  function suggest(g){
    const ranks={rescue:100,cell:g.fuel<5?9:1,crystal:4,gold:3,shaft:6,rock:0,lava:-5};
    return [0,1,2].sort((a,b)=>ranks[kind(g,b)]-ranks[kind(g,a)])[0]
  }
  TM.field({
    id:'type-down',name:'Type Down',accent:gold,bg:'#211b39',dark:true,refresh:true,x,suggest,
    tagline:'ちかに とじこめられた 子ねこを たすけよう！',
    howto:['ほりたい ブロックの ことばを タイプ！ ← → でも えらべるよ。','１かい ほると でんちを１つ つかうよ。緑の でんちで 回ふく！ 赤い ようがんは さらに −２。','青い やじるしで ２だん おちるよ。宝石を３つ あつめると つぎの１かいは 無料！','いちばん 下で 子ねこの ことばを タイプして きゅうしゅつ！'],
    begin(g){
      g.row=0;g.col=2;g.bottom=[9,15,21][g.level];g.cap=[10,9,8][g.level];
      g.fuel=g.cap;g.gems=g.power=g.scroll=g.kick=0;g.px=X(2);g.note='';g.flash=0;
      generate(g)
    },
    hud:g=>({progress:g.row/g.bottom,right:g.row*10+' / '+g.bottom*10+' m'}),
    stroke(g,i,t){
      g.kick=1;
      g.fx.burst(x(g,i),Y-98,{count:5,colors:[gold,'#ffedbd','#bd7651'],up:270,speed:[90,340],life:[.1,.38]})
    },
    complete(g,i){
      const n=kind(g,i),j=col(g,i),tx=X(j);
      g.fx.burst(tx,Y,{count:28,colors:[gold,'#d99152','#ffe9af'],up:320});g.fx.shake(8,.17);
      if(n==='rescue'){
        g.stopRound({win:true,targetMet:g.gems>=3,title:'子ねこを たすけた！',sub:g.bottom*10+' m  •  宝石 '+g.gems+' こ'});return 4
      }
      if(g.row===g.bottom){
        g.fuel-=3;
        if(g.fuel<=0)g.stopRound({win:false,title:'でんちが きれた！',sub:'SOS の ことばで たすけよう！'});
        g.note='SOS を えらぼう！';g.flash=2;return .1
      }
      g.fuel=Math.min(g.cap,g.fuel-(g.power===3?0:1)+gain[n]);
      if(g.power===3)g.power=0;
      if(n==='gold'||n==='crystal'){g.gems++;g.power++}
      g.note={cell:'充電 +4',gold:'GOLD!',crystal:'DIAMOND!',lava:'ようがん −2',rock:'',shaft:'DROP!  20 m'}[n];
      g.flash=1.2;
      const steps=n==='shaft'?2:1;
      for(let k=0;k<steps;k++)g.map[g.row++][j]='tunnel';
      g.col=j;g.scroll+=H*steps;
      if(g.fuel<=0)g.stopRound({win:false,title:'でんちが きれた！',sub:g.row*10+' m  •  緑の でんちを とろう！'});
      return n==='crystal'?3:n==='gold'?2:1
    },
    step(g,dt){
      g.scroll*=Math.exp(-dt*10);g.flash-=dt;g.kick=Math.max(0,g.kick-dt*6);
      g.px+=(X(g.col)-g.px)*(1-Math.exp(-dt*12))
    },
    scene(g,{ink,cream,box,oval,poly,star,at,label,cat,chip}){
      const v=g.vw(),t=g.t;
      box(v.x,v.y,v.w,v.h,0,'#231c38',null);
      for(let r=Math.max(0,g.row-3);r<=Math.min(g.bottom,g.row+3);r++){
        const y=Y+(r-g.row)*H+g.scroll;
        if(y<-130||y>v.y+v.h+135)continue;
        const [rock,rim]=[['#985a44','#d9905a'],['#59468a','#9377cd'],['#19677b','#42a498']][Math.min(2,Math.floor(r*3/g.bottom))];
        g.map[r].forEach((n,j)=>{
          const a=X(j),i=j-col(g,0),active=r===g.row&&i>=0&&i<3;
          if(n==='tunnel')return;
          const z=y-(active?67:0);
          box(a-180,y-130,360,260,30,n==='lava'?'#af3936':n==='shaft'?ink:rock,active&&i===g.pick?gold:'#211b39',9);
          box(a-156,y-114,312,13,7,rim,null);
          for(let l=0;l<7;l++)oval(a-148+(73*l+33*j)%288,y-83+(l*43+r*16)%179,9+l,8,'#170e303d',null);
          if(n==='cell'){
            box(a-66,z-32,132,64,12,'#6bfa88');box(a+65,z-14,12,28,3,cream);
            label('+4',a,z+5,45)
          }else if(n==='gold'||n==='crystal'){
            at(a,z,n==='gold'?.78:1,()=>{
              poly([-62,-10,-38,-37,38,-37,62,-10,0,44],n==='gold'?gold:aqua);
              poly([-57,-10,55,-10,0,40],'#45206c44',null);
              poly([-21,-9,0,-34,21,-9,0,40],'#ffffff70',null);
              star(64,-29,.6+.2*Math.sin(t*5+j))
            })
          }else if(n==='shaft'){
            label('▼  20 m',a,z+Math.sin(t*5)*8,44,aqua)
          }else if(n==='lava'){
            poly([a-130,z-19,a-62,z+13,a,z-34,a+64,z+21,a+130,z-8],null,'#ffb72e',19);
            label('−2',a,z+7,44,'white')
          }else if(n==='rescue'){
            cat(a,z-3,.47,0,t,!!g.finish);label('SOS',a+105,z,37,cream)
          }else{
            poly([a-49,z+22,a-31,z-21,a+9,z-34,a+49,z-7,a+38,z+25],'#ab98a0');
            poly([a-31,z-16,a+6,z-29,a-2,z+1],'#fff7e988',null)
          }
          if(active&&!g.demo&&!g.finish){
            if(g.cards[i].pos){
              const d=g.cards[i].progress;
              for(const dir of [-1,1])poly([a,y-126,a+dir*57*d,y-86,a+dir*38*d,y-46,a+dir*145*d,y+32],null,ink,9)
            }
            chip(g,i,a,y+32,327,49)
          }
          if(!active&&r<g.row)box(a-180,y-130,360,260,30,'#140c29aa',null)
        })
      }
      const dx=g.finish?g.px:g.px+(x(g,g.pick)-g.px)*Math.min(1,g.cards[g.pick].progress*3);
      const shake=TM.settings.reduceMotion?0:g.kick*Math.sin(90*t)*8;
      at(dx+shake,290+Math.sin(6*t)*4,.65,()=>{
        cat(0,-38,.87,4,t,g.kick>.3);
        box(-99,-130,198,63,29,'#ffc03b');box(-119,-88,238,27,13,'#ff9c28');
        oval(0,-106,33,33,'#546078');oval(0,-106,21,21,'#fff9bc',null);
        for(const d of [-1,1]){
          box(d*112-43,7,86,99,28,'#635374');
          for(let p=0;p<3;p++)box(d*112-28,20+p*28,56,12,5,ink,null)
        }
        poly([-68,79,68,79,0,171],'#b4cde0');
        poly([-45,109,37,121,-23,134],null,ink,7);
        box(-103,0,206,99,21,'#ffab26');box(-85,12,170,16,7,'#ffdf70',null);
        for(let p=-1;p<=1;p++)box(p*33-8,42,16,37,8,ink,null)

      });
      box(47,98,1826,92,36,ink);
      label('でんち',154,149,35,cream);
      for(let j=0;j<g.cap;j++)box(237+j*49,119,41,50,8,j<g.fuel?(g.fuel<3?'#ff676b':'#7aec8d'):'#65506c',null);
      label(g.power===3?'FREE DRILL!':'◆  '+g.power+' / 3',886,150,39,gold);
      label(g.row===g.bottom?'SOS の ことばを タイプ！':'子ねこまで  あと '+(g.bottom-g.row)*10+' m',1442,151,41,cream,725);
      if(g.flash>0&&g.note)label(g.note,dx>960?492:1428,290,55,gold);
      if(!TM.settings.keyboard){
        box(348,944,1224,79,40,ink,null);
        label('緑で 充電    •    赤は −2    •    ◆ ３こで １かい 無料    •    ← → えらぶ',960,985,32,cream,1170)
      }
    }
  })
})()