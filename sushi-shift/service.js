// Short turns inside complete model sentences. The register uses whole hundreds of yen.
const Service=(()=>{
  const D=TM.draw, ink=TM.C.ink, staff='店員', guest='お客さん';
  const lesson=TM.data.decks['nh5-u6'];
  const numbers=['zero','one','two','three','four','five','six','seven','eight','nine'];
  const drinks=[
    {word:'tea',ja:'お茶',price:100,color:0x92b743},
    {word:'juice',ja:'ジュース',price:200,color:0xff8d21},
    {word:'water',ja:'水',price:0,color:0x68d5fb},
    {word:'milk',ja:'牛乳',price:100,color:0xfff5df}
  ];
  function shift(){
    // Short shifts include a cash transaction, a drink and an exact payment.
    const sides=TM.U.shuffle([...drinks]);
    // Keep the second bill below ¥1,000 even for an ¥800 dish.
    if(sides[0].price===200)[sides[0],sides[1]]=[sides[1],sides[0]];
    return [null,sides[0],sides[1],null,sides[2],sides[3]];
  }
  function make(dish,serial,drink,dialogue=serial%6){
    const food=Kitchen.menu[dish], {word,order,ja}=food;
    const price=food.price+(drink?.price||0);
    const paid=serial%3===2?price:1000,change=paid-price;
    const rows=[];
    function cue(role,phase,line,t,meaning,kind='talk'){
      const pos=line.indexOf(t);
      if(pos<0)throw Error('Missing phrase in '+line);
      rows.push({role,phase,line,t,meaning,kind,pos});
    }
    const unit=t=>lesson.sentences.find(s=>s.t===t).t;
    const pick=serial%6;
    const openings=[
      [unit('What would you like?'),'like','何になさいますか？'],
      ['Welcome!','Welcome','いらっしゃいませ！'],
      ['Are you ready?','ready','ご注文はお決まりですか？'],
      [unit('What would you like?'),'What','何になさいますか？'],
      ['Hello!','Hello','こんにちは！'],
      ['What would you like to eat?','eat','何を食べたいですか？']
    ];
    cue(staff,0,...openings[dialogue]);
    const polite=dialogue%2===1;
    const line=polite?unit("I'd like spaghetti, please.").replace('spaghetti',order):unit("I'd like pizza.").replace('pizza',order);
    const target=[food.roll?'roll':'sushi','please',"I'd like",food.roll?'roll':'sushi',word,'like'][dialogue];
    cue(guest,1,line,target,ja+'をお願いします。');
    const prep=(t,meaning)=>cue('料理',2,t,t,meaning,'prep');
    prep('rice','ご飯');
    prep(word,TM.data.words[word].ja);
    prep(food.roll?'roll':'press',food.roll?'巻く':'にぎる');
    prep('cut','切る');
    if(drink){
      cue(guest,3,drink.word[0].toUpperCase()+drink.word.slice(1)+', please.',
        drink.word[0].toUpperCase()+drink.word.slice(1),drink.ja+'もお願いします。','drink');
    }else{
      cue(staff,3,unit('Here you are.'),pick===0?'Here':'you are','はい、どうぞ。');
    }
    if(pick===0||pick===4)cue(guest,4,unit('How much is it?'),'much','いくらですか？');
    const total=price===1000?'one thousand':numbers[price/100]+' hundred';
    const priceWord=price===1000?'thousand':numbers[price/100];
    if(!change||pick===3)cue(staff,4,"It's "+total+' yen.',pick===3&&price<1000?'hundred':priceWord,price+'円です。','total');
    if(change){
      const answer=numbers[change/100];
      cue(staff,5,answer[0].toUpperCase()+answer.slice(1)+' hundred yen.',answer[0].toUpperCase()+answer.slice(1),change+'円','count');
      const phrase=pick===0||pick===4?"Here's your change.":'Your change is '+answer+' hundred yen.';
      cue(staff,6,phrase, pick===1?'yen':pick===3?'Your':'change',
        phrase.startsWith('Here')?'おつりです。':'おつりは'+change+'円です。','change');
    }else{
      if(pick===5)cue(guest,6,'Here you are.','are','はい、どうぞ。','exact');
      else cue(guest,6,unit('Thank you.'),'Thank','ありがとう。','exact');
    }
    const choices=[change/100];
    for(const n of TM.U.shuffle([1,2,3,4,5])){
      if(choices.length===3)break;
      if(!choices.some(x=>numbers[x][0]===numbers[n][0]))choices.push(n);
    }
    return {rows,price,paid,change,drink,choices:TM.U.shuffle(choices)};
  }

  function card(c,x,y,w,h,fill,r=32){
    const path=D.P.rr(x,y,w,h,r);
    c.fillStyle=fill;c.fill(path);c.strokeStyle=ink;c.lineWidth=7;c.stroke(path);
  }
  function text(c,t,x,y,size,color=ink){
    D.text(c,t,x,y,{size,color});
  }
  function till(c,a){
    const counting=a.kind==='count',exact=!a.change;
    const revealed=!counting||a.typer.errors>0||a.typer.pos>0;
    card(c,525,211,870,342,'#fff7db');
    const cols=[
      ['おあずかり','¥'+a.paid],['お会計','¥'+a.price],
      ['おつり',revealed?'¥'+a.change:'¥ ?']
    ];
    cols.forEach(([label,value],i)=>{
      const x=691+269*i;
      text(c,label,x,271,34);
      text(c,value,x,340,66,i===2?'#007963':ink);
    });
    text(c,'−',826,338,55);text(c,'=',1094,338,54);
    if(counting){
      text(c,'おつりは いくら？　英語で タイプ！',960,453,41);
    }else if(exact){
      D.pill(c,675,408,570,84,'#bbf1ca');
      text(c,'Exact change!　ぴったり！',960,455,40);
    }else{
      const n=a.change/100;
      for(let i=0;i<n;i++){
        const x=960+(i-(n-1)/2)*105,y=449-34*Math.sin(Math.min(1,Math.max(0,a.since*3-i*.18))*Math.PI);
        D.pill(c,x-46,y-46,92,92,'#ffcc4d',{stroke:ink,lw:6});
        D.pill(c,x-35,y-35,70,70,'#ffe79a',{stroke:'#eea730',lw:4});
        text(c,'100',x,y+4,34);
      }
    }
  }
  function draw(g,c,a){
    const counting=a.kind==='count';
    if(counting||a.phase===6)till(c,a);
    if(a.phase===2)return;
    const recall=TM.mode()==='ja2en';
    const blank=recall||counting;
    const answer=blank?'_____':a.t;
    const left=a.line.slice(0,a.pos), right=a.line.slice(a.pos+a.t.length);
    const y=TM.settings.keyboard?607:631;
    c.save();
    const font=D.FONT_WORD(48,700);
    c.font=font;
    const widths=[left,answer,right].map(t=>c.measureText(t).width);
    const w=widths.reduce((s,v)=>s+v,0);
    c.translate(960,y);
    const scale=Math.min(1,1280/(w+96));c.scale(scale,scale);
    card(c,-w/2-42,-45,w+84,90,'#fffbef',36);
    let x=-w/2;
    [left,answer,right].forEach((t,i)=>{
      D.text(c,t,x,0,{align:'left',font,color:i===1?'#007965':ink});
      x+=widths[i];
    });
    c.restore();
    if(counting&&!recall&&!a.typer.errors&&!a.typer.pos){
      const cy=TM.settings.keyboard?740:814;
      a.choices.forEach((n,i)=>{
        const x=960+(i-1)*272;
        card(c,x-125,cy-54,250,108,'#fff',42);
        text(c,numbers[n],x,cy+5,54);
      });
      return true;
    }
    return false;
  }
  return {make,shift,draw};
})();
