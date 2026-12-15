// Each ticket owns its preparation history, including the location of each bad cut.
const Kitchen=(()=>{
  const menu=[
    ['salmon','サーモン巻き',800,0xff7749,true],
    ['tuna','まぐろ',800,0xec3653,false],
    ['cucumber','かっぱ巻き',500,0x8cd342,true],
    ['egg','たまご',500,0xffba19,false],
    ['tuna','鉄火巻き',800,0xec3653,true],
    ['salmon','サーモン',800,0xff7749,false],
    ['ebi','えび',700,0xf88b49,false],
    ['tako','たこ',700,0xcf567e,false],
    ['ika','いか',700,0xfffafa,false],
    ['unagi','うなぎ',800,0x944325,false],
    ['uni','うに',800,0xff9921,false],
    ['ikura','いくら',800,0xfe4920,false]
  ].map(([word,ja,price,color,roll])=>({word,ja,price,color,roll,order:roll?'a '+word+' roll':word+' sushi'}));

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
  function result(a){
    const q=a.prep.quality;
    return (q>=95?'Perfect!':q>=80?'Great!':q>=60?'Good!':'Keep going!')+'  '+q+' / 100';
  }
  function hud(g,c,a){
    const D=TM.draw,p=a.prep,recipe=menu[a.dish],step=a.index-2;
    const serving=a.phase===3;
    const label=['ご飯を 広げよう', '具を のせよう',recipe.roll?'くるっと 巻こう':'ぎゅっと にぎろう','リズムよく 切ろう'];
    const title=serving?result(a)+'   +'+p.quality*2:(step+1)+'/4   '+label[step];
    D.pill(c,642,142,636,74,TM.C.ink);
    D.text(c,title,960,183,{size:42,color:serving?'#ffdc65':'#fff'});
    if(serving)return;
    const rhythm=p.intervals.length?p.rhythm+'%':'—';
    for(const [x,txt] of [[318,'リズム  '+rhythm],[1602,'ミス  '+p.errors]]){
      D.pill(c,x-163,226,326,65,'#211c3dee');
      D.text(c,txt,x,262,{size:36,color:x>960&&p.errors?'#ff9982':'#fff'});
    }
    const flash=p.miss&&g.playT-p.stroke<.48;
    D.pill(c,787,236,346,48,'#201b3e');
    D.pill(c,795,244,Math.max(12,3.3*p.quality),32,flash?'#ff5b59':'#5ee5af');
    D.text(c,flash?'Oops!':String(p.quality),960,264,{size:33,color:'#fff',outline:6});
  }
  return {menu,start,input,hud};
})();
