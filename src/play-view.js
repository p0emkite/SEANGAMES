export const cabinetScale=.42;
// Camera sits at (sin(a),0,-cos(a)); right=(cos(a),0,sin(a)), forward=(-sin(a),0,cos(a)).
export function screenToCabinet(x,z,a){return {x:x*Math.cos(a)-z*Math.sin(a),z:x*Math.sin(a)+z*Math.cos(a)}}
