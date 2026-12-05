// Shared visual and physical cage geometry. 12 outer edges + 12 face crossbars.
export const cageScale=.58;
export function cageBars(){
 const s=.105,t=.0075,q=s/2,a=[];
 for(const i of [-1,1])for(const j of [-1,1])a.push([s,t,t,0,i*q,j*q],[t,s,t,i*q,0,j*q],[t,t,s,i*q,j*q,0]);
 for(const i of [-1,1]){
  a.push([s,t,t,0,i*q,0],[t,t,s,0,i*q,0]); // top and bottom
  a.push([t,s,t,i*q,0,0],[t,t,s,i*q,0,0]); // left and right
  a.push([s,t,t,0,0,i*q],[t,s,t,0,0,i*q]); // front and back
 }
 return a;
}
export const chute={x:-.285,z:-.235};
export const home={x:0,z:0,y:1.42};
export const bounds={x:.335,z:.255};
export const guards=[
 [.012,.115,.205,-.185,.765,-.205],
 [.19,.115,.012,-.285,.765,-.103]
];
export const tray=[
 [.84,.045,.45,0,.69,.125],
 [.60,.045,.21,.12,.69,-.205],
 [.055,.045,.21,-.3925,.69,-.205],
 [.18,.02,.20,chute.x,.46,chute.z]
];

// Explicit dimensions shared by mesh and collider, in unscaled cage coordinates.
export const eraserSpec=[.081,.046,.077,0,-.018,0];
export const keySpecs=[[.031,.008,.031,.078,-.017,0],[.060,.006,.016,.111,-.017,0]];
export const cageMass=n=>.010+(n%5)*.0012; // 10–14.8 g, including eraser and metal key (estimated).

// Shared small aperture at the original key attachment joint (unscaled key-local units).
export const keyHeadHole={x:-.019,z:0,radius:.0095};
