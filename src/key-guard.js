// Continuous point vs expanded guard box. Ignore points already overlapping:
// the normal contact solver handles those without teleporting or flipping sides.
export function sweepGuard(a,b,box,r=0){
 const half=box.slice(0,3).map(x=>x/2+r),center=box.slice(3);
 const lo=center.map((x,i)=>x-half[i]),hi=center.map((x,i)=>x+half[i]);
 if(a.every((x,i)=>x>=lo[i]&&x<=hi[i]))return null;
 let enter=0,exit=1,normal=[0,0,0];
 for(let i=0;i<3;i++){const d=b[i]-a[i];if(Math.abs(d)<1e-10){if(a[i]<lo[i]||a[i]>hi[i])return null;continue}
  const t1=(lo[i]-a[i])/d,t2=(hi[i]-a[i])/d,min=Math.min(t1,t2),max=Math.max(t1,t2);
  if(min>enter){enter=min;normal=[0,0,0];normal[i]=d>0?-1:1}exit=Math.min(exit,max);if(enter>exit)return null;
 }
 return enter>0&&enter<=1&&exit>=0?{t:enter,normal}:null;
}
