// Orthographic sushi bar. All coordinates use the kit's four-unit floor tiles.
async function buildShop(){
  const T=THREE, loader=new T.GLTFLoader(), models={};
  await Promise.all(Object.entries(window.sushiModels).map(async ([name,data])=>{
    models[name]=await loader.parseAsync(JSON.stringify(data),'');
  }));
  // School Chromebooks are limited by per-pixel shading. Use matte materials throughout.
  const matte=new Map();
  for(const {scene:root} of Object.values(models))root.traverse(m=>{
    const old=m.material;
    if(!old?.isMeshStandardMaterial)return;
    if(!matte.has(old)){
      const mat=new T.MeshLambertMaterial();
      for(const k of ['name','map','alphaMap','transparent','opacity','alphaTest','side','vertexColors','flatShading','emissiveMap','depthWrite'])mat[k]=old[k];
      mat.color.copy(old.color);mat.emissive.copy(old.emissive);
      matte.set(old,mat);
    }
    m.material=matte.get(old);
  });
  // Four blended shadow samples in place of the engine's wide blur.
  T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace(
    /#if defined\( SHADOWMAP_TYPE_PCF \)[\s\S]*?#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)/,
    `#if defined( SHADOWMAP_TYPE_PCF )
      vec2 cell=shadowCoord.xy*shadowMapSize-.5,f=fract(cell),px=1./shadowMapSize,at=(floor(cell)+.5)*px;
      shadow=mix(
        mix(texture2DCompare(shadowMap,at,shadowCoord.z),texture2DCompare(shadowMap,at+vec2(px.x,0.),shadowCoord.z),f.x),
        mix(texture2DCompare(shadowMap,at+vec2(0.,px.y),shadowCoord.z),texture2DCompare(shadowMap,at+px,shadowCoord.z),f.x),f.y);
    #elif defined( SHADOWMAP_TYPE_PCF_SOFT )`);
  // Slow machines step down: smaller 3D picture, then half-rate 3D. Text stays sharp.
  // Each visit retries one step better than last time.
  const tiers=[{scale:1,every:1,shade:2},{scale:.8,every:1,shade:3},{scale:.64,every:2,shade:2},{scale:.5,every:2,shade:3}];
  const tierKey='sushi-shift.picture.v1',saved=Math.min(3,Math.max(0,TM.store.get(tierKey,0)|0));
  let tier=Math.max(0,saved-1),clock=0,spent=0,counted=-60;
  function pace(g){
    const now=performance.now(),ms=now-clock;clock=now;
    if(g.state==='paused'||document.hidden||ms>400||tier===3)return;
    if(++counted<=0)return;
    spent+=ms;
    if(counted<45)return;
    if(spent/counted>22){tier++;aspect=0;counted=-20;TM.store.set(tierKey,tier)}
    else counted=0;
    spent=0;
  }
  delete window.sushiModels;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-10,10,5.625,-5.625,.1,80);
  camera.position.set(0,13,30);
  camera.lookAt(0,1.45,0);
  const renderer=new T.WebGLRenderer({antialias:saved<2,alpha:true});
  renderer.setSize(Math.min(1600,Math.max(960,innerWidth)),Math.min(1600,Math.max(960,innerWidth))*9/16);
  renderer.setClearColor(0xf7be75);
  const sun=new T.DirectionalLight(0xffebcd,1.93);
  sun.position.set(-4,9,6);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-12,right:12,bottom:-10,top:10,near:.1,far:30});
  sun.shadow.normalBias=.022;
  sun.shadow.bias=-.00025;
  const ambient=new T.HemisphereLight(0xfffaff,0xffcca3,1.55);
  scene.add(sun,ambient);
  const lights=[],still=new Set(),meals=[];
  const halo=document.createElement('canvas');halo.width=halo.height=128;
  const h=halo.getContext('2d'),fade=h.createRadialGradient(64,64,0,64,64,64);
  fade.addColorStop(0,'#ffed9dbb');fade.addColorStop(.4,'#ff893c4d');fade.addColorStop(1,'#ff650000');
  h.fillStyle=fade;h.fillRect(0,0,128,128);
  const glowMap=new T.CanvasTexture(halo);
  function lantern(x,y,z,scale){
    const lamp=place('Decoration_WallLight',x,y,z,scale);
    const bulb=new T.PointLight(0xffaa54,0,8,1.6);
    bulb.position.set(x,y+scale*.85,z+1.03);
    const glow=new T.Sprite(new T.SpriteMaterial({map:glowMap,blending:T.AdditiveBlending,depthWrite:false}));
    glow.position.copy(bulb.position);glow.scale.setScalar(3.2*scale);
    scene.add(glow,bulb);lights.push({lamp,bulb,glow});
  }
  const box=o=>new T.Box3().setFromObject(o);
  const size=o=>box(o).getSize(new T.Vector3());
  function place(n,x,y,z,scale=1,angle=0){
    const obj=models[n].scene.clone();
    obj.scale.multiplyScalar(scale);
    obj.rotation.y=angle;
    const bounds=box(obj), center=bounds.getCenter(new T.Vector3());
    obj.position.add(new T.Vector3(x-center.x,y-bounds.min.y,z-center.z));
    if(n==='Environment_Stool'){
      const seat=new T.Mesh(new T.CylinderGeometry(.59,.59,.15,24),new T.MeshLambertMaterial({color:0xbb1e24}));
      seat.position.set(x,.89,z);scene.add(seat);
    }
    scene.add(obj);still.add(obj);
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
  for(let x=-16;x<=16;x+=4){
    for(let z=-4;z<=16;z+=4){
      const tile=place(z<=0&&Math.abs(x)<=4?'Floor_Kitchen1':'Floor_Wood',x,0,z);
      tile.position.y-=size(tile).y;
    }
    place(Math.abs(x)>=8?'Wall_Shoji':'Wall_Normal',x,0,-6);
  }
  for(const side of [-1,1]){
    lantern(side*8.9,2.6,-4.9,1.25);
    lantern(side*4.68,3.6,-4.1,.8);
    const table=env('Table',side*8,0,-1);
    env('Chair1',side*8,0,-2.5);
    shadow(side*8,0,-1,1.45,1);
    meals.push(food(side<0?'Ramen':'Dango',side*8,size(table).y,-1,1.25));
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
  const board=makeBoard(T,scene,specials(T,scene,models));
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
  const server=actor('Rabbit_Purple',4.68,0,-1.1,3.43,-.42);
  const garden=[-1,1].map(side=>place('Decoration_SakuraTree',side*6.38,0,-3.44,1.34));
  const diners=['Blond','Grey'].map((color,i)=>actor('Rabbit_'+color,i?8:-8,.25,-2.12,3.2,i?-.45:.45));
  const seats=['Cyan','Pink'].map((color,i)=>{
    const side=i?1:-1;
    const guest=actor('Rabbit_'+color,side*3.7,.36,3.38,3.48,-side*2.3);
    return {guest,side};
  });
  // The food critic takes the left seat in a top hat and bow tie.
  const critic=actor('Rabbit_Grey',-3.7,.36,3.38,3.9,2.3);
  seats.push({guest:critic,side:-1,critic:true});
  {
    const head=critic.obj.getObjectByName('Head'),at=new T.Vector3();
    critic.obj.updateMatrixWorld(true);head.getWorldPosition(at);
    const cloth=new T.MeshLambertMaterial({color:0x2a2140}),band=new T.MeshLambertMaterial({color:0xd8354a});
    const hat=new T.Group();
    const add=(geo,mat,y)=>{const m=new T.Mesh(geo,mat);m.position.y=y;hat.add(m)};
    add(new T.CylinderGeometry(.62,.62,.07,24),cloth,0);add(new T.CylinderGeometry(.42,.38,.62,24),cloth,.33);add(new T.CylinderGeometry(.395,.395,.13,24),band,.11);
    hat.position.copy(at).add(new T.Vector3(0,1.15,0));
    scene.add(hat);hat.updateMatrixWorld(true);head.attach(hat);
  }
  // Join the furniture that never moves into one mesh per material.
  function bake(){
    const sets=new Map();
    scene.updateMatrixWorld(true);
    for(const obj of still)obj.traverse(m=>{
      if(!m.isMesh||m.isSkinnedMesh||Array.isArray(m.material)||m.matrixWorld.determinant()<0)return;
      const src=m.geometry,geo=new T.BufferGeometry();
      for(const [name,a] of Object.entries(src.attributes)){
        const n=a.itemSize,out=new Float32Array(a.count*n);
        for(let i=0;i<a.count;i++)for(let k=0;k<n;k++)out[i*n+k]=a.getComponent(i,k);
        geo.setAttribute(name,new T.BufferAttribute(out,n));
      }
      geo.setIndex(src.index?Array.from(src.index.array):Array.from({length:src.attributes.position.count},(_,i)=>i));
      geo.applyMatrix4(m.matrixWorld);
      const key=m.material.uuid+Object.entries(geo.attributes).map(([n,a])=>n+a.itemSize).sort();
      if(!sets.has(key))sets.set(key,[]);
      sets.get(key).push({m,geo});
    });
    for(const parts of sets.values()){
      if(parts.length<2)continue;
      const geo=new T.BufferGeometry(),index=[];
      let base=0;
      for(const {geo:g} of parts){
        for(const i of g.index.array)index.push(i+base);
        base+=g.attributes.position.count;
      }
      for(const [name,a] of Object.entries(parts[0].geo.attributes)){
        const out=new Float32Array(base*a.itemSize);
        let at=0;
        for(const {geo:g} of parts){out.set(g.attributes[name].array,at);at+=g.attributes[name].array.length}
        geo.setAttribute(name,new T.BufferAttribute(out,a.itemSize));
      }
      geo.setIndex(index);
      scene.add(new T.Mesh(geo,parts[0].m.material));
      for(const {m} of parts)m.removeFromParent();
    }
  }
  for(const o of [...display,...garden,...meals])still.delete(o);
  bake();
  scene.traverse(m=>{
    if(m.isMesh && m.material!==shade){m.castShadow=true;m.receiveShadow=!m.isSkinnedMesh}
  });
  // Cache small transparent views of the same dishes for the moving plates.
  function plateArt(){
    const shots={},stage=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,20);
    stage.add(new T.HemisphereLight(0xffffff,0xffe2c8,2),sun.clone());
    cam.position.set(-2,3,5);cam.lookAt(0,0,0);
    renderer.setSize(192,192);renderer.setClearColor(0,0);
    function dish(id){
      if(id>=12)return models['Food_'+['Ramen','Dango','Udon','Gyoza'][id-12]].scene.clone();
      const names=['SalmonRoll','MaguroNigiri','Roll','TamagoNigiri',null,'SalmonNigiri','EbiNigiri','OctopusNigiri',null,null,'SeaUrchinRoll',null];
      if(names[id])return models['Food_'+names[id]].scene.clone();
      const group=new T.Group();
      function part(geo,color,x,y,z){
        const o=new T.Mesh(geo,new T.MeshLambertMaterial({color,flatShading:true}));
        o.position.set(x,y,z);group.add(o);return o;
      }
      const disc=(r,h,color,y)=>part(new T.CylinderGeometry(r,r,h,14),color,0,y,0);
      if(id===4){
        disc(.47,.46,0x222b31,0);disc(.415,.47,0xfff6d8,0);
        part(new T.BoxGeometry(.39,.48,.39),0xf52e4c,0,0,0);
        group.rotation.x=.65;
      }else if(id===11){
        disc(.49,.54,0x263638,0);
        for(let i=0;i<19;i++){
          const r=.092*Math.sqrt(i);
          part(new T.IcosahedronGeometry(.119,1),i%2?0xff6123:0xff391a,Math.cos(i*2.4)*r,.395-r*.21,Math.sin(i*2.4)*r);
        }
      }else{
        const color=Kitchen.menu[id].color;
        part(new T.SphereGeometry(.5,14,8),0xfff8de,0,0,0).scale.set(.79,.5,1.42);
        part(new T.BoxGeometry(.81,.17,1.46),color,0,.21,0);
        for(let i=-3;i<=3;i++)part(new T.BoxGeometry(.8,.025,.04),id===8?0xe3dfea:0x58291f,0,.3,i*.19).rotation.y=.14;
        part(new T.BoxGeometry(.82,.55,.19),0x232f34,0,.043,0);
      }
      return group;
    }
    const entries=Kitchen.menu.map((_,i)=>[i,dish(i)]);
    entries.push(['tree',models.Decoration_SakuraTree.scene.clone()],
      ['chef',T.SkeletonUtils.clone(helper.obj)],['server',T.SkeletonUtils.clone(server.obj)]);
    for(const [key,model] of entries){
      const holder=new T.Group();holder.add(model);
      holder.scale.setScalar(1.82/Math.max(...size(holder).toArray()));
      holder.position.sub(box(holder).getCenter(new T.Vector3()));
      stage.add(holder);renderer.render(stage,cam);stage.remove(holder);
      const sprite=document.createElement('canvas');sprite.width=sprite.height=192;
      sprite.getContext('2d').drawImage(renderer.domElement,0,0);shots[key]=sprite;
    }
    renderer.setClearColor(0xf7be75,1);
    return shots;
  }
  const plates=plateArt();
  // Expand the kitchen into the margins on classroom displays.
  let service=0;
  const ground=[...diners,...seats.map(s=>s.guest)].map(a=>a.obj.position.y);
  let last=0,aspect=0,frames=0,shaken=false;
  // The browser layers this canvas under the text, so no frame is copied.
  const shop3d=renderer.domElement;
  shop3d.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;display:block';
  document.body.prepend(shop3d);
  // Shadows refresh every few frames. Both lighting setups compile up front.
  renderer.shadowMap.autoUpdate=false;
  renderer.compile(scene,camera);
  lights.forEach(l=>l.bulb.visible=false);
  renderer.compile(scene,camera);
  function resize(g){
    const view=g.vw();
    if(aspect!==view.w/view.h){
      aspect=view.w/view.h;
      const width=Math.round(Math.min(1600,Math.max(960,innerWidth))*tiers[tier].scale);
      renderer.setSize(width,Math.min(1440,Math.round(width/aspect)),false);
      camera.left=-view.w/192;camera.right=-camera.left;
      camera.top=view.h/192;camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
    }
    return view;
  }
  return (g,ctx)=>{
    g.plates=plates;
    pace(g);
    const before=aspect,view=resize(g),{every,shade}=tiers[tier];
    ctx.clearRect(view.x-20,view.y-20,view.w+40,view.h+40);
    if(shaken||g.fx.shakeT>0){
      const m=ctx.getTransform(),k=innerWidth/ctx.canvas.width;
      shaken=g.fx.shakeT>0;
      shop3d.style.transform=shaken?`translate(${(m.e+view.x*m.a)*k}px,${(m.f+view.y*m.d)*k}px)`:'';
    }
    // Hold the last picture while paused, and slow it down behind full-screen panels.
    frames++;
    if(before===aspect&&(g.t===last||frames%every||(g.breakMode&&!['close','critic','ending'].includes(g.breakMode)&&frames%3)))return;
    const dt=Math.min(.1,g.t-last);last=g.t;
    const job=g.jobs[g.focus];
    const night=g.level===2;
    const blend=1-Math.exp(-dt*3);
    sun.color.lerp(new T.Color([0xffd899,0xfff6ec,0xb1bdff][g.level]),blend);
    sun.intensity+=([2.04,2.22,.73][g.level]-sun.intensity)*blend;
    ambient.intensity+=([1.23,1.65,.88][g.level]-ambient.intensity)*blend;
    ambient.color.lerp(new T.Color(night?0xc9c6ff:0xfffbef),blend);
    for(const {bulb,glow} of lights){
      bulb.intensity+=((night?6.8:0)-bulb.intensity)*blend;
      glow.material.opacity=bulb.intensity/12;
      bulb.visible=night||bulb.intensity>.02;
    }
    sun.position.x=[-5,0,5][g.level];
    const zoom=board(g,camera,dt);
    display.forEach(m=>m.visible=zoom<=.012 && !g.jobs.some(a=>a?.phase>=3));
    panda.play(g.demo||g.breakMode==='ending'?'Wave':job?.phase===2?(job.index===5&&job.dish<12?'Chop_Loop':'Assembly_Loop'):job?.phase===3?'Yes':'Idle');
    panda.obj.position.x+=((g.demo||zoom>.01?0:(g.focus?1:-1)*1.45)-panda.obj.position.x)*dt*6;
    panda.obj.rotation.y=g.demo||zoom>.01?0:(g.focus?1:-1)*.38;
    helper.obj.visible=g.demo||g.owned[0];
    server.obj.visible=g.owned[1];
    server.play(g.jobs.every(Boolean)?'Wave':'Idle');
    server.obj.rotation.y=-.55+.22*Math.sin(g.t);
    garden.forEach(tree=>tree.visible=g.owned[2]);
    helper.obj.rotation.y=.38+Math.sin(g.t*.85)*.48;
    // People start beyond the edge of the picture, however wide it is.
    const edge=camera.right+2;
    // Tables start each service empty. One fills at lunch and both at dinner.
    service=g.opening>0||g.state==='countdown'?0:service+dt*g.speed;
    diners.forEach((a,i)=>{
      const side=i?1:-1,travel=g.demo?0:i<g.level?Math.min(1,Math.max(0,1-(service-2-i*7)/2.4)):1;
      a.obj.visible=travel<1;
      meals[i].visible=travel===0;
      a.obj.position.x=side*(8+travel*Math.max(3,edge-8));
      a.obj.position.y=ground[i]-.25*Math.min(1,travel*6);
      a.obj.rotation.y=travel?-side*1.57:-side*.45;
      a.play(travel?'Walk':'Sitting_Eating');
    });
    seats.forEach(({guest,side,critic:boss},i)=>{
      const floor=ground[2+i];
      i%=2;
      const order=g.jobs[i],travel=order?Math.max(0,1-order.age/1.6):Math.min(1,g.wait[i].away/1.6);
      guest.obj.visible=travel<1&&(i===1||!!boss===!!g.critic);
      guest.obj.position.x=side*(3.55+travel*Math.max(8,edge-3.55));
      guest.obj.position.y=floor-.36*Math.min(1,travel*6);
      guest.obj.position.z=3.15+travel*.38;
      guest.obj.rotation.y=side*(travel?(order?-1.57:1.57):-2.25);
      guest.play(travel?'Walk':order?.phase>=4&&order.role!=='お客さん'&&order.role!=='評論家'?'Sitting_Eating':'Sitting_Idle');
    });
    // Tell the text layer where each customer's head is.
    g.heads=seats.slice(0,2).map(({guest},i)=>{
      if(zoom>.05||!g.jobs[i]||g.jobs[i].age<1.6)return null;
      const who=(g.critic?seats[2].guest:guest).obj.position;
      const p=new T.Vector3(who.x,g.critic?5.1:4.35,who.z).project(camera);
      return {x:view.x+(p.x+1)/2*view.w,y:view.y+(1-p.y)/2*view.h};
    });
    const working=job?.phase===2;
    // Play one stroke per key, holding the pose between beats.
    if(working){
      const p=job.prep;
      const stroke=Math.min(1,(g.playT-p.stroke)/.34);
      panda.pose(.08+.78*stroke);
      panda.mix.update(dt);
    }else panda.mix.update(dt);
    for(const a of [helper,server,...diners,...seats.map(s=>s.guest)])a.mix.update(dt*g.speed);
    // Moving characters never read the shadow map, so a held map cannot flicker on them.
    // The cooking close-up moves its food, so it refreshes every time.
    if(before!==aspect||zoom>.01||g.breakMode||frames/every%shade<1)renderer.shadowMap.needsUpdate=true;
    renderer.render(scene,camera);
  };
}
