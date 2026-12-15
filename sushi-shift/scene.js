// Orthographic sushi bar. All coordinates use the kit's four-unit floor tiles.
async function buildShop(){
  const T=THREE, loader=new T.GLTFLoader(), models={};
  await Promise.all(Object.entries(window.sushiModels).map(async ([name,data])=>{
    models[name]=await loader.parseAsync(JSON.stringify(data),'');
  }));
  delete window.sushiModels;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-10,10,5.625,-5.625,.1,80);
  camera.position.set(0,13,30);
  camera.lookAt(0,1.45,0);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setSize(Math.min(1600,Math.max(960,innerWidth)),Math.min(1600,Math.max(960,innerWidth))*9/16);
  renderer.setClearColor(0xf7be75);
  const sun=new T.DirectionalLight(0xffebcd,1.93);
  sun.position.set(-4,9,6);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-12,right:12,bottom:-10,top:10,near:.1,far:30});
  sun.shadow.normalBias=.022;
  sun.shadow.bias=-.00025;
  scene.add(sun,new T.HemisphereLight(0xfffaff,0xffcca3,1.55));
  const box=o=>new T.Box3().setFromObject(o);
  const size=o=>box(o).getSize(new T.Vector3());
  function place(n,x,y,z,scale=1,angle=0){
    const obj=models[n].scene.clone();
    obj.scale.multiplyScalar(scale);
    obj.rotation.y=angle;
    const bounds=box(obj), center=bounds.getCenter(new T.Vector3());
    obj.position.add(new T.Vector3(x-center.x,y-bounds.min.y,z-center.z));
    if(n==='Environment_Stool'){
      const seat=new T.Mesh(new T.CylinderGeometry(.59,.59,.15,24),new T.MeshStandardMaterial({color:0xbb1e24}));
      seat.position.set(x,.89,z);scene.add(seat);
    }
    scene.add(obj);
    return obj;
  }
  const env=(n,...args)=>place('Environment_'+n,...args);
  const food=(n,...args)=>place('Food_'+n,...args);
  const shadowGeo=new T.CircleGeometry(1,32),shade=new T.MeshBasicMaterial({color:0x541c23,transparent:true,opacity:.22,depthWrite:false});
  function shadow(x,y,z,w,d){
    const s=new T.Mesh(shadowGeo,shade);
    s.rotation.x=-Math.PI/2;s.scale.set(w,d,1);s.position.set(x,y+.015,z);scene.add(s);
    return s;
  }
  for(let x=-12;x<=12;x+=4){
    for(let z=-4;z<=16;z+=4){
      const tile=place(z<=0&&Math.abs(x)<=4?'Floor_Kitchen1':'Floor_Wood',x,0,z);
      tile.position.y-=size(tile).y;
    }
    place(Math.abs(x)>=8?'Wall_Shoji':'Wall_Normal',x,0,-6);
  }
  for(const side of [-1,1]){
    place('Decoration_WallLight',side*8.9,2.6,-4.9,1.25);
    const table=env('Table',side*8,0,-1);
    env('Chair1',side*8,0,-2.5);
    shadow(side*8,0,-1,1.45,1);
    food(side<0?'Ramen':'Dango',side*8,size(table).y,-1,1.25);
    env('Bottles',side*6.6,0,-3.6,1.15);
    env('Stool',side*1.15,0,3.2);
    env('Stool',side*3.7,0,3.2);
    shadow(side*1.15,0,3.2,.68,.52);
    shadow(side*3.7,0,3.2,.68,.52);
  }
  for(const x of [-4,0,4])env('Counter_Straight',x,0,1.2);
  for(const x of [-4,0])env('Counter_Drawers',x,0,-4.5);
  env('Fridge',5,0,-4.6);
  env('Oven',2.9,0,-4.4,.9);
  env('Pot_1_Filled',2.9,2,-4.45);
  env('Cabinet_Shelves',-1.6,3.25,-5.1,.92,Math.PI);
  env('Cabinet_Doors',1.95,3.25,-5.1,.87);
  for(let i=0;i<5;i++)env('Plate',-2.6,3.38+i*.095,-4.77);
  place('Decoration_Bamboo',-5.3,1.92,-4.55,.8);
  place('Decoration_SakuraTree',6.85,0,-2,.65);
  place('FoodIngredient_Cucumber',-.7,1.92,-4.3);
  place('FoodIngredient_Avocado',0,1.92,-4.3);
  env('Pot_1_Filled',-3.9,1.92,-4.5);
  const top=1.92;
  for(const x of [-5.25,5.25]){
    shadow(x,top,1.2,.75,.63);food('Ramen',x,top,1.2,1.38);
  }
  food('Dango',-4,top,1.35,1.25);
  env('Bowl',-3.15,top,1.2,1.4);
  for(let j=-1;j<=1;j++)place('FoodIngredient_Rice',-3.15+j*.22,top+.47,1.2,.76);
  const display=[env('CuttingTable',0,top,1.2)];
  const board=makeBoard(T,scene);
  ['Roll','SalmonRoll','TamagoNigiri'].forEach((n,i)=>display.push(food(n,(i-1)*.61,top+.15,1.25,1.14)));
  env('CuttingTable',3.95,top,1.2,.85);
  ['MaguroNigiri','SalmonNigiri'].forEach((n,i)=>food(n,3.62+i*.64,top+.13,1.2,1.38));
  function actor(n,x,y,z,height,angle){
    const model=models[n],obj=T.SkeletonUtils.clone(model.scene),mix=new T.AnimationMixer(obj);
    const clips=Object.fromEntries(model.animations.map(a=>[a.name,mix.clipAction(a)]));
    let action;
    function play(name){
      const next=clips[name]||clips.Idle;
      if(action!==next){action?.fadeOut(.15);action=next.reset().fadeIn(.15).play()}
    }
    obj.traverse(m=>{
      if(m.isSkinnedMesh){m.frustumCulled=false;
        if(m.material.name==='Skin')m.material.color.set(0xe6a06b);
        if(m.material.name==='Face')m.material.color.set(0x312028);
      }
    });
    play('Idle');mix.update(.3);
    obj.updateMatrixWorld(true);
    obj.traverse(m=>{if(m.isSkinnedMesh){m.skeleton.update();m.computeBoundingBox()}});
    obj.scale.multiplyScalar(height/size(obj).y);
    obj.position.y+=y-box(obj).min.y;
    obj.position.x=x;obj.position.z=z;obj.rotation.y=angle;
    scene.add(obj);
    function pose(fraction){
      action.time=fraction*action.getClip().duration;
    }
    return {obj,play,mix,pose};
  }
  const panda=actor('Panda',0,0,-.46,3.98,0);
  const helper=actor('Chef_Female',-4.25,0,-2.46,3.72,-.35);
  const diners=['Blond','Grey'].map((color,i)=>actor('Rabbit_'+color,i?8:-8,.25,-2.12,3.2,i?-.45:.45));
  const seats=['Cyan','Pink'].map((color,i)=>{
    const side=i?1:-1;
    const guest=actor('Rabbit_'+color,side*3.7,.36,3.38,3.48,-side*2.3);
    return {guest,side};
  });
  scene.traverse(m=>{
    if(m.isMesh && m.material!==shade){m.castShadow=true;m.receiveShadow=true}
  });
  // Cache small transparent views of the same dishes for the moving plates.
  function plateArt(){
    const shots={},stage=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,20);
    stage.add(new T.HemisphereLight(0xffffff,0xffe2c8,2),sun.clone());
    cam.position.set(-2,3,5);cam.lookAt(0,0,0);
    renderer.setSize(192,192);renderer.setClearColor(0,0);
    for(const [key,name] of Object.entries({ramen:'Food_Ramen',sushi:'Food_SalmonNigiri',rice:'FoodIngredient_Rice',
        egg:'Food_TamagoNigiri',tuna:'Food_MaguroNigiri',cucumber:'FoodIngredient_Cucumber',salmon:'Food_SalmonRoll'})){
      const model=models[name].scene.clone();
      model.scale.multiplyScalar(1.7/Math.max(...size(model).toArray()));
      model.position.sub(box(model).getCenter(new T.Vector3()));
      stage.add(model);renderer.render(stage,cam);stage.remove(model);
      const sprite=document.createElement('canvas');sprite.width=sprite.height=192;
      sprite.getContext('2d').drawImage(renderer.domElement,0,0);shots[key]=sprite;
    }
    renderer.setClearColor(0xf7be75,1);
    return shots;
  }
  const plates=plateArt();
  // Expand the kitchen into the margins on classroom displays.
  let last=0,aspect=0;
  function resize(g){
    const view=g.vw();
    if(aspect!==view.w/view.h){
      aspect=view.w/view.h;
      const width=Math.min(1600,Math.max(960,innerWidth));
      renderer.setSize(width,Math.min(1440,Math.round(width/aspect)));
      camera.left=-view.w/192;camera.right=-camera.left;
      camera.top=view.h/192;camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
    }
    return view;
  }
  return (g,ctx)=>{
    g.plates=plates;
    const dt=Math.min(.1,g.t-last);last=g.t;
    const job=g.jobs[g.focus];
    sun.color.setHex([0xffebcd,0xfff6ec,0xffad7d][g.level]);
    sun.position.x=[-5,0,5][g.level];
    const view=resize(g), zoom=board(g,camera,dt);
    display.forEach(m=>m.visible=zoom<=.012 && !g.jobs.some(a=>a?.phase>=3));
    panda.play(g.demo?'Wave':job?.phase===2?(job.index===5?'Chop_Loop':'Assembly_Loop'):job?.phase===3?'Yes':'Idle');
    panda.obj.position.x+=((g.demo||zoom>.01?0:(g.focus?1:-1)*1.45)-panda.obj.position.x)*dt*6;
    panda.obj.rotation.y=g.demo||zoom>.01?0:(g.focus?1:-1)*.38;
    helper.obj.rotation.y=.38+Math.sin(g.t*.85)*.48;
    for(const a of diners)a.play('Sitting_Eating');
    seats.forEach(({guest,side},i)=>{
      const order=g.jobs[i],travel=order?Math.max(0,1-order.age/1.6):Math.min(1,g.wait[i].away/1.6);
      guest.obj.position.x=side*(3.7+travel*8);
      guest.obj.rotation.y=side*(travel?(order?-1.57:1.57):-2.25);
      guest.play(travel?'Walk':order?.phase>=4?'Sitting_Eating':'Sitting_Idle');
    });
    const working=job?.phase===2;
    // Play one stroke per key, holding the pose between beats.
    if(working){
      const p=job.prep;
      const stroke=Math.min(1,(g.playT-p.stroke)/.34);
      panda.pose(.08+.78*stroke);
      panda.mix.update(dt);
    }else panda.mix.update(dt);
    for(const a of [helper,...diners,...seats.map(s=>s.guest)])a.mix.update(dt*g.speed);
    renderer.render(scene,camera);
    ctx.drawImage(renderer.domElement,view.x,view.y,view.w,view.h);
  };
}
