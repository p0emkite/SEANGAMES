import {MeshBuilder,Mesh,Vector3,TransformNode,StandardMaterial,Color3,DynamicTexture,VertexBuffer} from "@babylonjs/core";
import {cageBars,keyCabinetHeight,chuteLeft,chuteRight,chuteBack,chuteFront} from "./cage-geometry.js";
import {cabinetScale} from "./play-view.js";
export function createFactory(scene,{mobile=false,safe=false}={}){
 const mats=new Map(),labels=new Map(),parts=new Map();let unitBox=null,numberAtlas=null;
 function material(name,hex,alpha=1,glow=0){const key=name+hex+alpha+glow;if(mats.has(key))return mats.get(key);const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);const gloss=name==="metal"?.72:name.includes("cabinet")||name==="locker"?.27:name==="glass"?.65:name==="toy"?.06:.20;m.specularColor=new Color3(gloss,gloss,gloss);m.specularPower=name==="glass"?112:name==="metal"?90:52;m.alpha=alpha;if(alpha<1){m.backFaceCulling=false;m.separateCullingPass=true;}if(glow)m.emissiveColor=m.diffuseColor.scale(glow);mats.set(key,m);return m}
 function box(parent,name,w,h,d,x,y,z,m,solid=false){let o;if(mobile){if(!unitBox){unitBox=MeshBuilder.CreateBox("shared box geometry",{size:1},scene);unitBox.setEnabled(false);unitBox.isVisible=false}o=unitBox.clone(name,parent,true);o.setEnabled(true);o.isVisible=true;o.scaling.set(w,h,d)}else{o=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);o.parent=parent}o.position.set(x,y,z);o.material=m;o.checkCollisions=solid;return o}
 function label(parent,text,w,h,x,y,z,bg="#eb9dc5",fg="#382e45"){
  if(/^\d{2}$/.test(text)&&Number(text)>=1&&Number(text)<=50){
   if(!numberAtlas){
    const t=new DynamicTexture("locker number atlas",{width:512,height:256},scene,false);
    const ctx=t.getContext();ctx.fillStyle="#faf6f7";ctx.fillRect(0,0,512,256);
    ctx.font="bold 26px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#35303b";
    for(let i=0;i<50;i++)ctx.fillText(String(i+1).padStart(2,"0"),(i%10+.5)*51.2,(Math.floor(i/10)+.5)*51.2);
    t.update();numberAtlas=new StandardMaterial("sign:number atlas",scene);numberAtlas.diffuseTexture=t;numberAtlas.emissiveTexture=t;numberAtlas.emissiveColor=Color3.White().scale(.15);numberAtlas.specularColor=Color3.Black();
   }
   const i=Number(text)-1,col=i%10,row=Math.floor(i/10),p=MeshBuilder.CreatePlane(text,{width:w,height:h},scene);
   p.parent=parent;p.position.set(x,y,z);p.material=numberAtlas;
   const uv=p.getVerticesData(VertexBuffer.UVKind);for(let j=0;j<uv.length;j+=2){uv[j]=(col+.06+uv[j]*.88)/10;uv[j+1]=(4-row+.06+uv[j+1]*.88)/5}p.setVerticesData(VertexBuffer.UVKind,uv);
   return p;
  }
  const key=text+":"+bg+":"+fg;let m=mobile?labels.get(key):null;
  if(!m){const t=new DynamicTexture("text:"+text,{width:mobile?128:512,height:mobile?32:128},scene,false);t.drawText(text,null,mobile?22:85,mobile?"bold 12px Arial":"bold 47px Arial",fg,bg,true,true);m=new StandardMaterial("sign:"+text,scene);m.diffuseTexture=t;m.emissiveTexture=t;m.emissiveColor=Color3.White().scale(.16);m.specularColor=Color3.Black();if(mobile)labels.set(key,m)}
  const p=MeshBuilder.CreatePlane(text,{width:w,height:h},scene);p.parent=parent;p.position.set(x,y,z);p.material=m;return p
 }
 const white=material("ivory","#f7f0f4"),dark=material("trim","#5e5067"),metal=material("metal","#c1c9d3"),glass=material("glass","#e5f2f5",.075),led=material("LED","#fff6f8",1,.48),yellow=material("cage","#f6cf45"),pink=material("cage pink","#f48bb5");
 function toy(root,x,y,z,i,size=.15){const colors=["#f4c3d5","#e8ce96","#9ed6d3","#c4b6ed"];const m=material("toy",colors[i%4]);const s=MeshBuilder.CreateSphere("plush",{diameter:size,segments:mobile?6:16},scene);s.parent=root;s.position.set(x,y,z);s.scaling.y=.85;s.material=m;for(const side of [-1,1]){const ear=MeshBuilder.CreateSphere("ear",{diameter:size*.37,segments:mobile?5:12},scene);ear.parent=root;ear.position.set(x+side*size*.29,y+size*.37,z);ear.material=m;if(mobile)continue;const eye=MeshBuilder.CreateSphere("eye",{diameter:size*.075,segments:6},scene);eye.parent=root;eye.position.set(x+side*size*.16,y+size*.05,z-size*.45);eye.material=dark}if(mobile)return;const nose=MeshBuilder.CreateSphere("plush nose",{diameter:size*.08,segments:8},scene);nose.parent=root;nose.position.set(x,y-size*.025,z-size*.49);nose.material=dark;for(const side of [-1,1]){const cheek=MeshBuilder.CreateSphere("plush cheek",{diameter:size*.14,segments:8},scene);cheek.parent=root;cheek.position.set(x+side*size*.29,y-size*.10,z-size*.35);cheek.scaling.z=.30;cheek.material=material("blush","#e8a5af");}}
 // Reuse a single merged geometric part per dimensions/material instead of hundreds of individual bars.
 function sharedPart(parent,name,specs,mat){
  const key=mat.uniqueId+":"+JSON.stringify(specs);let proto=parts.get(key);
  if(!proto){
   const pieces=specs.map(([w,h,d,x,y,z])=>{const m=MeshBuilder.CreateBox("part source",{width:w,height:h,depth:d},scene);m.position.set(x,y,z);m.material=mat;m.computeWorldMatrix(true);return m});
   proto=Mesh.MergeMeshes(pieces,true,false);proto.name="shared "+name;proto.setEnabled(false);proto.isVisible=false;parts.set(key,proto);
  }
  const mesh=proto.clone(name,parent,true);mesh.setEnabled(true);mesh.isVisible=true;mesh.checkCollisions=false;return mesh;
 }
 function lattice(parent,mat){return sharedPart(parent,"cage lattice",cageBars(),mat)}
 function cage(root,x,y,z,i){const m=i%2?pink:yellow;const s=.105,t=.011;for(const a of (mobile?[-1,1]:[-1,0,1]))for(const b of [-1,1]){box(root,"lattice",s,t,t,x,y+b*s/2,z+a*s/2,m);box(root,"lattice",t,s,t,x+a*s/2,y,z+b*s/2,m);box(root,"lattice",t,t,s,x+b*s/2,y+a*s/2,z,m)}box(root,"eraser",.068,.035,.065,x,y,z,white);box(root,"number plate",.071,.004,.039,x,y+.057,z,m);const tag=label(root,String(i+1).padStart(2,"0"),.061,.030,x,y+.060,z,i%2?"#f48bb5":"#f6cf45","#302d2b");tag.rotation.x=Math.PI/2;}
 function machine(cfg){const root=new TransformNode(cfg.name,scene);root.position.set(cfg.x,0,cfg.z);root.rotation.y=cfg.rot||0;const accent=material("cabinet",cfg.color);const w=cfg.type==="mini"?.65:.93,h=cfg.type==="mini"?1.48:cfg.type==="key"?keyCabinetHeight:1.88,d=.76;
 // Leave an actual opening through the upper base; the old solid pink top hid the shaft.
 if(cfg.type==="key"){
  const bottom=.44,top=.64,hh=top-bottom,y=(top+bottom)/2;
  box(root,"base lower",w,bottom,d,0,bottom/2,0,accent,true);
  const panel=(name,x0,x1,z0,z1)=>box(root,name,x1-x0,hh,z1-z0,(x0+x1)/2,y,(z0+z1)/2,accent,true);
  panel("base shaft left",-w/2,chuteLeft,-d/2,d/2);
  panel("base shaft right",chuteRight,w/2,-d/2,d/2);
  panel("base shaft front",chuteLeft,chuteRight,-d/2,chuteFront);
  panel("base shaft rear",chuteLeft,chuteRight,chuteBack,d/2);
 }else box(root,"base",w,.64,d,0,.32,0,accent,true);box(root,"front service panel",w-.06,.53,.016,0,.345,-.389,accent);for(const x of [-w/2+.032,w/2-.032])box(root,"panel edge",.009,.51,.009,x,.345,-.401,metal);box(root,"kick",w-.05,.075,d+.01,0,.065,0,dark);box(root,"top",w,.20,d,0,h-.1,0,accent,true);box(root,"header lower trim",w-.02,.014,.025,0,h-.19,-.386,white);box(root,"back",w,h-.80,.045,0,(h+.44)/2,.36,white,true);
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
 // Integrated mini double-claw unit, shared payment pedestal and 50 prize compartments.
 function keyLockerZone(cabinets){
  if(cabinets.length!==2)throw Error("Key zone requires two cabinets");
  const [left,right]=[...cabinets].sort((a,b)=>a.root.position.x-b.root.position.x);
  const center=(left.root.position.x+right.root.position.x)/2,z=left.root.position.z;
  const pinkBody=material("locker cabinet","#d88db8"),body=material("locker pearl cabinet","#f1eef4"),liner=material("locker interior","#f5f3f8");
  const glassMat=material("locker glass","#e5f2f5",.07),neon=material("locker pink LED","#f77ad5",1,.75),green=material("control green LED","#84fbc6",1,.75);
  const blue=material("payment blue display","#2b4c70",1,.28),screen=material("payment screen","#333a46");
  const cell=.29,base=.14,d=.456,bankW=4*cell,mainW=.84,gameBase=.795,gameTop=gameBase+keyCabinetHeight*cabinetScale,topH=1.88-gameTop,fullH=1.88;
  function rootAt(name,x,zz=z){const root=new TransformNode(name,scene);root.position.set(x,0,zz);return root}
  const pedestal=rootAt("shared payment cabinet",center);
  box(pedestal,"shared pink body",mainW,gameBase,d,0,gameBase/2,0,pinkBody,true);
  box(pedestal,"shared service door",.84,.60,.015,0,.39,-d/2-.008,pinkBody);
  box(pedestal,"kick",.90,.055,d+.012,0,.027,0,dark);
  box(pedestal,"payment mounting plate",.22,.15,.023,.19,.60,-d/2-.020,metal);
  box(pedestal,"payment terminal",.19,.12,.026,.19,.60,-d/2-.037,screen);
  const paymentScreen=box(pedestal,"payment screen",.143,.071,.006,.19,.619,-d/2-.053,blue);
  for(let i=0;i<3;i++)box(pedestal,"payment button",.031,.018,.006,.142+i*.048,.568,-d/2-.054,white);
  box(pedestal,"bill acceptor",.14,.105,.023,-.18,.60,-d/2-.021,dark);
  box(pedestal,"bill slot",.10,.011,.008,-.18,.622,-d/2-.037,metal);
  label(pedestal,"PAY",.10,.037,-.18,.576,-d/2-.039,"#334b70","#ffffff");
  box(pedestal,"service keyway",.018,.025,.008,.35,.32,-d/2-.020,metal);
  box(pedestal,"shared header",mainW,.040,.025,0,gameBase-.020,-d/2-.008,pinkBody);
  for(const cab of [left,right]){
   cab.root.position.y=gameBase;cab.root.scaling.setAll(cabinetScale);cab.height=gameTop;cab.compact=true;
   // Retain both independently controllable modules, no full-size GLB overlay.
   box(cab.root,"green control LED",.91,.012,.014,0,.675,-.54,green);
  }
  const cells=[];
  function prizeProp(parent,n,width,height){
   const size=Math.min(width*.58,height*.61);
   if(n%3===0||n===25||n===50){
    const gift=material("gift",["#d8b9d8","#b6c9e5","#eed1a3","#b4d9d0"][n%4]);
    box(parent,"boxed prize",size*.90,size,size*.65,0,0,0,gift);
    box(parent,"gift lid",size*.94,size*.09,size*.69,0,size*.48,0,white);
    box(parent,"gift ribbon",size*.12,size*1.03,size*.68,0,0,0,white);
   }else if(mobile){
    // One mesh plus two ears; mobile prizes do not allocate dense geometry.
    toy(parent,0,0,0,n,size);
   }else toy(parent,0,0,0,n,size);
  }
  function locker(root,n,x,y,w,h){
   const front=-d/2-.006,prize=new TransformNode("locker prize "+n,scene);prize.parent=root;prize.position.set(x,y-.026,.015);prize.metadata={gameplay:true};
   prizeProp(prize,n,w,h);
   const door=new TransformNode("locker hinge "+n,scene);door.parent=root;door.position.set(x-w/2+.012,y,front);door.metadata={gameplay:true};
   const dw=w-.024,dh=h-.024,cx=dw/2;
   box(door,"door glass",dw-.024,dh-.024,.010,cx,0,0,glassMat);
   sharedPart(door,"door frame",[[.012,dh,.020,.006,0,-.004],[.012,dh,.020,dw-.006,0,-.004],[dw,.012,.020,cx,dh/2-.006,-.004],[dw,.012,.020,cx,-dh/2+.006,-.004]],body);
   box(door,"lock cylinder",.029,.029,.014,dw-.028,0,-.016,metal);
   box(door,"keyway",.004,.012,.004,dw-.028,0,-.025,dark);
   label(door,String(n).padStart(2,"0"),.059,.027,.046,dh/2-.027,-.019,"#f7eaf2","#593d5c");
   const record={number:n,door,prize,prizeWidth:w,prizeHeight:h,viewCenter:root.position.add(new Vector3(x,y,front)),viewWidth:dw,viewHeight:dh,lockPosition:new Vector3(dw-.028,0,-.025),rewardName:n%3===0||n===25||n===50?"선물 박스":"캐릭터 인형",open:false,taken:false,openTime:0};cells.push(record);return record;
  }
  function bank(sign,first){
   const x=center+sign*(mainW/2+bankW/2+.006),root=rootAt(sign<0?"left gift lockers":"right gift lockers",x),records=[];
   box(root,"locker plinth",bankW,base,d,0,base/2,0,body,true);
   box(root,"compartment",bankW,6*cell,.024,0,base+3*cell,d/2-.012,body,true);
   // Shared full-width shelves and continuous vertical columns, with a clean square grid.
   for(let r=0;r<=6;r++)box(root,"locker shelf",bankW,.014,d,0,base+r*cell,0,liner);
   for(let c=0;c<=4;c++){const xx=-bankW/2+c*cell;box(root,"locker side",.015,6*cell,d,xx,base+3*cell,0,body);box(root,"vertical pink LED",.008,6*cell-.02,.010,xx,base+3*cell,-d/2-.018,neon)}
   const collider=box(root,"locker front collision",bankW,6*cell,.025,0,base+3*cell,-d/2,body,true);collider.isVisible=false;
   for(let row=0;row<6;row++)for(let col=0;col<4;col++){
    const n=first+col*6+row,xx=(col-1.5)*cell,yy=base+(5-row+.5)*cell;
    records.push(locker(root,n,xx,yy,cell,cell));
   }
   return {root,cells:records,name:sign<0?"좌측 경품 로커":"우측 경품 로커",type:"locker",front:new Vector3(0,0,-1),height:fullH};
  }
  const banks=[bank(-1,1),bank(1,26)];
  for(const [i,cab] of [left,right].entries()){
   const root=rootAt("top prize locker "+(i+1),cab.root.position.x);
   const w=mainW/2,y=gameTop+topH/2,n=i===0?25:50;
   box(root,"compartment",w,topH,.024,0,y,d/2-.012,body);
   for(const sign of [-1,1]){box(root,"locker side",.016,topH,d,sign*(w/2-.008),y,0,body);box(root,"locker shelf",w,.016,d,0,y+sign*(topH/2-.008),0,liner)}
   const record=locker(root,n,0,y,w,topH);banks[i].cells.push(record);
  }
  return {banks,cells,paymentScreen,pedestal};
 }
 function kuji(cfg){const root=new TransformNode(cfg.name,scene);root.position.set(cfg.x,0,cfg.z);const m=material("counter",cfg.color);box(root,"counter",2.0,.92,.82,0,.46,0,m,true);box(root,"top",2.08,.06,.88,0,.95,0,white);box(root,"display back",2.0,1.05,.07,0,1.46,.36,m,true);for(let row=0;row<2;row++){box(root,"shelf",1.95,.045,.38,0,1.03+row*.43,.14,white);for(let i=0;i<5;i++){const p=material("gift",["#d9a9d9","#c9dfea","#f0cda7"][i%3]);box(root,"prize package",.25,.29,.20,(i-2)*.35,1.20+row*.43,.12,p)}}label(root,"KUJI / PRIZE DRAW",1.9,.16,0,1.92,.30,"#a990c5","#ffffff");return {...cfg,root,front:new Vector3(0,0,-1),height:1.92}}
 return {box,material,label,lattice,machine,keyLockerZone,kuji};
}