// Browser-local binary storage; never sends user uploads to a remote host.
let opening;
function db(){
 if(!opening)opening=new Promise((resolve,reject)=>{const r=indexedDB.open("seangames-locker-prizes",1);r.onupgradeneeded=()=>r.result.createObjectStore("prizes",{keyPath:"number"});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error("저장소가 다른 탭에서 사용 중입니다."))}).catch(e=>{opening=null;throw e});
 return opening;
}
async function transaction(mode,fn){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction("prizes",mode),q=fn(t.objectStore("prizes"));t.oncomplete=()=>resolve(q.result);t.onerror=()=>reject(t.error||q.error);t.onabort=()=>reject(t.error||Error("저장 취소"))})}
export const readPrizes=()=>transaction("readonly",s=>s.getAll());
export const savePrize=record=>transaction("readwrite",s=>s.put(record));
