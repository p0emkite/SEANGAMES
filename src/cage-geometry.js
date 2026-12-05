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
export const keyCabinetHeight=1.52;
export const gantryLowering=1.88-keyCabinetHeight;
export const home={x:chute.x,z:chute.z,y:1.42-gantryLowering};
export const chuteLeft=-.429,chuteRight=-.191;
export const chuteWidth=chuteRight-chuteLeft,chuteCenterX=(chuteLeft+chuteRight)/2;
export const bounds={x:.335,z:.255};
export const guards=[
 [.012,.115,.205,-.185,.765,-.205],
 [.250,.115,.012,-.310,.765,-.103]
];
export const tray=[
 [.84,.045,.45,0,.69,.125],
 [.60,.045,.21,.12,.69,-.205],
 [.054,.02,.20,-.402,.46,chute.z],
 [.184,.02,.20,-.283,.46,chute.z]
];

// Explicit dimensions shared by mesh and collider, in unscaled cage coordinates.
export const eraserSpec=[.081,.046,.077,0,-.018,0];
export const keySpecs=[[.031,.008,.031,.078,-.017,0],[.060,.006,.016,.111,-.017,0]];
export const cageMass=n=>.010+(n%5)*.0012; // 10–14.8 g, including eraser and metal key (estimated).

// Shared small aperture at the original key attachment joint (unscaled key-local units).
export const keyHeadHole={x:-.019,z:0,radius:.0095};

// Interior shaft opening, matching the existing physical wall coordinates.
export const chuteFront=-.326,chuteBack=-.116;

// Recessed liner faces sit strictly inside the pink base cutout. Never share a plane with painted shell.
export function chuteLiner(){
 const inset=.006,t=.012,h=.247,y=.594,z=(chuteFront+chuteBack)/2,w=chuteWidth-2*inset,d=chuteBack-chuteFront-2*inset;
 return {walls:[[w,h,t,chuteCenterX,y,chuteBack-inset-t/2],[w,h,t,chuteCenterX,y,chuteFront+inset+t/2],[t,h,d,chuteLeft+inset+t/2,y,z],[t,h,d,chuteRight-inset-t/2,y,z]],bottom:[w,.012,d,chuteCenterX,.46,z]};
}
