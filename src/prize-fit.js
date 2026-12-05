// Leave clearance for the shelf, door and numbered frame; center the reward rotation pivot.
export function fitPlush(min,max,width,height,autoScale=false){
 const dims=max.map((v,i)=>v-min[i]);
 if(dims.some(v=>!Number.isFinite(v)||v<=0)||width<=.04||height<=.04)throw Error("Invalid prize bounds");
 const scale=Math.min((width-.055)/dims[0],(height-.06)/dims[1],.30/dims[2],autoScale?Infinity:1);
 return {scale,height:dims[1]*scale,offset:min.map((v,i)=>-(v+max[i])/2*scale)};
}
