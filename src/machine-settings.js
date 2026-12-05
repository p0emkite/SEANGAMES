// Local operator tuning: safe bounds, not server authentication or real-money payout.
export const fields=[
 ["closeForce","닫힘 힘",.35,1.8,.05,1,"×"],
 ["liftForce","상승 유지력",.35,1.8,.05,1,"×"],
 ["travelForce","이동 유지력",.25,1.8,.05,1,"×"],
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
export function normalizeSettings(value={}){return Object.fromEntries(fields.map(([key,label,min,max,step,def])=>{const n=value?.[key];return [key,typeof n==="number"&&Number.isFinite(n)?Math.max(min,Math.min(max,n)):def]}))}
export function loadSettings(id,storage=globalThis.localStorage){try{return normalizeSettings(JSON.parse(storage.getItem("sean.operator.v1."+id)||"{}"))}catch{return normalizeSettings()}}
export function saveSettings(id,settings,storage=globalThis.localStorage){try{storage.setItem("sean.operator.v1."+id,JSON.stringify(normalizeSettings(settings)));return true}catch{return false}}
export function travelTarget(home,chute,cfg){return {x:home.x+(chute.x-home.x)*cfg.releaseAt,z:home.z+(chute.z-home.z)*cfg.releaseAt}}
export function releaseProgress(time,cfg){return Math.max(0,Math.min(1,(time-.15)/cfg.releaseDuration))}
