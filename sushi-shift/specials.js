// Build the specials on the same counter as the maki and nigiri.
function specials(T,scene,models){
  const names=['Ramen','Dango','Udon','Gyoza'];
  function fromKit(name,width){
    const obj=models[name].scene.clone(),pivot=new T.Group();
    pivot.add(obj);
    const box=new T.Box3().setFromObject(obj),center=box.getCenter(new T.Vector3());
    obj.position.sub(new T.Vector3(center.x,box.min.y,center.z));
    pivot.scale.setScalar(width/box.getSize(new T.Vector3()).x);
    return pivot;
  }
  function dish(i,w){
    const root=new T.Group();
    if(i===3){
      for(let k=-1;k<=1;k++){
        const piece=fromKit('Food_Gyoza',w*.28);
        piece.position.x=k*w*.33;root.add(piece);
      }
    }else root.add(fromKit('Food_'+names[i],w));
    return root;
  }
  const work=new T.Group();scene.add(work);work.position.set(0,2.11,1.19);
  const meals=names.map((_,i)=>{
    const m=dish(i,i%2?1.89:1.26);work.add(m);return m;
  });
  const plate=fromKit('Environment_Plate',2.08);work.add(plate);
  const bowl=fromKit('Environment_Bowl',1.28);work.add(bowl);
  const water=new T.Mesh(new T.CylinderGeometry(.525,.48,.036,24),new T.MeshStandardMaterial({color:0x8adee6}));
  work.add(water);
  const dumplings=[0x98c858,0xfff9dc,0xf498ad].map((color,i)=>{
    const ball=new T.Mesh(new T.SphereGeometry(.24,14,10),new T.MeshStandardMaterial({color,flatShading:true}));
    ball.position.set((i-1)*.49,.51,0);work.add(ball);return ball;
  });
  const strands=Array.from({length:8},(_,i)=>{
    const points=Array.from({length:20},(_,j)=>{
      const t=j*.35;
      return new T.Vector3(Math.cos(t)*(.18+.033*i),.53+Math.sin(t*3+i)*.047,Math.sin(t)*(.25+i*.023));
    });
    const noodle=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.029,5),new T.MeshStandardMaterial({color:0xffdc87}));
    work.add(noodle);return noodle;
  });
  const mist=Array.from({length:9},()=>{
    const m=new T.Mesh(new T.SphereGeometry(.078,9,7),new T.MeshBasicMaterial({color:0xfff6df,transparent:true,depthWrite:false}));
    work.add(m);return m;
  });
  const servings=[-1,1].map(()=>names.map((_,i)=>{
    const o=dish(i,1);scene.add(o);return o;
  }));
  return (g,zoom,active)=>{
    servings.forEach((set,k)=>set.forEach((obj,i)=>{
      const a=g.jobs[k];
      obj.visible=zoom<.24&&a?.dish===12+i&&a.phase>=3;
      if(obj.visible)obj.position.set((k?1:-1)*(1.52+(a.phase>=4?Math.min(1,a.since*2.2)*.72:0)),2,1.49);
    }));
    work.visible=zoom>.012&&active?.dish>=12;
    if(!work.visible)return;
    const id=active.dish-12,step=active.index-2,p=active.typer.progress;
    const soup=id===0||id===2;
    plate.visible=!soup;
    bowl.visible=water.visible=soup&&step<3;
    water.position.y=.23+.25*(step===0?p:1);
    water.material.color.setHex(step===2?0xd59341:0x89dadd);
    strands.forEach((m,i)=>m.visible=soup&&(step===2||step===1&&i<8*p));
    dumplings.forEach((m,i)=>{
      m.visible=id===1&&step<3&&i<=step;
      m.position.y=.51+(i===step?(1-p)*.29:0);
    });
    meals.forEach((m,i)=>{
      m.visible=i===id&&(step>=3||id===3);
      m.position.y=soup?0:.29;
      if(m.visible&&step===3)m.rotation.y=.35*(1-p);
      else m.rotation.y=0;
      if(i===3)m.children.forEach((piece,j)=>{
        piece.visible=step>0||j<=Math.floor(p*3);
        piece.rotation.y=step===1?p*Math.PI:0;
      });
    });
    mist.forEach((m,j)=>{
      const t=(g.t*.62+j*.19)%1;
      m.visible=id!==1&&step>=1;
      m.material.opacity=.45*(1-t);
      m.position.set(Math.sin(j*3.74+t*.8)*.43,.68+t*.64,Math.cos(j*3.3)*.36);
      m.scale.setScalar(.55+t);
    });
  };
}
