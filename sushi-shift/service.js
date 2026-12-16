// Full restaurant dialogue and a cash register challenge. The register uses whole hundreds of yen.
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
    function cue(role,phase,t,meaning,kind='talk'){
      rows.push({role,phase,t,meaning,kind});
    }
    const unit=t=>lesson.sentences.find(s=>s.t===t).t;
    const pick=serial%6;
    const openings=[
      [unit('What would you like?'),'何になさいますか？'],
      ['Welcome!','いらっしゃいませ！'],
      ['Are you ready to order?','ご注文はお決まりですか？'],
      ['What can I get you?','何をお持ちしましょうか？'],
      ['Good evening!','こんばんは！'],
      ['What would you like to eat?','何を食べたいですか？']
    ];
    cue(staff,0,...openings[dialogue]);
    const requests=[
      unit("I'd like pizza.").replace('pizza',order),
      order[0].toUpperCase()+order.slice(1)+', please.',
      'Can I have '+order+'?',
      unit("I'd like spaghetti, please.").replace('spaghetti',order),
      'May I have '+order+'?',
      "I'll have "+order+'.'
    ];
    const meanings=['をください。','をお願いします。','をもらえますか？','をお願いします。','をいただけますか？','にします。'];
    cue(guest,1,requests[dialogue],ja+meanings[dialogue]);
    const prep=(t,meaning)=>cue('料理',2,t,meaning,'prep');
    if(food.steps)food.steps.forEach(([t,ja])=>prep(t,ja));
    else{
      prep('rice','ご飯');
      prep(word,dish>=6?ja:TM.data.words[word].ja);
      prep(food.roll?'roll':'press',food.roll?'巻く':'にぎる');
      prep('cut','切る');
    }
    if(drink){
      const d=drink.word;
      const extra=[d[0].toUpperCase()+d.slice(1)+', please.',"I'd like "+d+', too.','Can I have '+d+'?','And '+d+', please.'];
      cue(guest,3,extra[[1,2,4,5].indexOf(pick)]||extra[0],drink.ja+'もお願いします。','drink');
    }else if(pick===3)cue(staff,3,'Enjoy your meal!','ごゆっくりどうぞ！');
    else cue(staff,3,unit('Here you are.'),'はい、どうぞ。');
    if(pick===0)cue(guest,4,unit('How much is it?'),'いくらですか？');
    if(pick===4)cue(guest,4,'How much is that?','それはいくらですか？');
    const total=price===1000?'one thousand':numbers[price/100]+' hundred';
    // Always say the price before any change is counted.
    cue(staff,4,(pick===3?'That comes to ':"It's ")+total+' yen.',price+'円です。','total');
    if(change){
      // The guest hands over a note, so the sum on the register makes sense.
      cue(guest,4,'Here you are.','はい、'+paid+'円です。','pay');
      const answer=numbers[change/100];
      cue(staff,5,answer[0].toUpperCase()+answer.slice(1)+' hundred yen.',change+'円です。','count');
      cue(staff,6,pick===1?'Here you go.':pick===3?'Thank you very much!':"Here's your change.",
        pick===1?'はい、どうぞ。':pick===3?'どうもありがとうございます！':'おつりです。','change');
    }else{
      if(pick===5)cue(guest,6,'Here you are.','はい、どうぞ。','exact');
      else cue(guest,6,unit('Thank you.'),'ありがとう。','exact');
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
    card(c,525,233,870,307,'#fff7db');
    const cols=[
      ['おあずかり','¥'+a.paid],['お会計','¥'+a.price],
      ['おつり',revealed?'¥'+a.change:'¥ ?']
    ];
    cols.forEach(([label,value],i)=>{
      const x=691+269*i;
      text(c,label,x,288,34);
      text(c,value,x,359,66,i===2?'#007963':ink);
    });
    text(c,'−',826,359,55);text(c,'=',1094,359,54);
    if(counting){
      text(c,'おつりは？　○○ hundred yen.',960,453,41);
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
    if(counting||a.phase===6){
      c.save();c.translate(960,TM.settings.keyboard?359:390);
      const t=TM.settings.reduceMotion?1:Math.min(1,a.since*4);
      const z=.9+.1*t;
      c.scale(z,z);c.translate(-960,-390);
      till(c,a);c.restore();
    }
    const recall=TM.mode()==='ja2en';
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
