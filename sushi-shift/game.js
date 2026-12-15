'use strict';
// Each menu entry supplies the order, its translation and two preparation steps.
const menu = [
  ['SalmonNigiri','salmon sushi','サーモン','Shape the rice.','ご飯をにぎる。','Add the salmon.','サーモンをのせる。'],
  ['EbiNigiri','shrimp sushi','えび','Shape the rice.','ご飯をにぎる。','Add the shrimp.','えびをのせる。'],
  ['MaguroNigiri','tuna sushi','まぐろ','Shape the rice.','ご飯をにぎる。','Add the tuna.','まぐろをのせる。'],
  ['TamagoNigiri','egg sushi','たまご','Shape the rice.','ご飯をにぎる。','Add the egg.','たまごをのせる。'],
  ['SalmonRoll','a salmon roll','サーモン巻き','Spread the rice.','ご飯を広げる。','Roll it up.','くるくる巻く。'],
  ['Ramen','ramen','ラーメン','Boil the noodles.','めんをゆでる。','Pour in the broth.','スープを注ぐ。']
];
const customers = ['Kimono_Female','Casual_Male','Casual2_Female','Suit_Male'];
const $ = id => document.getElementById(id);
const modal = document.querySelector('dialog');
let orders, lines, position, step, count, hits, misses, points, started, elapsed, last;
let rush = false, sound = true, audio;
function tone(freq) {
  if (!sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.frequency.value = freq;
  gain.gain.value = .065;
  gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.14);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime+.15);
}
function shuffle(items) {
  const copy = [...items];
  for(let i=copy.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
}
function shift() {
  orders = shuffle(menu);
  count = hits = misses = points = elapsed = 0;
  started = false;
  $('mode').disabled = false;
  $('mode').textContent = rush ? 'Rush · 3 min ⇄' : 'Practice · No timer ⇄';
  $('help').textContent = 'Type to start · 大文字・小文字どちらでもOK';
  arrive();
}
function arrive() {
  step = 0;
  const [,name,jp,a,b,c,d] = orders[count];
  const requests = [
    [name[0].toUpperCase()+name.slice(1)+', please.',jp+'をください。'],
    ['Can I have '+name+'?',jp+'をもらえますか？'],
    ["I'd like "+name+', please.',jp+'をお願いします。'],
    ['May I have '+name+'?',jp+'をいただけますか？']
  ];
  lines = [
    ['Staff',...[
      ['Welcome!','いらっしゃいませ！'],
      ['Are you ready to order?','ご注文はお決まりですか？'],
      ['What would you like?','何になさいますか？'],
      ['What can I get you?','何をお持ちしましょうか？']
    ][count]],
    ['Customer',...requests[count]],
    ['Staff','Coming right up!','すぐにお持ちします！'],
    ['Chef',a,b],['Chef',c,d],
    ['Staff','Here you are.','どうぞ。'],
    ['Customer',...(count%2 ? ['It looks delicious!','おいしそう！'] : ['Thank you!','ありがとう！'])],
    ['Staff','Enjoy your meal!','ごゆっくりどうぞ！']
  ];
  $('guest').src = 'art/'+customers[count]+'.webp';
  animate('guest','enter');
  $('number').textContent = 'ORDER 0'+(count+1);
  $('dish').textContent = name.replace(/^a /,'').replace(/^./,x=>x.toUpperCase());
  show();
}
function animate(id,cls){
  const el = $(id);
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
function show(){
  position = 0;
  const [role,,jp] = lines[step];
  $('served').textContent = count+'/4';
  $('score').textContent = points;
  $('steps').innerHTML = '<i class="done"></i>'.repeat(step)+'<i></i>'.repeat(lines.length-step);
  $('role').textContent = role+' · '+({Staff:'店員',Customer:'お客さん',Chef:'料理人'})[role];
  $('role').classList.toggle('customer',role==='Customer');
  $('action').textContent = ['Greet','Order','Confirm','Prepare','Finish','Serve','Respond','Farewell'][step];
  $('hint').textContent = jp;
  const food = $('food');
  document.querySelector('.bar').classList.toggle('served',step>=6); food.hidden = step<4 || (step===4 && orders[count][0]==='Ramen');
  if(step>=4){
    food.src = 'art/'+(step===4 && orders[count][0]!=='Ramen' ? 'FoodIngredient_Rice':'Food_'+orders[count][0])+'.webp';
    animate('food','pop');
  }
  paint();
  clock();
}
function paint(){
  const phrase = lines[step][1];
  const done=document.createElement('span'), current=document.createElement('mark');
  done.textContent=phrase.slice(0,position);
  current.textContent=phrase[position]===' ' ? '␣' : phrase[position];
  $('line').replaceChildren(done,current,phrase.slice(position+1));
  $('line').classList.remove('bad');
}
function type(key){
  if(modal.open || key.length!==1)return;
  const phrase=lines[step][1];
  if(!started){
    started=true;
    last=performance.now();
    $('mode').disabled=true;
    $('mode').textContent=rush?'Rush · 3 min':'Practice';
    $('help').textContent='␣ Space · Esc Pause · 間違えたらもう一度';
  }
  if(key.replace('’',"'").toLowerCase()!==phrase[position].toLowerCase()){
    misses++;
    $('line').classList.add('bad');
    tone(145);
    return;
  }
  hits++;
  if(++position<phrase.length){tone(410+position*9);paint();return}
  points+=10;
  if(++step===lines.length){
    points+=50;
    count++;
    tone(1040);
    if(count===4){
      $('served').textContent='4/4';
      $('score').textContent=points;
      return popup(true);
    }
    arrive();
  }else{
    tone(780);
    show();
  }
}
function clock(){
  if(modal.open)return;
  if(started){
    const now=performance.now();
    elapsed+=(now-last)/1000;
    last=now;
  }
  $('time').textContent=rush ? Math.max(0,Math.ceil(180-elapsed))+' s' : 'Step '+(step+1)+' / '+lines.length;
  if(rush && elapsed>=180)popup(true);
}
function popup(final){
  if(modal.open)return;
  modal.querySelector('h2').textContent=final?(count===4?'Shift complete!':"Time’s up!"):'Paused';
  modal.querySelector('p').textContent=count+'/4 served · '+points+' points · '+(hits+misses?Math.floor(1000*hits/(hits+misses))/10+'% accuracy':'Ready');
  $('resume').hidden=final;
  modal.showModal();
}
function resume(){
  last=performance.now();
  modal.close();
  $('keys').focus();
}
$('pause').onclick=()=>popup(false);
$('resume').onclick=resume;
$('restart').onclick=()=>{resume();shift()};
modal.oncancel=e=>{e.preventDefault();if(!$('resume').hidden)resume()};
$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'Sound on':'Sound off';tone(600);$('keys').focus()};
$('mode').onclick=()=>{rush=!rush;shift();$('keys').focus()};
document.addEventListener('keydown',e=>{
  if(modal.open || e.ctrlKey || e.metaKey || e.altKey || e.isComposing)return;
  if(e.key==='Escape'){e.preventDefault();popup(false);return}
  if(e.key.length===1){
    if(e.target.tagName==='BUTTON' && e.key===' ')return;
    e.preventDefault();
    if(!e.repeat)type(e.key);
  }
});
$('keys').oninput=e=>{
  if(!e.isComposing && e.inputType==='insertText' && e.data)type(e.data);
  e.target.value='';
};
document.addEventListener('visibilitychange',()=>{if(document.hidden && started)popup(false)});
shift();
setInterval(clock,100);

