import {MeshBuilder,TransformNode,Vector3,Quaternion,Color3,StandardMaterial} from "@babylonjs/core";
import {tray,guards,bin,segments,parts} from "./plush-geometry.js";
import {makePlushPhysics} from "./plush-physics.js";
export function buildPlushCabinet(scene,f,cfg){
 const root=new TransformNode(cfg.name,scene);root.position.set(cfg.x,0,cfg.z);root.rotation.y=cfg.rot||0;root.metadata={gameplay:true};
 const w=.93,h=1.88,d=.76,white=f.material("cabinet","#f8f6f2"),metal=f.material("metal","#b6bcc2"),black=f.material("trim","#37363c"),glass=f.material("glass","#dff4f8",.12),pink=f.material("cabinet","#df92b7"),blue=f.material("cabinet","#97aacb"),light=f.material("led","#fff4e0",1,.6);
 const box=(name,w,h,d,x,y,z,m,solid=false)=>f.box(root,name,w,h,d,x,y,z,m,solid);
 box("base right",.61,.64,d,.16,.32,0,white,true);box("base left side",.05,.64,d,-.44,.32,0,white,true);box("base rear",.30,.64,.065,-.26,.32,.345,white,true);box("base lower front",.32,.16,.06,-.26,.08,-.38,white,true);box("base upper front",.32,.27,.06,-.26,.505,-.38,white,true);
 box("prize outlet dark recess",.29,.22,.025,-.26,.255,-.30,black);
 for(const yy of [.165,.375])box("outlet stainless frame",.32,.026,.035,-.26,yy,-.405,metal);
 for(const xx of [-.42,-.10])box("outlet stainless frame",.025,.21,.035,xx,.27,-.405,metal);
 f.label(root,"PRIZE OUT",.27,.10,-.26,.265,-.335,"#e6e2d7","#3b353a");
 box("front service panel",.56,.55,.02,.165,.33,-.385,white);box("coin slot",.12,.12,.025,.32,.48,-.405,metal);box("coin insert",.052,.009,.02,.32,.50,-.425,black);box("coin return",.077,.045,.025,.32,.35,-.411,black);
 box("top",w,.17,d,0,h-.085,0,white,true);box("header lower trim",w-.08,.018,.03,0,h-.18,-.385,metal);f.label(root,"SEAN TOYS",w-.12,.115,0,h-.092,-.39,"#dce6ec","#414b64");box("back",w,1.03,.04,0,1.19,.36,white,true);
 for(const x of [-w/2+.035,w/2-.035])for(const z of [-.35,.35])box("frame",.07,1.03,.07,x,1.19,z,white,true);
 for(const x of [-.43,.43])box("side glass",.012,1.01,.65,x,1.19,0,glass);box("front glass",w-.14,1.01,.012,0,1.19,-.352,glass,true);box("header lamp",w-.16,.025,.028,0,1.67,-.29,light);
 for(const a of tray)box("floor tray",...a,white);for(const a of guards)box("chute guard",...a,white);for(const a of bin)box("chute liner",...a,black);
 box("control deck",.64,.085,.19,0,.665,-.445,white,true);box("control panel graphic",.59,.012,.15,0,.715,-.445,blue);box("joystick shaft",.022,.065,.022,-.22,.75,-.445,metal);
 const joy=MeshBuilder.CreateSphere("joystick",{diameter:.064,segments:12},scene);joy.parent=root;joy.position.set(-.22,.79,-.445);joy.material=pink;const btn=MeshBuilder.CreateCylinder("button",{diameter:.073,height:.027,tessellation:16},scene);btn.parent=root;btn.position.set(.22,.733,-.445);btn.material=pink;box("credit display",.12,.01,.045,0,.724,-.445,black);
 for(const x of [-.35,.35])for(const z of [-.27,.27])box("cabinet feet",.055,.035,.055,x,.0175,z,metal);
 return {...cfg,root,front:new Vector3(-Math.sin(root.rotation.y),0,-Math.cos(root.rotation.y)),height:h};
}
export function buildPlushGame(scene,f,cab,mobile){
 const s=makePlushPhysics(),root=new TransformNode("plush gameplay",scene);root.parent=cab.root;root.metadata={gameplay:true};
 const metal=f.material("metal","#929aa5"),dark=f.material("trim","#454550"),box=(parent,name,w,h,d,x,y,z,m)=>f.box(parent,name,w,h,d,x,y,z,m);
 const group=(name,parent)=>{const g=new TransformNode(name,scene);g.parent=parent;g.metadata={gameplay:true};return g};
 for(const x of [-.37,.37])box(root,"gantry fixed rail",.02,.024,.60,x,1.64,0,metal);
 const bridge=group("gantry bridge",root);box(bridge,"cross rail",.78,.028,.033,0,1.62,0,metal);const carriage=group("moving carriage",bridge);box(carriage,"carriage",.14,.08,.12,0,1.58,0,metal);const wire=box(carriage,"claw cable",.009,1,.009,0,1.5,0,dark);
 const head=group("claw head",root),cylinder=MeshBuilder.CreateCylinder("claw hub",{diameter:.106,height:.10,tessellation:16},scene);cylinder.parent=head;cylinder.material=metal;
 const fingers=s.fingers.map((finger)=>{const g=group("claw head",root),shape=group("rigid prong geometry",g);shape.rotationQuaternion=new Quaternion(finger.yaw.x,finger.yaw.y,finger.yaw.z,finger.yaw.w);for(const [a,b] of segments){const A=new Vector3(...a),B=new Vector3(...b),d=B.subtract(A),o=MeshBuilder.CreateBox("rigid steel prong",{width:.02,height:d.length(),depth:.026},scene);o.parent=shape;o.position.copyFrom(A.add(B).scale(.5));o.rotation.z=Math.atan2(d.x,-d.y);o.material=metal}return g});
 const prizes=s.prizes.map(p=>{const g=group(p.recipe.name,root),m=f.material("toy",p.recipe.color),eye=f.material("toy eyes","#342c2b");for(const [x,y,z,r] of parts){const o=MeshBuilder.CreateSphere("plush part",{diameter:r*2*p.recipe.scale,segments:mobile?6:12},scene);o.parent=g;o.position.set(x*p.recipe.scale,y*p.recipe.scale,z*p.recipe.scale);o.material=m}for(const x of [-.020,.020]){const o=MeshBuilder.CreateSphere("plush eye",{diameter:.011,segments:6},scene);o.parent=g;o.position.set(x*p.recipe.scale,.075*p.recipe.scale,-.047*p.recipe.scale);o.material=eye}return g});
 const marker=group("plush landing marker",root),mark=new StandardMaterial("landing indicator",scene);mark.disableLighting=true;mark.emissiveColor=new Color3(.1,1,.73);mark.alpha=.8;const ring=MeshBuilder.CreateTorus("landing ring",{diameter:.16,thickness:.004,tessellation:24},scene);ring.parent=marker;ring.material=mark;ring.isPickable=false;marker.setEnabled(false);
 const g={cab,s,root,bridge,carriage,wire,head,fingers,prizes,marker,kind:"plush"};visualPlush(g,false);return g;
}
function pose(mesh,body){const p=body.translation(),q=body.rotation();mesh.position.set(p.x,p.y,p.z);if(!mesh.rotationQuaternion)mesh.rotationQuaternion=Quaternion.Identity();mesh.rotationQuaternion.set(q.x,q.y,q.z,q.w)}
export function visualPlush(g,selected){const {s}=g;g.bridge.position.z=s.z;g.carriage.position.x=s.x;pose(g.head,s.hub);g.wire.scaling.y=Math.max(.015,1.54-s.hub.translation().y);g.wire.position.y=(1.54+s.hub.translation().y)/2;s.fingers.forEach((f,i)=>pose(g.fingers[i],f.body));s.prizes.forEach((p,i)=>{g.prizes[i].setEnabled(p.active);if(p.active)pose(g.prizes[i],p.body)});let y=.71;for(const p of s.prizes)if(p.active&&Math.hypot(p.body.translation().x-s.x,p.body.translation().z-s.z)<.12)y=Math.max(y,p.body.translation().y+.11*p.recipe.scale);g.marker.position.set(s.x,y+.006,s.z);g.marker.setEnabled(selected&&s.phase==="idle"&&s.credits>0)}
