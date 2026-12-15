// Each ticket owns its preparation history, including the location of each bad cut.
const Kitchen=(()=>{
  const menu=[
    ['salmon','サーモン巻き',800,0xff7749,true],
    ['tuna','まぐろ',800,0xec3653,false],
    ['cucumber','かっぱ巻き',500,0x8cd342,true],
    ['egg','たまご',500,0xffba19,false],
    ['tuna','鉄火巻き',800,0xec3653,true],
    ['salmon','サーモン',800,0xff7749,false],
    ['shrimp','えび',700,0xf88b49,false],
    ['octopus','たこ',700,0xcf567e,false],
    ['squid','いか',700,0xfffafa,false],
    ['eel','うなぎ',800,0x944325,false],
    ['sea urchin','うに',800,0xff9921,false],
    ['salmon roe','いくら',800,0xfe4920,false]
  ].map(([word,ja,price,color,roll])=>({word,ja,price,color,roll,order:roll?'a '+word+' roll':word+' sushi'}));

  const sides=[
    ['ramen','ラーメン',700,[['water','水'],['noodles','めん'],['soup','スープ'],['ramen','ラーメン']]],
    ['dango','だんご',500,[['green','緑'],['white','白'],['pink','ピンク'],['dango','だんご']]],
    ['udon','うどん',600,[['water','水'],['boil','ゆでる'],['soup','つゆ'],['udon','うどん']]],
    ['gyoza','ぎょうざ',600,[['fold','包む'],['cook','焼く'],['steam','蒸す'],['gyoza','ぎょうざ']]]
  ];
  for(const [word,ja,price,steps] of sides)menu.push({word,ja,price,order:word,steps});

  function start(){
    return {errors:0,bad:[0,0,0],last:null,intervals:[],lastGap:null,stroke:-10,quality:100};
  }
  function input(a,miss,now,beat){
    const p=a.prep, step=a.index-2;
    const i=Math.max(0,Math.min(2,a.typer.typedReq-(miss?0:1)));
    p.stroke=now;
    p.miss=miss;
    p.cut=step===3;
    if(miss){
      p.errors++;
      // A slip during rolling also leaves a dent when the roll is sliced.
      const at=step===3?i:Math.min(2,Math.floor(a.typer.progress*3));
      p.bad[at]=Math.min(2,p.bad[at]+1);
    }else{
      if(p.last!==null){
        const gap=beat-p.last;
        if(p.lastGap!==null){
          const variation=Math.abs(gap-p.lastGap)/Math.max(.08,gap,p.lastGap);
          if(p.cut)p.cutVariation=variation;
          else p.intervals.push(variation);
        }
        p.lastGap=gap;
      }
      p.last=beat;
      if(a.typer.done)p.last=p.lastGap=null;
    }
    const prepVariation=p.intervals.reduce((sum,v)=>sum+v,0)/Math.max(1,p.intervals.length);
    // The final three letters carry half the rhythm grade.
    const variation=p.cutVariation==null?prepVariation:(prepVariation+p.cutVariation)/2;
    p.rhythm=Math.max(0,Math.round(100-130*Math.max(0,variation-.18)));
    p.quality=Math.max(0,Math.round(60+.4*p.rhythm-15*p.errors));
  }
  return {menu,start,input};
})();
