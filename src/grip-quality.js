// Smooth actuator relaxation curve.
export function zoneOpening(elapsed){const t=Math.max(0,Math.min(1,elapsed/.32));return t*t*(3-2*t)}
