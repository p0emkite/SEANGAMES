export function createJoystick(canvas){
 const base=document.getElementById("joystick"),knob=document.getElementById("joystick-knob");
 let pointer=null,originX=0,originY=0,x=0,y=0;
 const radius=54;
 function reset(){pointer=null;x=0;y=0;base.hidden=true;knob.style.transform="translate(-50%,-50%)"}
 function begin(e){
  if(pointer!==null)return false;
  pointer=e.pointerId;originX=e.clientX;originY=e.clientY;x=0;y=0;
  base.style.left=originX+"px";base.style.top=originY+"px";base.hidden=false;
  canvas.setPointerCapture(pointer);return true;
 }
 function move(e){
  if(e.pointerId!==pointer)return false;
  const dx=e.clientX-originX,dy=e.clientY-originY,len=Math.hypot(dx,dy),scale=len>radius?radius/len:1;
  const a=dx*scale,b=dy*scale;
  const strength=Math.max(0,(Math.min(len,radius)-5)/(radius-5));
  x=len?a/Math.min(len,radius)*strength:0;y=len?b/Math.min(len,radius)*strength:0;
  knob.style.transform="translate(calc(-50% + "+a+"px),calc(-50% + "+b+"px))";return true;
 }
 function end(e){if(e.pointerId===pointer){reset();return true}return false}
 return {begin,move,end,reset,get x(){return x},get y(){return y}};
}
