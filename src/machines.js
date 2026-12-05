import {MeshBuilder,Vector3,TransformNode,StandardMaterial,Color3,DynamicTexture} from "@babylonjs/core";
export function createFactory(scene,{mobile=false,safe=false}={}){
 const mats=new Map(),labels=new Map();let unitBox=null;
 function material(name,hex,alpha=1,glow=0){const key=name+hex+alpha+glow;if(mats.has(key))return mats.get(key);const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);const gloss=name==="metal"?.72:name.includes("cabinet")||name==="locker"?.27:name==="glass"?.65:name==="toy"?.06:.20;m.specularColor=new Color3(gloss,gloss,gloss);m.specularPower=name==="glass"?112:name==="metal"?90:52;m.alpha=alpha;if(alpha<1){m.backFaceCulling=false;m.separateCullingPass=true;}if(glow)m.emissiveColor=m.diffuseColor.scale(glow);mats.set(key,m);return m}
 function box(parent,name,w,h,d,x,y,z,m,solid=false){let o;if(mobile){if(!unitBox){unitBox=MeshBuilder.CreateBox("shared box geometry",{size:1},scene);unitBox.setEnabled(false);unitBox.isVisible=false}o=unitBox.clone(name,parent,true);o.setEnabled(true);o.isVisible=true;o.scaling.set(w,h,d)}else{o=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);o.parent=parent}o.position.set(x,y,z);o.material=m;o.checkCollisions=solid;return o}
 function label(parent,text,w,h,x,y,z,bg="#eb9dc5",fg="#382e45"){
  if(safe&&/^\d{2}$/.test(text))return box(parent,"number plate simple",w,.003,h,x,y,z,material("simple plate",bg));
  const key=text+":"+bg+":"+fg;let m=mobile?labels.get(key):null;
  if(!m){const t=new DynamicTexture("text:"+text,{width:mobile?128:512,height:mobile?32:128},scene,false);t.drawText(text,null,mobile?22:85,mobile?"bold 12px Arial":"bold 47px Arial",fg,bg,true,true);m=new StandardMaterial("sign:"+text,scene);m.diffuseTexture=t;m.emissiveTexture=t;m.emissiveColor=Color3.White().scale(.16);m.specularColor=Color3.Black();if(mobile)labels.set(key,m)}
  const p=MeshBuilder.CreatePlane(text,{width:w,height:h},scene);p.parent=parent;p.position.set(x,y,z);p.material=m;return p
 }
 const white=material("ivory","#f7f0f4"),dark=material("trim","#5e5067"),metal=material("metal","#c1c9d3"),glass=material("glass","#e5f2f5",.075),led=material("LED","#fff6f8",1,.48),yellow=material("cage","#f6cf45"),pink=material("cage pink","#f48bb5");
 function toy(root,x,y,z,i,size=.15){const colors=["#f4c3d5","#e8ce96","#9ed6d3","#c4b6ed"];const m=material("toy",colors[i%4]);const s=MeshBuilder.CreateSphere("plush",{diameter:size,segments:mobile?6:16},scene);s.parent=root;s.position.set(x,y,z);s.scaling.y=.85;s.material=m;for(const side of [-1,1]){const ear=MeshBuilder.CreateSphere("ear",{diameter:size*.37,segments:mobile?5:12},scene);ear.parent=root;ear.position.set(x+side*size*.29,y+size*.37,z);ear.material=m;if(mobile)continue;const eye=MeshBuilder.CreateSphere("eye",{diameter:size*.075,segments:6},scene);eye.parent=root;eye.position.set(x+side*size*.16,y+size*.05,z-size*.45);eye.material=dark}if(mobile)return;const nose=MeshBuilder.CreateSphere("plush nose",{diameter:size*.08,segments:8},scene);nose.parent=root;nose.position.set(x,y-size*.025,z-size*.49);nose.material=dark;for(const side of [-1,1]){const cheek=MeshBuilder.CreateSphere("plush cheek",{diameter:size*.14,segments:8},scene);cheek.parent=root;cheek.position.set(x+side*size*.29,y-size*.10,z-size*.35);cheek.scaling.z=.30;cheek.material=material("blush","#e8a5af");}}
 function cage(root,x,y,z,i){const m=i%2?pink:yellow;const s=.105,t=.011;for(const a of (mobile?[-1,1]:[-1,0,1]))for(const b of [-1,1]){box(root,"lattice",s,t,t,x,y+b*s/2,z+a*s/2,m);box(root,"lattice",t,s,t,x+a*s/2,y,z+b*s/2,m);box(root,"lattice",t,t,s,x+b*s/2,y+a*s/2,z,m)}box(root,"eraser",.068,.035,.065,x,y,z,white);box(root,"number plate",.071,.004,.039,x,y+.057,z,m);const tag=label(root,String(i+1).padStart(2,"0"),.061,.030,x,y+.060,z,i%2?"#f48bb5":"#f6cf45","#302d2b");tag.rotation.x=Math.PI/2;}
 function machine(cfg){const root=new TransformNode(cfg.name,scene);root.position.set(cfg.x,0,cfg.z);root.rotation.y=cfg.rot||0;const accent=material("cabinet",cfg.color);const w=cfg.type==="mini"?.65:.93,h=cfg.type==="mini"?1.48:1.88,d=.76;
 box(root,"base",w,.64,d,0,.32,0,accent,true);box(root,"front service panel",w-.06,.53,.016,0,.345,-.389,accent);for(const x of [-w/2+.032,w/2-.032])box(root,"panel edge",.009,.51,.009,x,.345,-.401,metal);box(root,"kick",w-.05,.075,d+.01,0,.065,0,dark);box(root,"top",w,.20,d,0,h-.1,0,accent,true);box(root,"header lower trim",w-.02,.014,.025,0,h-.19,-.386,white);box(root,"back",w,h-.80,.045,0,(h+.44)/2,.36,white,true);
 const bottom=.69,top=h-.20;
 for(const x of [-w/2+.025,w/2-.025])for(const z of [-.355,.355])box(root,"frame",.05,top-bottom,.05,x,(top+bottom)/2,z,accent,true);
 for(const x of [-w/2+.03,w/2-.03]){box(root,"side glass",.012,top-bottom,.66,x,(top+bottom)/2,0,glass);box(root,"strip",.016,top-bottom,.014,x,(top+bottom)/2,-.322,led)}
 box(root,"front glass",w-.09,top-bottom,.012,0,(top+bottom)/2,-.351,glass,true);for(const x of [-w/2+.055,w/2-.055])box(root,"window gasket",.011,top-bottom,.014,x,(top+bottom)/2,-.361,dark);for(const y of [bottom,top])box(root,"window rail",w-.09,.015,.018,0,y,-.362,metal);if(cfg.type!=="key")box(root,"floor tray",w-.08,.045,d-.09,0,bottom,0,white);
 if(cfg.type!=="key"){
 box(root,"rail",w-.14,.025,.035,0,top-.07,0,metal);box(root,"carriage",.13,.08,.13,0,top-.12,0,dark);box(root,"wire",.012,.16,.012,0,top-.23,0,metal);
 for(let j=0;j<3;j++){const a=j*Math.PI*2/3;const claw=box(root,"claw arm",.024,.13,.022,Math.cos(a)*.044,top-.36,Math.sin(a)*.044,metal);claw.rotation.z=Math.cos(a)*.45;claw.rotation.x=-Math.sin(a)*.45}
 }
 for(let i=0;i<(cfg.type==="key"?0:mobile?8:16);i++){let x=((i%4)-1.5)*(w-.14)/4,z=mobile?(Math.floor(i/4)-.5)*.23:(Math.floor(i/4)-1.5)*.145;if(cfg.type==="key")cage(root,x,bottom+.078,z,i);else toy(root,x,bottom+.10,z,i,Math.min(.15,(w-.12)/4))}
 box(root,"control deck",w,.085,.19,0,.69,-.44,accent,true);box(root,"joystick shaft",.023,.065,.023,-w*.24,.75,-.45,metal);const joy=MeshBuilder.CreateSphere("joystick",{diameter:.062,segments:12},scene);joy.parent=root;joy.position.set(-w*.24,.795,-.45);joy.material=dark;
 const btn=MeshBuilder.CreateCylinder("button",{diameter:.069,height:.028,tessellation:16},scene);btn.parent=root;btn.position.set(w*.24,.75,-.45);btn.material=led;box(root,"chute rim",w*.52,.22,.027,0,.25,-.405,metal);box(root,"chute",w*.45,.155,.017,0,.25,-.423,dark);box(root,"chute lower lip",w*.47,.025,.04,0,.17,-.429,accent);box(root,"coin slot",.065,.11,.018,w*.36,.40,-.406,metal);box(root,"coin insert",.008,.040,.006,w*.36,.425,-.418,dark);box(root,"coin return",.036,.022,.012,w*.36,.368,-.418,dark);box(root,"credit display",.11,.032,.007,0,.743,-.44,dark);label(root,cfg.sign,w-.10,.13,0,h-.10,-.389,cfg.color,"#ffffff");
 return {...cfg,root,front:new Vector3(-Math.sin(root.rotation.y),0,-Math.cos(root.rotation.y)),height:h};}
 // All locker dimensions are in metres. Front faces point toward -Z, matching both key cabinets.
 function keyLockerZone(cabinets){
  if(cabinets.length!==2)throw Error("Key zone requires two cabinets");
  const [left,right]=[...cabinets].sort((a,b)=>a.root.position.x-b.root.position.x);
  const body=material("locker cabinet","#d88db8"),liner=material("locker interior","#f5eef2");
  const glassMat=material("locker glass","#e5f2f5",.09),gasket=material("locker gasket","#ad7297");
  const w=.54,d=.60,h=.29,base=.14,edge=.018,frontZ=-d/2;
  const fmt=n=>String(n).padStart(2,"0");
  function rootAt(name,x,z){const root=new TransformNode(name,scene);root.position.set(x,0,z);return root}
  function lock(parent,x,y,z){
   const cylinder=MeshBuilder.CreateCylinder("lock cylinder",{diameter:.042,height:.020,tessellation:mobile?10:20},scene);
   cylinder.parent=parent;cylinder.position.set(x,y,z);cylinder.rotation.x=Math.PI/2;cylinder.material=metal;
   box(parent,"keyway",.005,.016,.004,x,y,z-.012,dark);
  }
  function compartment(root,width,height,depth,y,name){
   const z=-depth/2,back=depth/2;
   // Hollow casing: no opaque block behind the glass.
   box(root,"compartment",width,height,.024,0,y,back-.012,body);
   for(const sign of [-1,1]){
    box(root,"locker side",.022,height,depth,sign*(width/2-.011),y,0,body);
    box(root,"locker shelf",width-.044,.022,depth-.024,0,y+sign*(height/2-.011),-.012,liner);
   }
   box(root,"locker light",width-.10,.012,.028,0,y+height/2-.028,z+.065,led);
   return z;
  }
  function bank(cab,sign,first){
   const x=cab.root.position.x+sign*(.93/2+edge+w/2),z=cab.root.position.z-.38+d/2;
   const root=rootAt(sign<0?"left gift lockers":"right gift lockers",x,z),cells=[];
   box(root,"locker plinth",w,base,d,0,base/2,0,body,true);
   box(root,"locker backing collider",w,6*h,.06,0,base+3*h,d/2-.035,body,true);
   // Identical small cells, numbered top-to-bottom.
   for(let i=0;i<6;i++){
    const number=first+i,y=base+(5-i+.5)*h;
    compartment(root,w,h,d,y,"small");
    const prize=new TransformNode("locker prize "+fmt(number),scene);prize.parent=root;prize.position.set(0,y-.050,-.025);prize.metadata={gameplay:true};
    toy(prize,0,0,0,number,.175);
    const door=new TransformNode("locker hinge "+fmt(number),scene);door.parent=root;door.position.set(-w/2+.012,y,frontZ-.006);door.metadata={gameplay:true};
    const dw=w-.024,dh=h-.020,cx=dw/2;
    box(door,"door",dw-.035,dh-.035,.010,cx,0,0,glassMat);
    for(const s of [-1,1]){
     box(door,"locker door frame",.018,dh,.024,cx+s*(dw/2-.009),0,-.005,body);
     box(door,"locker door frame",dw,.018,.024,cx,s*(dh/2-.009),-.005,body);
    }
    lock(door,dw-.045,0,-.022);
    label(door,fmt(number),.078,.029,.063,dh/2-.035,-.023,"#f7eaf2","#593d5c");
    cells.push({number,door,prize,open:false,taken:false,openTime:0});
   }
   return {root,cells,name:sign<0?"좌측 경품 로커":"우측 경품 로커",type:"locker",front:new Vector3(0,0,-1),height:base+6*h};
  }
  function top(cab,index){
   const width=.94,height=.40,depth=.76,y=1.895+height/2;
   const root=rootAt("wide gift locker "+index,cab.root.position.x,cab.root.position.z);
   const z=compartment(root,width,height,depth,y,"wide");
   // One wide glass door per cabinet, with a real empty interior and visible gift props.
   box(root,"wide locker glass",width-.045,height-.046,.012,0,y,z-.006,glassMat);
   for(const s of [-1,1]){
    box(root,"wide locker frame",.022,height,.028,s*(width/2-.011),y,z-.010,body);
    box(root,"wide locker frame",width,.022,.028,0,y+s*(height/2-.011),z-.010,body);
   }
   lock(root,width/2-.055,y,z-.031);
   label(root,index===0?"A":"B",.078,.034,-width/2+.070,y+height/2-.045,z-.028,"#f7eaf2","#593d5c");
   for(let j=0;j<2;j++){
    const gift=material("gift",j===0?"#ded0e9":"#ebd9ba"),ribbon=material("gift ribbon","#f8edf4");
    const gx=j===0?-.21:.12,gy=y-.04;
    box(root,"wide gift package",.25,.22,.24,gx,gy,0,gift);
    box(root,"wide gift ribbon",.028,.224,.244,gx,gy,-.001,ribbon);
    box(root,"wide gift ribbon",.254,.030,.244,gx,gy,-.001,ribbon);
   }
   return root;
  }
  const banks=[bank(left,-1,1),bank(right,1,7)];
  const display=[top(left,0),top(right,1)];
  return {banks,cells:banks.flatMap(b=>b.cells),display};
 }
 function kuji(cfg){const root=new TransformNode(cfg.name,scene);root.position.set(cfg.x,0,cfg.z);const m=material("counter",cfg.color);box(root,"counter",2.0,.92,.82,0,.46,0,m,true);box(root,"top",2.08,.06,.88,0,.95,0,white);box(root,"display back",2.0,1.05,.07,0,1.46,.36,m,true);for(let row=0;row<2;row++){box(root,"shelf",1.95,.045,.38,0,1.03+row*.43,.14,white);for(let i=0;i<5;i++){const p=material("gift",["#d9a9d9","#c9dfea","#f0cda7"][i%3]);box(root,"prize package",.25,.29,.20,(i-2)*.35,1.20+row*.43,.12,p)}}label(root,"KUJI / PRIZE DRAW",1.9,.16,0,1.92,.30,"#a990c5","#ffffff");return {...cfg,root,front:new Vector3(0,0,-1),height:1.92}}
 return {box,material,label,machine,keyLockerZone,kuji};
}