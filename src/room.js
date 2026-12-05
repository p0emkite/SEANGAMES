import {MeshBuilder,Vector3,Color3,DynamicTexture,StandardMaterial,HemisphericLight,DirectionalLight,SpotLight,ShadowGenerator,TransformNode,MirrorTexture,Plane} from "@babylonjs/core";
import {makeSilk,makeMarble} from "./surfaces.js";

export function createRoom(scene,f){
 const root=new TransformNode("store",scene);
 const mat=(name,hex,shine=.1,emission=0)=>{
  const m=f.material(name,hex);m.specularColor=new Color3(shine,shine,shine);m.specularPower=64;
  if(emission)m.emissiveColor=Color3.FromHexString(hex).scale(emission);
  return m;
 };
 const wall=mat("white silk wallpaper","#fdfcfb",.035,.22),skirt=mat("white satin skirting","#eeedeb",.12);
 const slab=mat("exposed concrete soffit","#424448",.025,.035),beam=mat("graphite steel","#323539",.13,.025);
 const duct=mat("galvanized duct","#7d8287",.34),band=mat("duct seams","#60656a",.28),pipe=mat("utility pipes","#555b61",.22);
 const aluminum=mat("brushed aluminum","#a9afb3",.45),glass=f.material("automatic door glazing","#d2e3e7",.20);
 const lamp=mat("track lamp housing","#292c30",.18),lens=mat("warm white lens","#fff3dc",.06,.8);
 const b=(name,w,h,d,x,y,z,m,solid=false)=>f.box(root,name,w,h,d,x,y,z,m,solid);
 function cylinder(name,d,h,x,y,z,m,axis="y",parent=root){const o=MeshBuilder.CreateCylinder(name,{diameter:d,height:h,tessellation:24},scene);o.parent=parent;o.position.set(x,y,z);o.material=m;if(axis==="z")o.rotation.x=Math.PI/2;if(axis==="x")o.rotation.z=Math.PI/2;return o}
 const tex=makeMarble(scene);
 const floor=MeshBuilder.CreateGround("marble floor",{width:10,height:14},scene);
 const fm=new StandardMaterial("polished white marble",scene);fm.diffuseTexture=tex;fm.diffuseColor=new Color3(.96,.96,.96);fm.specularColor=new Color3(.20,.20,.20);fm.specularPower=100;fm.ambientColor=new Color3(.18,.18,.18);floor.material=fm;floor.receiveShadows=true;floor.checkCollisions=true;
 const mirror=new MirrorTexture("subtle marble reflection",1024,scene,true);mirror.mirrorPlane=new Plane(0,-1,0,0);mirror.level=.10;mirror.blurKernel=24;mirror.refreshRate=2;mirror.renderList=[];fm.reflectionTexture=mirror;
 // Bright near-white silk with independent fine relief and a restrained ambient lift.
 const silk=makeSilk(scene);wall.diffuseColor=new Color3(.97,.97,.97);wall.diffuseTexture=silk.color;wall.bumpTexture=silk.normal;
 wall.emissiveTexture=silk.color;wall.emissiveColor=new Color3(.28,.28,.28);wall.ambientColor=new Color3(.24,.24,.24);wall.specularPower=48;
 const walls=[b("rear silk wall",10,3,.16,0,1.5,7,wall,true)];
 for(const x of [-5,5]){walls.push(b("side silk wall",.16,3,14,x,1.5,0,wall,true));b("skirting",.065,.10,13.8,x*.977,.05,0,skirt)}
 b("rear skirting",9.8,.10,.06,0,.05,6.88,skirt);
 // Entrance opening is 3.6 m wide, with fixed sidelights and two moving leaves.
 for(const x of [-3.4,3.4])walls.push(b("entrance side wall",3.2,3,.16,x,1.5,-7,wall,true));
 walls.push(b("entrance lintel",3.6,.50,.16,0,2.75,-7,wall,true));
 for(const x of [-1.77,1.77])b("entry outer jamb",.065,2.5,.10,x,1.25,-6.91,aluminum);
 b("automatic door motor header",3.6,.19,.20,0,2.40,-6.84,aluminum);
 b("door sensor",.20,.055,.045,0,2.29,-6.725,beam);
 b("door threshold",3.6,.025,.14,0,.015,-6.84,aluminum);
 const doors=[];
 function pane(parent,width,x,solid){
  const p=f.box(parent,"door glass",width-.06,2.20,.028,x,1.16,-6.85,glass,solid);
  for(const side of [-1,1])f.box(parent,"door vertical aluminum",.035,2.26,.065,x+side*(width/2-.018),1.16,-6.85,aluminum);
  for(const y of [.045,2.275])f.box(parent,"door horizontal aluminum",width,.045,.065,x,y,-6.85,aluminum);
  // Discreet safety markings instead of a handle on automatic sliding doors.
  for(const y of [1.07,1.14])f.box(parent,"frosted safety stripe",width-.07,.018,.006,x,y,-6.825,skirt);
  return p;
 }
 for(const sign of [-1,1]){
  pane(root,.87,sign*1.30,true);
  const leaf=new TransformNode("automatic sliding leaf",scene);leaf.parent=root;leaf.position.x=sign*.445;leaf.position.z=.075;const panel=pane(leaf,.89,0,true);doors.push({leaf,panel,sign});
 }
 // A lit exterior landing is decorative; a boundary preserves the 10 x 14 m play space.
 const landing=b("outside landing",3.6,.035,1.2,0,-.02,-7.57,skirt);
 b("outside landing back",3.6,2.5,.08,0,1.25,-8.15,mat("outside neutral","#bec6ca",.04,.12));
 const barrier=b("map boundary",3.6,2.5,.05,0,1.25,-7.04,wall,true);barrier.isVisible=false;
 walls.forEach(m=>m.receiveShadows=true);
 // Exposed black concrete soffit, structural steel, ducts and suspended track rails.
 b("exposed concrete ceiling",10,.13,14,0,3.065,0,slab);
 for(const z of [-5.5,-2.75,0,2.75,5.5])b("steel cross beam",9.85,.13,.15,0,2.91,z,beam);
 for(const x of [-3.9,3.9])b("longitudinal girder",.13,.13,13.8,x,2.91,0,beam);
 for(const x of [-3.25,3.25]){
  cylinder("round HVAC duct",.20,13.6,x,2.82,0,duct,"z");
  for(const z of [-6,-4,-2,0,2,4,6])cylinder("duct flange",.213,.022,x,2.82,z,band,"z");
  for(const z of [-5,-1,3,6]){b("duct support",.24,.018,.045,x,2.70,z,band);for(const s of [-1,1])cylinder("hanger rod",.010,.24,x+s*.115,2.82,z,band)}
 }
 cylinder("transverse duct",.15,6.4,0,2.84,4.8,duct,"x");
 for(const x of [-2,-1.76,1.76,2]){
  cylinder("exposed conduit",.028,13.6,x,2.94,0,pipe,"z");
  for(const z of [-4,0,4])cylinder("conduit coupling",.038,.05,x,2.94,z,band,"z");
 }
 for(const x of [-.24,.24])b("cable tray side",.028,.05,13.6,x,2.91,0,beam);
 for(let z=-6.5;z<=6.5;z+=.40)b("cable tray rung",.48,.018,.032,0,2.885,z,band);
 const heads=[];
 for(const x of [-2.65,0,2.65]){
  b("black lighting track",.055,.045,13.0,x,2.73,0,beam);
  for(const z of [-5.2,-2.6,0,2.6,5.2]){
   b("track suspension",.018,.20,.018,x,2.85,z,band);
   const mount=new TransformNode("track spotlight",scene);mount.parent=root;mount.position.set(x,2.65,z);mount.rotation.z=(x===0?(z>0?.16:-.16):Math.sign(x)*.30);
   cylinder("spot housing",.105,.16,0,-.025,0,lamp,"y",mount);
   cylinder("spot lens",.091,.008,0,-.109,0,lens,"y",mount);
   cylinder("spot rim",.110,.012,0,-.103,0,band,"y",mount);
   cylinder("track swivel",.043,.08,0,.075,0,band,"y",mount);
   heads.push(mount);
  }
 }
 const hemi=new HemisphericLight("neutral ceiling bounce",new Vector3(0,1,0),scene);hemi.intensity=.82;hemi.groundColor=new Color3(.84,.84,.83);
 const dir=new DirectionalLight("diffuse overhead",new Vector3(-.28,-1,.22),scene);dir.position=new Vector3(3,7,-3);dir.intensity=.30;dir.diffuse=new Color3(1,.99,.97);
 dir.shadowMinZ=.1;dir.shadowMaxZ=22;dir.orthoLeft=-9;dir.orthoRight=9;dir.orthoTop=10;dir.orthoBottom=-10;
 const shadow=new ShadowGenerator(2048,dir);shadow.usePercentageCloserFiltering=true;shadow.bias=.0015;shadow.normalBias=.025;shadow.setDarkness(.22);
 for(const [x,z] of [[-2.65,-3.5],[2.65,2.6]]){
  const spot=new SpotLight("track illumination",new Vector3(x,2.45,z),new Vector3(-x*.16,-1,0),Math.PI*.63,2,scene);spot.diffuse=new Color3(1,.97,.91);spot.intensity=.23;spot.range=7;
 }
 function addShadows(){
  for(const m of scene.meshes){
   if(m===floor||!m.material||m.material.alpha<.99||m.getTotalVertices()===0)continue;
   if(m.isDescendantOf(root)){
    if(["black lighting track","spot housing","spot lens","round HVAC duct","steel cross beam","exposed concrete ceiling","rear silk wall","side silk wall","automatic door motor header","door vertical aluminum"].includes(m.name))mirror.renderList.push(m);
    continue;
   }
   if(["base","kick","top","back","frame","compartment","counter","display back","control deck","prize package"].includes(m.name)){shadow.addShadowCaster(m,false);mirror.renderList.push(m);m.receiveShadows=true;}
  }
  shadow.getShadowMap().refreshRate=0; // Static fixtures; re-enable when moving claw physics is added.
 }
 let opening=0;
 function updateDoor(position,dt){
  const near=Math.abs(position.x)<2.0&&Math.abs(position.z+6.85)<2.1;
  opening+=(Number(near)-opening)*(1-Math.exp(-dt*5.5));
  if(Math.abs(opening-Number(near))<.002)opening=Number(near);
  for(const {leaf,panel,sign} of doors){leaf.position.x=sign*(.445+opening*.87);panel.checkCollisions=opening<.84}
 }
 return {root,shadow,addShadows,updateDoor};
}
