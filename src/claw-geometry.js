export const curve=[[0,0],[.020,-.020],[.038,-.042],[.043,-.065],[.038,-.090],[.026,-.112],[.018,-.125]];
export const fingerScale=.60;
export const openAngle=.48,closedAngle=-.12;
export function clampFingerAngle(a){return Number.isFinite(a)?Math.max(closedAngle,Math.min(openAngle,a)):openAngle}
export function fingerPointAt(s,i,j,angle=s.angles?.[i]??(openAngle-s.grip*(openAngle-closedAngle))){
 angle=clampFingerAngle(angle);
 const a=i*Math.PI*2/3,k=Math.min(curve.length-2,Math.floor(j)),t=j-k,u=curve[k][0]*(1-t)+curve[k+1][0]*t,v=curve[k][1]*(1-t)+curve[k+1][1]*t;
 const x=(.027+u*Math.cos(angle)-v*Math.sin(angle))*fingerScale,y=(-.035+u*Math.sin(angle)+v*Math.cos(angle))*fingerScale;
 return [s.x+Math.cos(a)*x,s.y+y,s.z-Math.sin(a)*x];
}
export function fingerPoint(s,i,j){return fingerPointAt(s,i,j)}
