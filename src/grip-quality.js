// A secure catch needs deep penetration AND a load-bearing lattice bar, not mere proximity.
export function perfectInsertion(hits){
 const n=hits.length;if(n<1||n>3||new Set(hits.map(h=>h.i)).size!==n)return false;
 const threshold=n===1?.014:n===2?.009:.007;
 return hits.every(h=>h.kind==="hole"&&h.under&&h.entry&&Number.isFinite(h.depth)&&h.depth>=threshold&&h.dist<=.002&&h.inside);
}
export function stableInsertion(hits,error,lift,spin){
 if(error>.004||lift<.045||spin>1.2)return false;
 const depth=hits.length===1?.009:hits.length===2?.006:.0045;
 return hits.every(h=>h.inside&&h.depth>=depth);
}
export function zoneOpening(elapsed){const t=Math.max(0,Math.min(1,elapsed/.32));return t*t*(3-2*t)}
