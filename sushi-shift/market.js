// Sales and conveyor rewards fund the shop. The register and recipe book
// belong to this browser. Hires and decorations last until the shift ends.
const Market=(()=>{
  const key='sushi-shift.restaurant.v1',D=TM.draw,ink='#221c3e';
  const items=[
    {name:'キッチンの助手',cost:500,art:'chef',hint:'料理中の 待ち時間が ストップ'},
    {name:'ホールスタッフ',cost:700,art:'server',hint:'もう一人の お客さんを 接客'},
    {name:'桜の座敷',cost:900,art:'tree',hint:'待ち時間 +50%  •  チップ +¥100'},
    {name:'えび・たこ',cost:600,recipes:[6,7],hint:'Ebi  /  Tako'},
    {name:'いか・うなぎ',cost:1100,recipes:[8,9],hint:'Ika  /  Unagi'},
    {name:'うに・いくら',cost:1600,recipes:[10,11],hint:'Uni  /  Ikura'},
    {name:'うどん・ぎょうざ',cost:1000,recipes:[14,15],hint:'Udon  /  Gyoza'}
  ];
  function reset(g){
    const data=TM.store.get(key,{});
    g.wallet=Number.isSafeInteger(data?.yen)&&data.yen>=0?data.yen:0;
    g.owned=items.map((item,i)=>!!item.recipes&&data?.licenses?.[i]===true);
    g.specials=[];g.shopNote='';g.shopTime=0;
  }
  function save(g){
    if(!g.demo&&!g.devBot)TM.store.set(key,{yen:g.wallet,licenses:g.owned.map((v,i)=>v&&!!items[i].recipes)});
  }
  function earn(g,yen){
    if(g.demo)return;
    g.wallet+=yen;save(g);
  }
  function buy(g,i){
    const item=items[i];if(!item)return;
    g.shopTime=2;
    if(g.owned[i]||g.wallet<item.cost){
      g.shopNote=g.owned[i]?'すでに 購入ずみ！':'あと ¥'+(item.cost-g.wallet)+' 必要だよ';
      TM.sfx.miss();return;
    }
    g.wallet-=item.cost;g.owned[i]=true;
    if(item.recipes){
      const [first,second]=TM.U.shuffle([...item.recipes]);
      // Spread the new pairs across upcoming seats, even on a shopping spree.
      g.specials.splice(Math.floor(g.specials.length/2),0,first);
      g.specials.push(second);
    }
    g.shopNote=item.name+'  ・  '+(item.recipes?'新メニューに 追加！':'準備 OK！');
    save(g);TM.sfx.star(2);g.fx.stars(380+i%3*580,i<3?405:698,10);
  }
  function menu(g){
    const extras=items.flatMap((it,i)=>g.owned[i]&&it.recipes?it.recipes:[]);
    const rolls=TM.U.shuffle([0,2,4]),nigiri=TM.U.shuffle([1,3,5,...extras]);
    if(extras.length)rolls[2]=nigiri.splice(nigiri.findIndex(i=>i>=6),1)[0];
    const plan=rolls.flatMap((id,i)=>[id,nigiri[i]]);
    if(extras.length) [plan[0],plan[4]]=[plan[4],plan[0]];
    return plan.reverse();
  }
  function text(c,t,x,y,size,color=ink){
    D.text(c,t,x,y,{size,color});
  }
  function panel(c,x,y,w,h,r,color){
    c.fillStyle=color;c.fill(D.P.rr(x,y,w,h,r));
  }
  function draw(g,c){
    text(c,'お店を レベルアップ！',685,185,65,'#fff6df');
    panel(c,1140,135,440,91,45,'#ffd460');
    text(c,'おさいふ   ¥'+g.wallet.toLocaleString(),1360,186,44);
    text(c,'今日の営業中   •   スタッフと お店',960,273,34,'#9bf5d1');
    text(c,'レシピ帳   •   次の日も 使えるよ',960,567,34,'#ffd37a');
    items.forEach(({cost,name,hint,art,recipes},i)=>{
      const x=108+(i<3?i*578:(i-3)*433),y=i<3?310:603;
      const owned=g.owned[i],can=g.wallet>=cost;
      if(recipes){
        panel(c,x,y,408,222,30,owned?'#a4f0d3':can?'#fff6e4':'#dbd9e6');
        panel(c,x+13,y+13,55,52,20,ink);
        text(c,String(i+1),x+40,y+41,35,'#fff');
        text(c,name,x+225,y+43,36);
        recipes.forEach((id,j)=>c.drawImage(g.plates[id],x+67+j*140,y+56,123,112));
        panel(c,x+82,y+163,244,51,25,owned?'#176953':can?'#ffc851':'#726a81');
        text(c,owned?'購入ずみ':'¥'+cost.toLocaleString(),x+204,y+192,32,owned||!can?'#fff':ink);
        return;
      }
      panel(c,x,y+9,548,218,32,'#15142d');
      panel(c,x,y,548,218,32,owned?'#a4f0d3':can?'#fff6e4':'#dbd9e6');
      panel(c,x+15,y+14,64,62,22,ink);
      text(c,String(i+1),x+47,y+47,39,'#fff');
      if(art)c.drawImage(g.plates[art],x+22,y+48,154,154);

      text(c,name,x+344,y+54,42);
      text(c,hint,x+344,y+108,i<3?25:33);
      panel(c,x+206,y+140,274,60,28,owned?'#176953':can?'#ffc851':'#726a81');
      text(c,owned?'購入ずみ':'¥'+cost.toLocaleString(),x+343,y+173,36,owned||!can?'#fff':ink);
    });
    text(c,g.shopTime>0?g.shopNote:'1 ～ 7 で購入　•　お金は 次の営業に 持ちこせるよ',960,886,39,'#fff');
    panel(c,588,936,744,86,43,'#54dfbc');
    text(c,'Enter    '+(g.level===0?'ランチ':'夜の営業')+' へ  ▶',960,983,46);
  }
  return {reset,earn,buy,menu,draw};
})();
