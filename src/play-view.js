export const cabinetScale=.42;
// Camera sits at (sin(a),0,-cos(a)); right=(cos(a),0,sin(a)), forward=(-sin(a),0,cos(a)).
export function screenToCabinet(x,z,a){return {x:x*Math.cos(a)-z*Math.sin(a),z:x*Math.sin(a)+z*Math.cos(a)}}

// Same radius as the previous maximum wheel zoom; aspect-dependent on resize.
export function fixedPlayRadius(aspect){const a=Math.max(.4,aspect);return .78*Math.max(.39,Math.max(.29,.23/a)/Math.tan(.90/2)*1.14)}
