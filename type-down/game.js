(()=>{
  const colors=['#50e6dc','#ff77a4','#ffca47','#bb92ff'];
  function row(){
    const a=[0,1,2,3];a.splice(Math.floor(Math.random()*4),1);
    return a.sort(()=>Math.random()-.5)
  }
  TM.choice({
    id:'type-down',name:'Type Down',accent:'#ffae39',bg:'#31233f',dark:true,
    tagline:'おたから めざして、ほりすすもう！',
    howto:['ほりたい ばしょの <b>ことば</b> を タイプ！','おなじ いろを つづけると ドリルが パワーアップ！','４しゅるいの ほうせきを あつめよう。← → でも えらべるよ。'],
    refreshAll:true,
    begin(g){g.rows=[row(),row(),row()];g.bag=new Set();g.chain=0;g.ore=-1;g.depth=0;g.from=g.rig=1},
    status:g=>g.depth+' m  /  '+g.bag.size+' 色',
    complete(g,i){
      const ore=g.rows.shift()[i];g.rows.push(row());
      g.from=g.rig;g.rig=i;g.bag.add(ore);
      g.chain=ore===g.ore?Math.min(3,g.chain+1):1;g.ore=ore;
      g.depth+=10*g.chain;
      if(g.chain>1)g.fx.pop(960,360,'DRILL ×'+g.chain,{size:52,color:colors[ore]});
      return g.chain
    },
    result:g=>({title:g.bag.size===4?'おたから コンプリート！':'たんけん せいこう！',
      sub:g.depth+' m   •   ほうせき '+g.bag.size+' / 4',targetMet:g.bag.size===4}),
    scene(g,{ink,cream,X,box,oval,poly,star,at,label,cat}){
      const t=g.t,v=g.vw(),level=Math.min(2,Math.floor(3*g.score.wordsDone/g.goal));
      const [rock,light,wall]=[['#925341','#c47b52','#46283b'],['#535291','#827ac5','#252548'],['#236b79','#459c9a','#123549']][level];
      box(v.x,v.y,v.w,v.h,0,wall,null);
      function gem(x,y,k,n){
        at(x,y,k,()=>{
          poly([-64,-12,-34,-48,34,-48,64,-12,0,55],colors[n]);
          poly([-61,-12,-22,-12,0,51],'#331a5644',null);
          poly([-22,-12,0,-45,22,-12,0,48],'#ffffff55',null);
          poly([-60,-12,60,-12],null,ink,4);
          poly([-41,-23,-28,-37,-13,-37],null,'white',7)
        })
      }
      for(let j=0;j<3;j++)for(let i=-1;i<9;i++){
        const x=i*300-155*(j%2),y=j*165-45;
        box(x,y,295,161,38,'#ffffff09',null);
        oval(x+57,y+69,26,14,'#00000020',null)
      }
      for(const x of [91,1829]){
        box(x-42,-30,84,690,12,'#a36149');box(x-24,0,13,635,5,'#e49760',null);
        for(let j=0;j<3;j++){
          box(x-49,j*221,98,45,8,'#695570');oval(x,j*221+21,9,9,cream,null)
        }
      }
      box(16,103,1888,66,15,'#ac6245');box(35,110,1850,12,6,'#e2955e',null);
      for(const x of [269,1651]){
        box(x-5,165,10,80,4,ink,null);
        oval(x,283,123,123,'#ffb53517',null);oval(x,283,84,84,'#ffb53529',null);
        box(x-34,242,68,81,21,'#ffcf50');box(x-17,256,34,53,16,'#fff9ae',null);
        box(x-43,225,86,29,10,'#644151')
      }
      box(622,110,676,100,40,ink);
      label(['こはくの どうくつ','むらさき すいしょう','ちていの うみ'][level],819,166,35,cream,330);
      colors.forEach((_,i)=>g.bag.has(i)?gem(1040+i*67,161,.43,i):oval(1040+i*67,161,22,22,'#645575',null));
      const slide=g.pulse**3;
      for(let j=0;j<3;j++){
        const y=441+j*370+slide*165;
        for(let i=-2;i<5;i++){
          const x=X(i),n=g.rows[j][i];
          box(x-275,y,550,370,40,rock,ink,10);
          box(x-268,y+7,536,334,34,light,null);
          box(x-258,y+26,516,313,31,rock,null);
          for(let p=0;p<9;p++){
            const a=x-230+(p*173+13*j)%460,b=y+46+(p*83)%269;
            oval(a,b,11+p*2,10+p,'#30152d38',null)
          }
          if(n==null)continue;
          if(j===0&&g.pick===i)box(x-267,y+8,534,352,33,null,'#ffe283',10);
          oval(x,y+100,114,67,'#210f293d',null);
          gem(x,y+94,1.23,n);
          star(x+86,y+62,.75+.24*Math.sin(4*t+i));
          if(!j&&n===g.ore)label('×'+Math.min(3,g.chain+1),x+160,y+104,49,cream)
        }
      }
      at(X(g.rig)+(X(g.from)-X(g.rig))*slide,356+Math.sin(6*t)*4,.84,()=>{
        cat(0,-38,.87,4,t,g.pulse>.3);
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
      })
    }
  })
})()
