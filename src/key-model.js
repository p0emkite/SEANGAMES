import {MeshBuilder,Mesh,Vector3,VertexData,TransformNode,StandardMaterial,PBRMaterial,Color3,DynamicTexture} from "@babylonjs/core";
import earcut from "earcut";
import {keyHeadHole} from "./cage-geometry.js";
const outline=[[-.032,0],[-.038,-.007],[-.042,-.015],[-.040,-.023],[-.034,-.029],[-.024,-.032],[-.014,-.030],[-.004,-.024],[.006,-.014],[.015,0],[.006,.014],[-.004,.024],[-.014,.030],[-.024,.032],[-.034,.029],[-.040,.023],[-.042,.015],[-.038,.007]];
// Center offset puts the small attachment hole on the original physical pivot.
const attachment=[keyHeadHole.x,keyHeadHole.z],holeRadius=keyHeadHole.radius;
function extruded(scene,name,outer,holes,thickness,mat,parent){
 const rings=[outer,...holes],flat=[],offsets=[];for(let i=0;i<rings.length;i++){if(i)offsets.push(flat.length/2);for(const p of rings[i])flat.push(...p)}
 const n=flat.length/2,pos=[],idx=[],norm=[];
 for(const y of [-thickness/2,thickness/2])for(let i=0;i<n;i++)pos.push(flat[2*i],y,flat[2*i+1]);
 const faces=earcut(flat,offsets,2);for(let i=0;i<faces.length;i+=3){const a=faces[i],b=faces[i+1],c=faces[i+2];idx.push(a,b,c,n+c,n+b,n+a)}
 let start=0;for(const ring of rings){for(let j=0;j<ring.length;j++){const a=start+j,b=start+(j+1)%ring.length;idx.push(a,n+a,b,b,n+a,n+b)}start+=ring.length}
 VertexData.ComputeNormals(pos,idx,norm);const mesh=new Mesh(name,scene),v=new VertexData();v.positions=pos;v.indices=idx;v.normals=norm;v.applyToMesh(mesh);mesh.parent=parent;mesh.material=mat;mesh.isPickable=false;return mesh;
}
export function createKeyModel(scene,f,parent,number,{mobile=false}={}){
 const root=new TransformNode("pink heart key "+number,scene);root.parent=parent;root.metadata={gameplay:true};
 let head=scene.getMaterialByName("translucent pink key head");if(!head){head=mobile?new StandardMaterial("translucent pink key head",scene):new PBRMaterial("translucent pink key head",scene);const color=Color3.FromHexString("#F5B7CE");if(mobile){head.diffuseColor=color;head.specularColor=new Color3(.7,.7,.7);head.specularPower=96}else{head.albedoColor=color.toLinearSpace();head.roughness=.24;head.metallic=0;head.indexOfRefraction=1.48;head.transparencyMode=PBRMaterial.PBRMATERIAL_ALPHABLEND;head.useRadianceOverAlpha=true;head.useSpecularOverAlpha=true}head.alpha=.74;head.backFaceCulling=false}
 const metal=f.material("key silver metal","#c4cad1"),dark=f.material("key groove","#6b747c");
 const hole=Array.from({length:24},(_,i)=>[attachment[0]+Math.cos(i*Math.PI/12)*holeRadius,Math.sin(i*Math.PI/12)*holeRadius]);
 extruded(scene,"heart plastic shell",outline,[hole],.009,head,root);
 extruded(scene,"cut steel key blade",[[.004,-.008],[.018,-.008],[.020,-.006],[.067,-.006],[.075,-.002],[.075,.005],[.069,.009],[.060,.009],[.060,.004],[.053,.004],[.053,.011],[.046,.011],[.046,.006],[.037,.006],[.037,.009],[.004,.009]],[],.0055,metal,root);
 f.box(root,"longitudinal key groove",.043,.0008,.0025,.045,.003,-.002,dark);
 const ring=MeshBuilder.CreateTorus("metal attachment eyelet",{diameter:.021,thickness:.0017,tessellation:20},scene);ring.parent=root;ring.position.set(attachment[0],.0045,0);ring.material=metal;
 const tag=f.label(root,String(number).padStart(2,"0"),.018,.011,-.019,.0048,.016,"#F5B7CE","#543344");tag.rotation.x=Math.PI/2;tag.isPickable=false;
 return root;
}
