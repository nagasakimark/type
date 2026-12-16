// Low-poly, deformable prep models. The side faces and fillings are real geometry
// so each piece can separate and turn independently as the student types.
function makeBoard(T,scene,showSpecial){
  const root=new T.Group();
  scene.add(root);
  root.position.set(0,1.935,1.2);
  const wood=0xf6bb73,white=0xfff6da,nori=0x253436,ink=0x302a3b;
  function group(parent){
    const o=new T.Group();parent.add(o);return o;
  }
  function mesh(parent,geometry,color,x,y,z){
    const o=new T.Mesh(geometry,new T.MeshLambertMaterial({color,flatShading:true}));
    o.position.set(x,y,z);parent.add(o);return o;
  }
  function block(p,x,y,z,w,h,d,color){
    return mesh(p,new T.BoxGeometry(w,h,d),color,x,y,z);
  }
  function rod(p,x,y,z,r,length,color){
    const o=mesh(p,new T.CylinderGeometry(r,r,length,16),color,x,y,z);
    o.rotation.z=Math.PI/2;return o;
  }
  block(root,0,.06,0,3.22,.12,1.63,0xa36239);
  for(let i=0;i<9;i++)block(root,0,.135,(i-4)*.178,3.18,.07,.177,i%2?wood:0xffce89);
  const base=group(root);
  base.position.y=.17;
  const mat=group(base),flat=group(base),slices=group(base);
  for(let i=0;i<18;i++)rod(mat,0,.031,(i-8.5)*.079,.038,2.83,0xd29a4d);
  for(const x of [-1.28,1.28])block(mat,x,.058,0,.024,.013,1.43,white);
  const bands=Array.from({length:24},(_,i)=>{
    const grains=[];
    for(let j=0;j<7;j++)grains.push(((i*31+j*13)%89)/89*2.16-1.08);
    return {band:new T.Object3D(),grains};
  });
  // The sheet, rice and 168 grains are three instanced draws.
  function batch(w,h,d,color,count){
    const o=new T.InstancedMesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color,flatShading:true}),count);
    o.frustumCulled=false;flat.add(o);return o;
  }
  const sheets=batch(2.33,.029,.069,0xffffff,24),rices=batch(2.28,.1,.067,white,24),specks=batch(.083,.019,.041,0xf0dfbe,168);
  bands.forEach((_,i)=>sheets.setColorAt(i,new T.Color(i%2?0x263939:nori)));
  const local=new T.Matrix4(),hidden=new T.Matrix4().makeScale(0,0,0);
  let laid='';
  const filling=block(flat,0,.285,0,2.29,.18,.23,white);
  for(let i=0;i<4;i++){
    const part=group(slices),roll=group(part),fish=group(part);
    rod(roll,0,.26,0,.26,1,nori);
    rod(roll,0,.26,0,.232,1.007,white);
    block(roll,0,.26,0,1.015,.21,.21,white);
    block(fish,0,.112,0,.93,.22,.52,white);
    block(fish,0,.276,0,1,.135,.59,white);
    [-.27,.21].forEach(x=>{
      const stripe=block(fish,x,.345,0,.062,.008,.58,0xffdab2);
      stripe.rotation.y=.24;
    });
    block(fish,0,.19,0,.97,.36,.105,nori);
    const boat=group(part);
    mesh(boat,new T.CylinderGeometry(.29,.27,.38,14),nori,0,.19,0).scale.x=1.6;
    for(let j=0;j<13;j++){
      const r=.061*Math.sqrt(j);
      mesh(boat,new T.IcosahedronGeometry(.083,0),0xff6621,Math.cos(j*2.4)*r*1.53,.426-r*.21,Math.sin(j*2.4)*r);
    }
  }
  // Each seat gets an independent copy of the cooked pieces and materials.
  const plates=[-1,1].map(side=>{
    const plate=group(scene);
    plate.scale.setScalar(.51);
    plate.position.set(1.54*side,1.936,1.54);
    block(plate,0,.041,0,3.32,.08,1.26,0x28364a);
    block(plate,0,.092,0,3.17,.025,1.14,0xee9961);
    const portion=slices.clone();
    portion.position.y=.11;
    portion.traverse(o=>{if(o.isMesh)o.material=o.material.clone()});
    plate.add(portion);
    const cup=group(scene);
    cup.position.set(side*1.43,1.936,.79);
    mesh(cup,new T.CylinderGeometry(.245,.195,.49,12),0xfff6dd,0,.245,0);
    mesh(cup,new T.CylinderGeometry(.242,.238,.074,12),0x297975,0,.355,0);
    const liquid=mesh(cup,new T.CylinderGeometry(.207,.207,.017,12),white,0,.49,0);
    return {side,plate,portion,cup,liquid};
  });
  const blade=group(base);
  block(blade,0,.146,-.04,.042,.26,1.04,0xb6c7d3);
  block(blade,0,.017,-.04,.023,.04,1.04,0xf5ffff);
  block(blade,0,.195,-.81,.116,.126,.56,ink);
  block(blade,0,.195,-.57,.13,.14,.08,0xe3a850);
  const guides=[-1,0,1].map(i=>block(base,i*.58,.02,0,.018,.018,1.18,0xff4e40));
  let active,progress=0,zoom=0,phase=-1;
  function arrange(parts,order,n,done){
    const p=order.prep,recipe=Kitchen.menu[order.dish],wrap=recipe.roll;
    const bounds=[-1.16,...p.bad.map((b,i)=>(i-1)*.58+(i%2?-1:1)*b*.105),1.16];
    parts.children.forEach((part,j)=>{
      const [roll,fish,boat]=part.children;
      const center=roll.children[2], [,fillet,line1,line2,strap]=fish.children;
      boat.visible=order.dish>=10;
      if(boat.visible)boat.children.slice(1).forEach((m,i)=>m.material.color.setHex(order.dish===10?0xffab19:i%2?0xff421c:0xff712a));
      roll.visible=wrap;fish.visible=!wrap&&!boat.visible;
      strap.visible=[3,7,8,9].includes(order.dish);
      center.material.color.setHex(recipe.color);fillet.material.color.setHex(recipe.color);
      [line1,line2].forEach(l=>{
        l.visible=[5,6,7,9].includes(order.dish);
        l.material.color.setHex(order.dish===9?0x532517:0xffe6ce);
      });
      const bad=p.bad[Math.min(j,2)],split=j<n||done;
      const offset=split?(j-1.5)*.16:0;
      part.position.set((bounds[j]+bounds[j+1])/2+offset,0,split?bad*.125:0);
      part.scale.set(bounds[j+1]-bounds[j]-.005,1-bad*.11,1);
      part.rotation.y=split?(wrap?-.72:-.13)+bad*.42:0;
      part.rotation.z=split&&bad?bad*.1:0;
    });
    return bounds;
  }
  const target=new T.Vector3(0,1.45,0),aim=new T.Vector3(),offset=new T.Vector3();
  const arm=new T.Vector3(0,11.55,30);
  let lens=1;
  return (g,camera,dt)=>{
    const a=g.jobs[g.focus];
    const prep=a?.phase===2;
    const showing=prep||(a?.phase===3&&a.since<1.2);
    const destination=showing?1:0;
    zoom=TM.settings.reduceMotion?destination:zoom+(destination-zoom)*(1-Math.exp(-dt*7));
    if(Math.abs(zoom-destination)<.002)zoom=destination;
    // Track the speaker from across the counter. Blend back to the worktop
    // for cooking and the payment tray, keeping the same left/right seats.
    const side=g.focus?1:-1;
    const dialogue=a&&!g.demo&&!g.breakMode&&a.age>=1.55&&g.opening<=0;
    let scale=1;
    aim.set(0,1.45,0);offset.set(0,11.55,30);
    if(dialogue){
      if(a.phase>=5){
        aim.set(side*1.46,1.88,1.3);offset.set(-side*5,29,13);scale=3.25;
      }else if((a.role==='お客さん'||a.role==='評論家')){
        aim.set(side*2.8,2.12,2.1);offset.set(-side*29,10,8);scale=1.90;
      }else{
        aim.set(side*2.23,2.18,1.13);offset.set(-side*13,8.2,28);scale=1.97;
      }
    }
    const ease=TM.settings.reduceMotion?1:1-Math.exp(-dt*6);
    target.lerp(aim,ease);arm.lerp(offset,ease);lens+=(scale-lens)*ease;
    camera.zoom=lens+(4.44-lens)*zoom;
    aim.copy(target).lerp(new T.Vector3(0,2.11,1.1),zoom);
    camera.position.copy(arm).lerp(new T.Vector3(-3.7,24.89,19.9),zoom).add(aim);
    camera.lookAt(aim);camera.updateProjectionMatrix();
    if(showing)active=a;
    showSpecial(g,zoom,active);
    plates.forEach(({side,plate,portion,cup,liquid},i)=>{
      const order=g.jobs[i];
      plate.visible=order?.phase>=3 && zoom<.24;
      cup.visible=plate.visible && !!order.drink && order.phase>=4;
      if(cup.visible){
        liquid.material.color.setHex(order.drink.color);
        cup.position.z=.79+.36*Math.min(1,order.phase===4?order.since*3:1);
      }
      if(!plate.visible)return;
      portion.visible=order.dish<12;
      if(portion.visible)arrange(portion,order,3,true);
      const delivery=order.phase>=4?Math.min(1,order.since*2.2):0;
      plate.position.x=side*(1.52+delivery*.72);
      plate.position.z=1.51+delivery*.15;
    });
    root.visible=!!active&&zoom>.012;
    if(!root.visible)return zoom;
    base.visible=active.dish<12;
    if(!base.visible)return zoom;
    const job=active,p=job.prep,recipe=Kitchen.menu[job.dish];
    const stage=Math.min(4,job.index-2),done=stage>=4;
    if(phase!==job.typer){progress=0;phase=job.typer}
    progress+=(job.typer.progress-progress)*(1-Math.exp(-dt*17));
    const age=g.playT-p.stroke,impact=Math.max(0,1-age/.25);
    const cut=stage>=3,wrap=recipe.roll;
    mat.visible=wrap&&!cut;
    flat.visible=!cut;
    slices.visible=cut;
    const curl=stage===2&&wrap?progress:0;
    const spread=stage===0?.04+.96*progress:1;
    const loaded=stage===1?progress:stage>1?1:0;
    flat.position.y=wrap?.087:.03;
    sheets.visible=wrap;
    const shape=[wrap,curl,spread,!wrap&&stage===2?progress:0].join();
    if(!cut&&laid!==shape){laid=shape;bands.forEach(({band,grains},i)=>{
      const u=(i+.5)/24-.5,theta=u*Math.PI*2*curl;
      const radius=.25/Math.max(.0001,curl);
      band.position.set(0,radius*(1-Math.cos(theta)),curl>.0001?radius*Math.sin(theta):u*1.57);
      band.rotation.x=-theta;
      if(!wrap){
        band.position.z=u*(.92-.4*(stage===2?progress:0));
        band.position.y=.03;
      }
      band.updateMatrix();
      sheets.setMatrixAt(i,band.matrix);
      local.makeScale(spread,1,1).setPosition((spread-1)*1.14,.061,0).premultiply(band.matrix);
      rices.setMatrixAt(i,local);
      grains.forEach((x,j)=>specks.setMatrixAt(i*7+j,x<2.28*spread-1.14?
        local.makeTranslation(x,.112,0).premultiply(band.matrix):hidden));
    });
      for(const o of [sheets,rices,specks])o.instanceMatrix.needsUpdate=true;
    }
    filling.visible=loaded>0;
    filling.material.color.setHex(recipe.color);
    filling.scale.set(loaded,wrap?1:.77,wrap?1:2.57);
    filling.position.set((loaded-1)*1.14,wrap?.22+.03*curl:.214,0);
    const n=done?3:cut?job.typer.typedReq:0;
    const bounds=arrange(slices,job,n,done);
    const index=Math.min(2,Math.max(0,n-(impact&&!p.miss&&p.cut?1:0)));
    const x=bounds[index+1];
    blade.visible=cut&&(!done||impact>0);
    blade.position.set(x,.62-.6* Math.sin(impact*Math.PI),0);
    blade.rotation.z=.32*(1-impact)+p.bad[index]*.19;
    guides.forEach((m,i)=>{
      m.visible=cut&&i>=n;
      m.position.y=wrap?.53:.36;
      m.material.color.setHex(i===n?0xff483c:0xffd363);
    });
    return zoom;
  };
}
