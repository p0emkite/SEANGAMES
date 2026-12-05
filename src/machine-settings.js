// Local operator tuning: safe bounds, not server authentication or real-money payout.
const internalFields=[
 ["closeForce","닫힘 힘",0,1.8,.05,1,"×"],
 ["liftForce","상승 유지력",0,1.8,.05,1,"×"],
 ["travelForce","이동 유지력",0,1.8,.05,1,"×"],
 ["closeRange","닫힘 범위",.50,1,.05,1,"×"],
 ["depth","하강 깊이 보정 (cm)",-1.5,1.5,.1,0,"cm"],
 ["downSpeed","하강 속도",.65,1.5,.05,1,"×"],
 ["upSpeed","상승 속도",.65,1.5,.05,1,"×"],
 ["releaseAt","방출 시점 (이동 비율)",.92,1,.01,1,""],
 ["releaseOffsetX","방출 좌우 위치 (cm)",-3,3,.5,0,"cm"],
 ["releaseOffsetZ","방출 앞뒤 위치 (cm)",-3,3,.5,0,"cm"],
 ["releaseHeight","방출 높이 보정 (cm)",-5,2,.5,0,"cm"],
 ["releaseDuration","집게 열림 시간",.20,.65,.01,.32,"초"],
 ["floorFriction","카펫 운동 마찰",.35,1.0,.01,.68,""],
 ["boxFriction","망 사이 운동 마찰",.20,.85,.01,.43,""]
];
// Grid matches the cabinet floor: back at top, player/front and chute at bottom left.
export const gridCols=6,gridRows=5;
const xMin=-.42,xMax=.42,zMin=-.31,zMax=.35;
export const chuteCells=[24,25];
export function cellAt(x,z){
 if(x<xMin||x>xMax||z<zMin||z>zMax)return -1;
 const col=Math.min(gridCols-1,Math.floor((x-xMin)/(xMax-xMin)*gridCols)),row=Math.min(gridRows-1,Math.floor((zMax-z)/(zMax-zMin)*gridRows));
 return row*gridCols+col;
}
const num=(v,d,min,max)=>typeof v==="number"&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
export function simpleSettings(value={}){
 const v=value||{};
 return {gripStrength:Math.round(num(v.gripStrength,70,0,100)),pityEvery:Math.round(num(v.pityEvery,10,0,100)),dropCells:Array.isArray(v.dropCells)?[...new Set(v.dropCells.filter(n=>Number.isInteger(n)&&n>=0&&n<30&&!chuteCells.includes(n)))].sort((a,b)=>a-b):[]};
}
export function normalizeSettings(value={}){
 const v=value||{},simple=simpleSettings(v);
 const internal=Object.fromEntries(internalFields.map(([key,label,min,max,step,def])=>[key,num(v[key],def,min,max)]));
 // Programmatic legacy calibration remains for regression tests; the public operator only supplies three controls.
 if(typeof v.gripStrength==="number"){const gain=simple.gripStrength/70;for(const k of ["closeForce","liftForce","travelForce"])internal[k]=gain;for(const [key,label,min,max,step,def] of internalFields)if(!["closeForce","liftForce","travelForce"].includes(key))internal[key]=def}
 return {...internal,...simple};
}
export function loadSettings(id,storage=globalThis.localStorage){try{return simpleSettings(JSON.parse(storage.getItem("sean.operator.v2."+id)||"{}"))}catch{return simpleSettings()}}
export function saveSettings(id,settings,storage=globalThis.localStorage){try{storage.setItem("sean.operator.v2."+id,JSON.stringify(simpleSettings(settings)));return true}catch{return false}}
export function isPityTurn(attempt,config){return config.pityEvery>0&&attempt>0&&attempt%config.pityEvery===0}
export function shouldDrop(config,x,z,guaranteed=false){return !guaranteed&&config.dropCells.includes(cellAt(x,z))}
export function travelTarget(home,chute,cfg){return {x:home.x+(chute.x-home.x)*cfg.releaseAt,z:home.z+(chute.z-home.z)*cfg.releaseAt}}
export function releaseProgress(time,cfg){return Math.max(0,Math.min(1,(time-.15)/cfg.releaseDuration))}
