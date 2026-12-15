// Conveyor previews the full menu. Restaurant orders still require a license.
const Belt=(()=>{
  const D=TM.draw,ink='#211934',gold='#ffcc58';
  const readings=[
    ['sa-monmaki','saamonmaki'],['maguro'],['kappamaki','kaltupamaki','kaxtupamaki'],
    ['tamago'],['tekkamaki','teltukamaki','textukamaki'],['sa-mon','saamon'],
    ['ebi'],['tako'],['ika'],['unagi'],['uni'],['ikura']
  ];
  function typer(t,ja){
    return new TM.Typer({t,ja,q:ja,hint:'',first:t[0],words:1,len:TM.typedLen(t),kind:'word'});
  }
  function start(g){
    g.breakMode='belt';g.caught=g.beltTime=g.beltYen=g.streak=0;g.lock=null;
    g.crossing=TM.U.clamp(16/g.adapt.demand,5.5,18);
    // Avoid competing initials on screen. The two sets cover all twelve dishes.
    const order=g.level?[]:TM.U.shuffle([1,5,3,2,8,6]);
    if(g.level){
      const slots=TM.U.shuffle([0,1,2,3]);
      // Four slots apart keeps the two T and two U dishes from overlapping.
      const pairs=[[4,7],[9,10]];
      for(const pair of pairs){
        const i=slots.pop(),[first,last]=TM.U.shuffle(pair);
        order[i]=first;order[i+4]=last;
      }
      const rest=TM.U.shuffle([0,11,1,6]);
      for(const i of slots){order[i]=rest.pop();order[i+4]=rest.pop()}
    }
    g.belt=order.map((id,i)=>{
      const forms=readings[id],t=forms[0];
      const yen=t.length>7?200:t.length>4?150:100;
      return {id,forms,typed:'',x:2300,start:i*.275,yen,typer:typer(t,Kitchen.menu[id].ja)};
    });
    TM.hint.reset();TM.sfx.star(2);
  }
  function advance(g,dt){
    g.beltTime+=dt*g.speed/g.crossing;
    for(const p of g.belt){
      p.x=1720-1570*(g.beltTime-p.start);
      p.typer.shake=Math.max(0,p.typer.shake-dt*3);
      if(p.x<150){
        if(p===g.lock)g.lock=null;
        g.streak=0;
      }
    }
    g.belt=g.belt.filter(p=>p.x>=150);
    if(!g.belt.length){
      g.breakMode='shop';g.shopTime=0;
      TM.sfx.star(1);TM.hint.reset();
    }
  }
  function next(g){
    const p=g.lock||g.belt.find(p=>p.x<=1720);
    return p?.typer.text[p.typed.length]||null;
  }
  function feed(g,k){
    if(!/^[a-z-]$/.test(k))return;
    const p=g.lock||g.belt.find(p=>p.x<=1720&&p.forms.some(t=>t.startsWith(k)));
    if(!p){if(g.belt.some(a=>a.x<=1720)){g.keyResult('miss');g.streak=0}return}
    g.lock=p;
    const prefix=p.typed+k;
    const form=p.forms.find(t=>t.startsWith(prefix));
    if(!form){
      g.keyResult('miss');p.typer.errors++;p.typer.shake=1;g.streak=0;return;
    }
    if(form!==p.typer.text){
      const old=p.typer;
      p.typer=typer(form,old.item.ja);
      Object.assign(p.typer,{pos:old.pos,started:old.started,errors:old.errors});
    }
    p.typed=prefix;
    const result=p.typer.feed(k);g.keyResult(result);
    if(result!=='done')return;
    g.wordDone(p.typer,null,null);
    g.streak=p.typer.errors?0:g.streak+1;
    const yen=p.yen+(g.streak>=3?50:0);
    Market.earn(g,yen);g.beltYen+=yen;g.caught++;g.lock=null;
    g.fx.stars(p.x,467,12);
    g.fx.pop(p.x,434,'+¥'+yen,{size:62,color:gold});
    g.belt=g.belt.filter(a=>a!==p);
  }
  function draw(g,c){
    const v=g.vw(),width=v.w;
    const rect=(x,y,w,h,color,r=0)=>{
      c.fillStyle=color;if(r)c.fill(D.P.rr(x,y,w,h,r));else c.fillRect(x,y,w,h);
    };
    const oval=(x,y,w,h,color)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
    };
    const text=(t,x,y,size,color='#fff')=>D.text(c,t,x,y,{size,color});
    const gradient=(y,h,cols)=>{
      const fill=c.createLinearGradient(0,y,0,y+h);
      cols.forEach((col,i)=>fill.addColorStop(i/(cols.length-1),col));return fill;
    };
    rect(v.x,v.y,width,v.h,'#112637ba');
    text('ROUND '+(g.level+1)+'  CLEAR!',960,174,61,gold);
    text('回転ずし  •  流れる おすしを ローマ字で 打とう！',960,255,45);
    text('↓  '+g.speed+'×  ↑',1675,260,36,gold);
    const wood=gradient(300,505,['#ffdc92','#d47a3b','#974522']);
    rect(v.x,300,width,515,wood);
    for(let j=0;j<30;j++)rect(v.x,308+j*17,width,2,'#61241020');
    rect(v.x,334,width,420,ink);
    const brass=gradient(315,24,['#fff8bf','#eba44d','#935426']);
    rect(v.x,315,width,24,brass);
    const slat=gradient(350,371,['#2b3241','#485468','#1d2938']);
    for(let x=v.x-(g.beltTime*1570)%96;x<v.x+width;x+=96){
      rect(x,351,91,376,slat,11);
      rect(x+6,358,3,350,'#ffffff12');
      for(const y of [365,713])oval(x+45,y,6,4,'#89909c');
    }
    rect(v.x,735,width,24,gradient(735,24,['#fff1ab','#eaa347','#8c5326']));
    rect(v.x,812,width,8,'#622d23');
    for(const p of g.belt){
      if(p.x>1720)continue;
      const x=p.x,hot=g.lock===p;
      const tint=p.yen===200?'#ecad36':p.yen===150?'#d84645':'#159e9c';
      c.save();c.translate(x,0);
      if(hot){c.translate(0,-14);c.shadowBlur=22;c.shadowColor=gold}
      oval(0,539,189,73,'#0a152aa3');
      oval(0,516,184,80,ink);
      oval(0,506,183,79,tint);
      oval(0,495,184,79,hot?'#fff89f':'#ffe2a1');
      c.shadowBlur=0;
      oval(0,495,178,74,tint);
      oval(0,491,152,61,'#fff6d9');
      oval(0,492,142,55,'#dbb682');
      oval(0,494,139,52,'#fff8e9');
      for(let j=0;j<22;j++){
        const a=j*Math.PI/11;
        oval(Math.cos(a)*165,493+Math.sin(a)*68,5,3,'#fff8c2');
      }
      oval(0,495,108,31,'#69271042');
      c.drawImage(g.plates[p.id],-104,344,208,208);
      rect(-73,310,146,50,ink,25);text('¥'+p.yen,0,339,36,gold);
      rect(-182,581,364,128,hot?'#fff4bc':'#fffdf2',27);
      text(Kitchen.menu[p.id].ja,0,616,34,ink);
      const letters=p.typer.text,size=Math.min(46,533/letters.length);
      c.font='bold '+size+'px Consolas, monospace';c.textAlign='left';c.textBaseline='middle';
      const cell=c.measureText('m').width;
      const left=-cell*letters.length/2+Math.sin(40*p.typer.shake)*p.typer.shake*7;
      for(let j=0;j<letters.length;j++){
        const f=left+j*cell;
        if(j===p.typed.length)rect(f,647,cell,49,p.typer.shake?'#ff8174':gold,5);
        c.fillStyle=j<p.typed.length?'#04896d':ink;
        c.fillText(letters[j],f,674);
      }
      c.restore();
    }
    rect(555,757,810,57,ink,28);
    text(g.caught+' 皿     +¥'+g.beltYen+'     '+g.streak+' コンボ',960,790,39,gold);
    if(!TM.settings.keyboard)text('３皿連続 ノーミスで １皿ごとに +¥50',960,890,38,gold);
  }
  return {start,advance,feed,next,draw};
})();
