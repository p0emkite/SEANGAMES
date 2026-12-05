// Only measured, load-bearing aperture contacts can qualify for zone immunity.
export function perfectInsertion(hits){
 const n=hits.length;if(n<1||n>3||new Set(hits.map(h=>h.i)).size!==n)return false;
 const threshold=n===1?.009:n===2?.0055:.0035;
 return hits.every(h=>h.kind==="hole"&&h.under&&h.entry&&Number.isFinite(h.depth)&&h.depth>=threshold&&h.dist<=.0035&&h.inside);
}
export function zoneOpening(elapsed){const t=Math.max(0,Math.min(1,elapsed/.32));return t*t*(3-2*t)}
