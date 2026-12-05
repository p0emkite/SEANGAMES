export const cabinetScale=.42;
// Front-facing baseline and requested side-view convention: left side left key -> front (-Z), right side right key -> front (-Z).
export function screenToCabinet(x,z,a){return {x:x*Math.cos(a)+z*Math.sin(a),z:-x*Math.sin(a)+z*Math.cos(a)}}
