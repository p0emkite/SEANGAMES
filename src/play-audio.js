const base=import.meta.env.BASE_URL+"audio/";
export function createPlayAudio(){
 const down=new Audio(base+"down.mp3"),up=new Audio(base+"up.mp3"),bgm=new Audio(base+"play2.mp3");
 for(const a of [down,up,bgm])a.preload="none";bgm.loop=true;bgm.volume=.38;down.volume=.75;up.volume=.75;
 let active=false;
 function play(a){a.currentTime=0;a.play().catch(e=>console.warn("Audio unavailable",e.message))}
 return {enter(){if(!active){active=true;play(bgm)}},leave(){active=false;for(const a of [down,up,bgm]){a.pause();a.currentTime=0}},down(){up.pause();play(down)},up(){down.pause();play(up)}};
}
