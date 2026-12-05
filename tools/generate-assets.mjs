import {mkdirSync,writeFileSync} from "node:fs";
function makeAssets(){
 const materials=[],meshes=[],nodes=[],views=[],accessors=[],chunks=[],cache=new Map();let offset=0;
 const rgb=hex=>[0,2,4].map(i=>{const v=parseInt(hex.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
 function mat(name,hex,metallicFactor,roughnessFactor,alpha=1,emissive=null){
  const m={name,pbrMetallicRoughness:{baseColorFactor:[...rgb(hex),alpha],metallicFactor,roughnessFactor}};
  if(alpha<1){m.alphaMode="BLEND";m.doubleSided=true}if(emissive)m.emissiveFactor=emissive;
  return materials.push(m)-1;
 }
 const pink=mat("Rose powder coated cabinet","d58aad",.13,.32),white=mat("Warm porcelain plastic","f5f2ef",.02,.36),black=mat("Graphite rubber and recess","29242d",.0,.65),chrome=mat("Brushed stainless steel","c4c7c9",.92,.29),darkMetal=mat("Anodized alloy","747981",.80,.40),glass=mat("Clear acrylic","f1f8fa",0,.12,.09),light=mat("Neutral LED diffuser","fff7f2",0,.24,1,[.55,.46,.42]),button=mat("Pink translucent button","efadc8",.08,.22,1,[.15,.05,.09]);
 function addArray(arr,target,kind,components){
  const pad=(4-offset%4)%4;if(pad){chunks.push(new Uint8Array(pad));offset+=pad}
  const bytes=new Uint8Array(arr.buffer);const view=views.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target})-1;chunks.push(bytes);offset+=bytes.length;
  const a={bufferView:view,componentType:kind,count:arr.length/components,type:components===3?"VEC3":"SCALAR"};
  if(components===3&&target===34962){a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<arr.length;i++) {const k=i%3;a.min[k]=Math.min(a.min[k],arr[i]);a.max[k]=Math.max(a.max[k],arr[i]);}}
  return accessors.push(a)-1;
 }
 function mesh(key,positions,normals,indices,material){
  if(cache.has(key))return cache.get(key);
  const p=addArray(new Float32Array(positions),34962,5126,3),n=addArray(new Float32Array(normals),34962,5126,3),ix=addArray(new Uint16Array(indices),34963,5123,1);
  const idx=meshes.push({name:key,primitives:[{attributes:{POSITION:p,NORMAL:n},indices:ix,material}]})-1;cache.set(key,idx);return idx;
 }
 function part(name,mi,x,y,z,q){const n={name,mesh:mi,translation:[x,y,z]};if(q)n.rotation=q;nodes.push(n)}
 function rounded(name,w,h,d,r,x,y,z,m){
  const key=["rounded",w,h,d,r,m].join(":");let mi=cache.get(key);
  if(mi===undefined){
   const half=[w/2,h/2,d/2],rad=Math.min(r,...half.map(a=>a*.95)),inner=half.map(a=>a-rad),p=[],n=[],idx=[];
   // u cross v equals outward face normal. Samples are dense around the bevel.
   const faces=[[0,1,1,2],[0,-1,2,1],[1,1,2,0],[1,-1,0,2],[2,1,0,1],[2,-1,1,0]];
   const samples=a=>[-half[a],-half[a]+rad*.20,-half[a]+rad*.52,-inner[a],inner[a],half[a]-rad*.52,half[a]-rad*.20,half[a]];
   for(const [axis,sign,u,v] of faces){
    const us=samples(u),vs=samples(v),base=p.length/3;
    for(const vv of vs)for(const uu of us){const a=[0,0,0];a[axis]=sign*half[axis];a[u]=uu;a[v]=vv;const c=a.map((x,i)=>Math.max(-inner[i],Math.min(inner[i],x))),delta=a.map((x,i)=>x-c[i]),l=Math.hypot(...delta)||1;const normal=delta.map(x=>x/l);p.push(...c.map((x,i)=>x+normal[i]*rad));n.push(...normal)}
    for(let j=0;j<7;j++)for(let i=0;i<7;i++){const a=base+j*8+i,b=a+1,c=a+8,d=c+1;idx.push(a,b,c,b,d,c)}
   }
   mi=mesh(key,p,n,idx,m);
  }part(name,mi,x,y,z);
 }
 function cyl(name,r,h,x,y,z,m,q=null,rt=r){
  const key=["cyl",r,h,m,rt].join(":");let mi=cache.get(key);
  if(mi===undefined){
   const p=[],n=[],idx=[],N=32;
   for(let j=0;j<=1;j++)for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,rr=j?rt:r;const nx=Math.cos(a),nz=Math.sin(a),ny=(r-rt)/h,l=Math.hypot(nx,ny,nz);p.push(rr*nx,(j-.5)*h,rr*nz);n.push(nx/l,ny/l,nz/l)}
   for(let i=0;i<N;i++){const a=i,b=i+1,c=i+N+1,d=c+1;idx.push(a,c,b,b,c,d)}
   for(const s of [-1,1]){const base=p.length/3,rr=s===1?rt:r;p.push(0,s*h/2,0);n.push(0,s,0);for(let i=0;i<=N;i++){const a=i/N*Math.PI*2;p.push(rr*Math.cos(a),s*h/2,rr*Math.sin(a));n.push(0,s,0)}for(let i=0;i<N;i++){if(s===1)idx.push(base,base+i+2,base+i+1);else idx.push(base,base+i+1,base+i+2)}}
   mi=mesh(key,p,n,idx,m);
  }part(name,mi,x,y,z,q);
 }
 function rod(name,a,b,r,m){const v=b.map((x,i)=>x-a[i]),l=Math.hypot(...v),u=v.map(x=>x/l);let q;if(u[1]<-.99999)q=[1,0,0,0];else{q=[u[2],0,-u[0],1+u[1]];const len=Math.hypot(...q);q=q.map(x=>x/len)}cyl(name,r,l,...a.map((x,i)=>(x+b[i])/2),m,q)}
 const B=rounded;
 B("base",.93,.64,.76,.025,0,.32,0,pink);B("kick",.89,.075,.77,.012,0,.065,0,black);
 B("front service panel",.865,.525,.022,.012,0,.35,-.390,pink);B("service panel inset",.835,.49,.006,.005,0,.35,-.404,pink);
 B("top",.93,.20,.76,.025,0,1.78,0,pink);B("header lower trim",.91,.015,.035,.005,0,1.685,-.383,chrome);
 B("back",.90,.99,.045,.008,0,1.18,.357,white);
 for(const x of [-.435,.435])for(const z of [-.35,.35])B("frame",.05,.99,.05,.009,x,1.185,z,pink);
 for(const x of [-.435,.435]){
  B("side glass",.009,.96,.65,.002,x,1.185,0,glass);
  B("interior LED",.013,.955,.012,.003,x*.94,1.185,-.318,light);
  B("metal window edge",.009,.97,.015,.002,x*.94,1.185,-.358,chrome);
 }
 B("front glass",.83,.96,.009,.002,0,1.185,-.350,glass);
 for(const y of [.70,1.67])B("window rail",.84,.017,.020,.003,0,y,-.358,chrome);
 B("prize tray",.83,.045,.66,.009,0,.69,0,white);
 // X/Z gantry and articulated-looking metal claw with visible joints.
 for(const z of [-.245,.245])rod("linear gantry rail",[-.385,1.62,z],[.385,1.62,z],.012,chrome);
 for(const x of [-.095,.095])rod("cross gantry rail",[x,1.59,-.25],[x,1.59,.25],.010,darkMetal);
 B("carriage",.15,.078,.14,.009,0,1.56,0,pink);
 cyl("cable guide",.025,.026,0,1.509,0,chrome);rod("claw suspension cable",[0,1.50,0],[0,1.405,0],.004,black);
 cyl("claw motor",.026,.071,0,1.37,0,chrome);cyl("claw collar",.038,.020,0,1.324,0,darkMetal);
 for(let j=0;j<3;j++){const a=j*Math.PI*2/3,u=[Math.cos(a),0,Math.sin(a)];const p=(r,y)=>[u[0]*r,y,u[2]*r];const points=[p(.027,1.32),p(.064,1.27),p(.075,1.215),p(.043,1.175)];for(let k=0;k<3;k++)rod("claw arm "+j+" segment "+k,points[k],points[k+1],.0075,chrome);for(const q of points.slice(0,3))cyl("claw pivot",.009,.012,...q,darkMetal);}
 B("control deck",.93,.085,.19,.022,0,.69,-.44,pink);
 B("control panel",.86,.009,.15,.006,0,.738,-.444,white);
 cyl("joystick bezel",.045,.012,-.223,.746,-.445,chrome);cyl("joystick rubber",.029,.025,-.223,.761,-.445,black,null,.020);
 cyl("joystick shaft",.009,.055,-.223,.789,-.445,chrome);B("joystick grip",.055,.055,.055,.024,-.223,.830,-.445,button);
 cyl("button ring",.044,.014,.223,.75,-.445,chrome);cyl("push button",.035,.020,.223,.766,-.445,button);
 B("credit display",.125,.007,.051,.004,0,.746,-.442,black);
 B("chute rim",.49,.225,.034,.015,0,.25,-.411,chrome);B("chute",.439,.178,.020,.010,0,.25,-.434,black);B("chute lower lip",.43,.018,.032,.006,0,.169,-.443,pink);
 B("coin slot",.071,.11,.023,.006,.335,.408,-.411,chrome);B("coin insert",.009,.048,.007,.335,.429,-.427,black);B("coin return",.038,.025,.010,.335,.374,-.428,black);
 for(const x of [-.38,.38])for(const y of [.125,.585])cyl("panel screw",.006,.004,x,y,-.410,chrome,[Math.SQRT1_2,0,0,Math.SQRT1_2]);
 for(let i=0;i<7;i++)B("vent slot",.12,.007,.004,.001,-.33,.13+i*.018,-.414,black);
 for(const x of [-.35,.35])for(const z of [-.27,.27])cyl("leveling foot",.033,.037,x,.019,z,black);
 const padding=(4-offset%4)%4;if(padding){chunks.push(new Uint8Array(padding));offset+=padding}
 const doc={asset:{version:"2.0",generator:"SEANGAMES original parametric cabinet"},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials,accessors,bufferViews:views,buffers:[{byteLength:offset}]};
 const json=JSON.stringify(doc),jp=(4-json.length%4)%4,jlen=json.length+jp,total=12+8+jlen+8+offset;
 const glb=new Uint8Array(total),dv=new DataView(glb.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,jlen,true);dv.setUint32(16,0x4e4f534a,true);glb.fill(32,20,20+jlen);for(let i=0;i<json.length;i++)glb[20+i]=json.charCodeAt(i);let pos=20+jlen;dv.setUint32(pos,offset,true);dv.setUint32(pos+4,0x004e4942,true);pos+=8;for(const ch of chunks){glb.set(ch,pos);pos+=ch.length}
 // Radiance RGBE environment: softly lit interior with bright strip sources, generated locally.
 const W=256,H=128,header="#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y "+H+" +X "+W+"\n",bytes=Array.from(header,c=>c.charCodeAt(0));
 for(let y=0;y<H;y++){
  const channels=[[],[],[],[]];for(let x=0;x<W;x++){
   const phi=(x+.5)/W*2*Math.PI,theta=(y+.5)/H*Math.PI,up=Math.cos(theta),wall=Math.exp(-Math.pow(up/.65,2)),ceiling=Math.max(0,up);
   const rect=(a,b,s)=>Math.exp(-Math.pow(Math.sin((phi-a)/2)/s,8)-Math.pow((theta-b)/.16,8));
   const panels=4.0*(rect(.8,.49,.24)+rect(2.9,.57,.22)+rect(5.1,.52,.25));
   const fill=.14+wall*.42+ceiling*.15+panels,rr=fill*1.02,gg=fill,bb=fill*.97,max=Math.max(rr,gg,bb),e=Math.floor(Math.log2(max))+1,k=256/Math.pow(2,e);
   channels[0].push(Math.min(255,Math.floor(rr*k)));channels[1].push(Math.min(255,Math.floor(gg*k)));channels[2].push(Math.min(255,Math.floor(bb*k)));channels[3].push(e+128);
  }
  bytes.push(2,2,W>>8,W&255);for(const ch of channels)for(let i=0;i<W;i+=128)bytes.push(Math.min(128,W-i),...ch.slice(i,i+128));
 }
 return {glb,hdr:new Uint8Array(bytes),nodes:nodes.length,meshes:meshes.length,triangles:meshes.reduce((s,m)=>s+accessors[m.primitives[0].indices].count/3,0)};
}
const a=makeAssets();mkdirSync("public/models",{recursive:true});mkdirSync("public/environments",{recursive:true});writeFileSync("public/models/key-cabinet.glb",a.glb);writeFileSync("public/environments/arcade.hdr",a.hdr);console.log(a.nodes+" GLB parts, "+a.glb.length+" bytes");
