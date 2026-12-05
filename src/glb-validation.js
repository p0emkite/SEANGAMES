export const MAX_GLB_BYTES=20*1024*1024;
export function validateGLB(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<20||buffer.byteLength>MAX_GLB_BYTES)throw Error("GLB 파일은 20MB 이하로 선택해 주세요.");
 const d=new DataView(buffer);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==buffer.byteLength)throw Error("올바른 GLB 2.0 파일이 아닙니다.");
 const n=d.getUint32(12,true);
 if(n<2||n%4||20+n>buffer.byteLength||d.getUint32(16,true)!==0x4e4f534a)throw Error("GLB JSON 데이터 오류");
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)).replace(/\0+$/,"").trim());
 if(!j.meshes?.length)throw Error("3D 메시가 없습니다.");
 if([...(j.images||[]),...(j.buffers||[])].some(x=>x.uri&&!/^data:/i.test(x.uri)))throw Error("텍스처와 버퍼를 GLB 안에 포함해 주세요.");
 return j;
}
