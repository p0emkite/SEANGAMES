export function validRelease(r){return !!r&&typeof r.version==="string"&&/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(r.version)&&typeof r.build==="string"&&/^[0-9a-zA-Z._-]{1,128}$/.test(r.build)}
export function shouldOffer(current,remote,safe){return !!safe&&validRelease(remote)&&(remote.version!==current.version||remote.build!==current.build)}
export function updateURL(href,remote){const url=new URL(href);url.searchParams.set("v",remote.version);url.searchParams.set("build",remote.build);return url.href}
