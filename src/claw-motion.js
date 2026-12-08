export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smoothMotion=t=>{t=clamp(t,0,1);return t*t*t*(10+t*(-15+6*t))};
export function fixedAdvance(s,dt,step){if(!Number.isFinite(dt)||dt<=0)return;s.accumulator=Math.min(.05,(s.accumulator||0)+Math.min(dt,.05));for(let i=0;i<6&&s.accumulator+1e-9>=1/120;i++){step(1/120);s.accumulator=Math.max(0,s.accumulator-1/120)}}
