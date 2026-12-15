(()=>{
  const mint='#35c5ac',pink='#ff7269',yellow='#ffc651';
  const stock=['おにぎり','いちご','プリン'];
  // Patience advances only on sales. A new customer needs one turn to unpack.
  const hearts=a=>a.age===0?1:Math.max(1,4-a.age);
  TM.choice({
    id:'neko-mart',name:'Neko Mart',accent:mint,bg:'#ffdda1',
    tagline:'ねこの コンビニで おしごと！',
    howto:['ねこの したの <b>ことば</b> を タイプして おかいけい！','ハートが ３この ときが チャンス！ 王さまは ２ばい！','うりきれたら タイプして ほじゅう。← → でも えらべるよ。'],
    music:TM.audio.song({bpm:102,roots:[41,43,40,45],chords:[[57,60,64],[59,62,65],[55,59,62],[57,60,64]],
      lead:[72,null,null,76,null,null,79,null,null,null,76,null,74,null,null,null,71,null,74,null,null,null,79,null,81,null,null,null,79,null,null,null],wave:'sine',drums:false}),
    begin(g){
      g.money=g.sales=0;g.target=g.goal*2;
      g.lanes=[0,1,2].map(i=>({cat:i,stock:3,age:i+1,vip:false}))
    },
    status:g=>'¥ '+g.money+' / '+g.target,
    complete(g,i){
      const a=g.lanes[i];g.receipt={...a};
      if(!a.stock){
        a.stock=4;a.age=1;g.reward='ほじゅう！';return 1
      }
      const value=(a.vip?2:1)*hearts(a);
      g.money+=value;g.sales++;a.stock--;g.reward='¥ +'+value;
      g.lanes.forEach(b=>{if(b.stock)b.age++});
      a.age=0;a.cat=(a.cat+1+Math.floor(4*Math.random()))%5;a.vip=g.sales%4===0;
      return value
    },
    result:g=>({title:g.money>=g.target?'だいはんじょう！':'おつかれさま！',
      sub:g.sales+' にん  •  うりあげ ¥'+g.money,targetMet:g.money>=g.target}),
    scene(g,{ink,cream,X,box,oval,poly,star,at,label,cat}){
      const v=g.vw(),t=g.t;
      box(v.x,v.y,v.w,v.h,0,'#ffedc1',null);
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
      for(let i=-2;i<5;i++){
        const x=X(i);
        box(x-258,130,516,460,22,'#d6905c','#944d48');
        for(let j=0;j<3;j++){
          const y=180+j*131;
          box(x-236,y,472,119,10,'#ffce89',null);
          for(let p=-3;p<=3;p++){
            const a=x+p*65;
            if(j===1)food((i+3)%3,a,y+65,.49);
            else{
              const col=[pink,mint,yellow,'#a294de'][(p+i+j+8)%4];
              box(a-24,y+30,48,72,9,col,'#99504b',4);
              box(a-15,y+18,30,14,3,cream,'#99504b',4);
              box(a-22,y+51,44,30,2,cream,null);oval(a,y+66,9,10,col,null)
            }
          }
          box(x-247,y+101,494,23,6,'#fff4df','#aa6251',4)
        }
      }
      for(let p=-12;p<=12;p++)box(900+p*120,-100,120,288,46,p%2?cream:pink,'#a34c4c',5);
      box(666,102,588,112,52,ink);label('NEKO   MART',960,166,61,cream,390);
      for(const x of [731,1189])star(x,157,1,yellow);
      box(v.x,542,v.w,700,0,'#228c85');
      for(let p=-16;p<16;p++)box(960+p*99,810,89,500,20,'#39bda2',null);
      box(v.x,535,v.w,276,24,'#f7bc77');
      box(v.x,542,v.w,227,15,'#ffe0a0',null);
      for(let i=0;i<3;i++){
        const a=g.lanes[i],x=X(i),bounce=g.last===i?g.pulse:0;
        const old=bounce>.5,person=old?g.receipt:a;
        const y=389+Math.sin(3*t+i*3)*6+55*Math.sin(bounce*Math.PI);
        if(person.stock){
          cat(x,y,1.31,person.cat,t,old);
          if(person.vip)poly([x-53,y-108,x-65,y-163,x-29,y-139,x,y-180,x+29,y-139,x+65,y-163,x+53,y-108],yellow);
          at(x+167,y-72,1,()=>{
            poly([-52,15,-84,59,-14,43],'white');
            oval(0,-4,75,70,'white');food(i,0,-5,.82)
          });
          box(x-225,265,96,168,44,ink);
          for(let h=0;h<3;h++)at(x-177,300+h*48,.65,()=>{
            const f=h<hearts(person)?pink:'#756474';
            oval(-12,0,15,16,f,null);oval(12,0,15,16,f,null);
            poly([-27,4,27,4,0,33],f,null)
          })
        }else{
          box(x-159,322,318,218,22,'#e5a05b');
          box(x-40,323,80,214,2,'#ffce83',null);
          box(x-141,382,282,88,14,cream);label('ほじゅう！',x,429,45)
        }
        box(x-226,503,452,88,40,g.pick===i?yellow:cream);
        label(stock[i],x-95,551,37,ink,180);
        for(let j=0;j<4;j++){
          oval(x+29+j*52,548,24,24,'#c7926944',null);
          if(j<a.stock)food(i,x+29+j*52,548,.36)
        }
        if(bounce){
          const b=309-90*(1-bounce);
          box(x-124,b-46,248,88,30,ink);label(g.reward,x,b,49,yellow)
        }
      }
    }
  })
})()
