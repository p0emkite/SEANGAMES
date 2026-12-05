import {MeshBuilder,Vector3,Color3,DynamicTexture,StandardMaterial,HemisphericLight,DirectionalLight,ShadowGenerator,TransformNode} from "@babylonjs/core";

export function createRoom(scene,f){
 const root=new TransformNode("store",scene);
 const mat=(name,hex,fill=0)=>{
  const m=f.material(name,hex);
  if(fill)m.emissiveColor=Color3.FromHexString(hex).scale(fill);
  return m;
 };
 const wall=mat("warm porcelain walls","#f4f1ef",.14),ceiling=mat("white ceiling","#faf8f7",.43);
 const trim=mat("satin aluminum","#b9b3b7"),pink=mat("dusty rose panels","#e9bdd1",.15);
 const white=mat("white trim","#fff9f5",.22),dark=mat("charcoal detailing","#514650",.1);
 const warm=mat("recessed LED","#fff4e6",.9),rose=mat("rose LED","#ffd4e9",.9);
 const glass=f.material("entrance glazing","#b6d6e7",.33);
 const b=(name,w,h,d,x,y,z,m,solid=false)=>f.box(root,name,w,h,d,x,y,z,m,solid);
 // Full-size UV atlas: individual tile shading, grout and subtle veining.
 const size=2048,tex=new DynamicTexture("porcelain atlas",{width:size,height:size},scene,true);
 const c=tex.getContext();c.fillStyle="#bfbabd";c.fillRect(0,0,size,size);
 let seed=91;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const nx=20,nz=28,tw=size/nx,th=size/nz;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const x=i*tw,y=j*th,t=238+Math.floor(rnd()*10);
  c.fillStyle="rgb("+t+","+(t-3)+","+(t-2)+")";c.fillRect(x+2,y+2,tw-4,th-4);
  c.save();c.beginPath();c.rect(x+3,y+3,tw-6,th-6);c.clip();
  for(let n=0;n<3;n++){c.strokeStyle="rgba(168,154,161,"+(.025+rnd()*.045)+")";c.lineWidth=.7+rnd();c.beginPath();c.moveTo(x,y+rnd()*th);c.bezierCurveTo(x+tw*.4,y+rnd()*th,x+tw*.7,y+rnd()*th,x+tw,y+rnd()*th);c.stroke()}
  c.restore();
  c.fillStyle="rgba(255,255,255,.5)";c.fillRect(x+2,y+2,tw-4,1);
 }
 tex.update();tex.anisotropicFilteringLevel=8;
 const floor=MeshBuilder.CreateGround("tile floor",{width:10,height:14},scene);
 const fm=new StandardMaterial("polished porcelain",scene);fm.diffuseTexture=tex;fm.diffuseColor=new Color3(.94,.94,.94);fm.specularColor=new Color3(.25,.25,.25);fm.specularPower=80;fm.ambientColor=new Color3(.24,.24,.24);floor.material=fm;floor.checkCollisions=true;floor.receiveShadows=true;
 const walls=[b("rear wall",10,3,.16,0,1.5,7,wall,true),b("entrance wall",10,3,.16,0,1.5,-7,wall,true)];
 for(const x of [-5,5]){
  walls.push(b("side wall",.16,3,14,x,1.5,0,wall,true));
  b("lower wall panel",.035,.90,13.8,x*.979,.48,0,pink);
  b("panel cap",.052,.05,13.8,x*.976,.95,0,white);
  b("skirting",.075,.115,13.8,x*.975,.058,0,trim);
  b("ceiling cove",.18,.11,13.8,x*.964,2.92,0,white);
  b("cove light",.025,.027,13.6,x*.943,2.87,0,rose);
  for(const z of [-6,-3,0,3,6])b("wall pilaster",.07,2.85,.12,x*.977,1.48,z,white);
 }
 walls.forEach(m=>m.receiveShadows=true);
 b("ceiling",10,.10,14,0,3.05,0,ceiling);
 for(const z of [-5.4,-2.7,0,2.7,5.4])for(const x of [-2.65,0,2.65]){
  b("recessed light frame",1.38,.035,.36,x,2.974,z,trim);
  b("recessed diffuser",1.29,.02,.29,x,2.95,z,warm);
 }
 for(const z of [-6.72,6.72]){b("perimeter soffit",9.6,.10,.24,0,2.92,z,white);b("perimeter LED",9.4,.025,.035,0,2.86,z,rose)}
 // Entrance facade is decorative for the enclosed exploration prototype.
 b("entry header",2.65,.19,.13,0,2.39,-6.84,white);
 b("entry glass backing",2.52,2.18,.035,0,1.16,-6.86,mat("entry blue","#8ea6b6",.25));
 for(const x of [-.63,.63]){
  b("entry pane",1.22,2.12,.035,x,1.16,-6.79,glass);
  for(const xx of [x-.61,x+.61])b("entry jamb",.045,2.2,.07,xx,1.16,-6.76,trim);
  for(const y of [.08,2.24])b("entry rail",1.26,.065,.07,x,y,-6.76,trim);
  b("door handle",.035,.28,.075,x*.22,1.12,-6.69,white);
 }
 f.label(root,"ENTRANCE / EXIT",2.15,.20,0,2.40,-6.75,"#f8f2f4","#86707d").rotation.y=Math.PI;
 b("feature sign backing",4.2,.62,.065,0,2.52,6.84,pink);
 f.label(root,"SEAN GAMES",3.9,.44,0,2.52,6.796,"#e9bdd1","#794b69");
 for(const p of [{x:-4.87,z:2.65,rot:-Math.PI/2,text:"PLAY / COLLECT",bg:"#f2dce5"},{x:4.87,z:3.15,rot:Math.PI/2,text:"PRIZE ARCADE",bg:"#e4dcee"}]){
  const panel=new TransformNode("wall poster",scene);panel.position.set(p.x,1.97,p.z);panel.rotation.y=p.rot;
  f.box(panel,"poster frame",.96,.72,.06,0,0,0,white);
  f.label(panel,p.text,.86,.49,0,0,-.04,p.bg,"#795970");
 }
 const hemi=new HemisphericLight("soft neutral ambient",new Vector3(0,1,0),scene);hemi.intensity=.95;hemi.groundColor=new Color3(.87,.86,.86);
 const dir=new DirectionalLight("main soft overhead",new Vector3(-.35,-1,.25),scene);dir.position=new Vector3(4,8,-4);dir.intensity=.65;dir.diffuse=new Color3(1,.97,.94);
 dir.shadowMinZ=.1;dir.shadowMaxZ=26;dir.orthoLeft=-10;dir.orthoRight=10;dir.orthoTop=10;dir.orthoBottom=-10;
 const shadow=new ShadowGenerator(1024,dir);shadow.usePercentageCloserFiltering=true;shadow.bias=.0015;shadow.normalBias=.025;shadow.setDarkness(.22);
 function addShadows(){
  for(const m of scene.meshes){if(m.isDescendantOf(root)||m===floor||!m.material||m.material.alpha<.99||m.getTotalVertices()===0)continue;
   if(["base","kick","top","back","frame","compartment","counter","display back","control deck","prize package"].includes(m.name))shadow.addShadowCaster(m,false);
  }
 }
 return {root,shadow,addShadows};
}
