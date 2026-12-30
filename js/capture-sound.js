'use strict';
/* Original short UI sound effects; no music or imported recordings. */
(() => {
 let audio=null,noise=null,previewTimer=0;
 const volume=c=>c.sound?Math.max(0,Math.min(1,(Number(c.soundVolume)||0)/100)):0;
 function prepare(c){if(!volume(c))return;try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  audio=audio||new AC();if(audio.state!=='running')audio.resume().catch(()=>{});
  if(!noise){noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.13),audio.sampleRate);const d=noise.getChannelData(0);let seed=8493;for(let i=0;i<d.length;i++){seed=(seed*1664525+1013904223)>>>0;d[i]=seed/2147483648-1}}
 }catch(e){console.warn('Sound unavailable',e)}}
 function tone(t,f,duration,gain,type='sine'){const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(.0001,gain),t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+duration+.015)}
 function tick(c,k=1){if(!audio||audio.state!=='running'||!volume(c)||!c.soundCountdown)return;try{tone(audio.currentTime,k===1?1040:760,.085,.21*volume(c),'sine')}catch{}}
 function shutter(c){if(!audio||audio.state!=='running'||!volume(c)||!c.soundShutter)return;try{
  const t=audio.currentTime,v=volume(c);
  for(const [offset,decay,amp,frequency] of [[0,.038,.53,3600],[.053,.066,.35,1800]]){const src=audio.createBufferSource(),g=audio.createGain(),b=audio.createBiquadFilter();src.buffer=noise;b.type='bandpass';b.frequency.value=frequency;b.Q.value=.7;g.gain.setValueAtTime(amp*v,t+offset);g.gain.exponentialRampToValueAtTime(.0001,t+offset+decay);src.connect(b);b.connect(g);g.connect(audio.destination);src.start(t+offset);src.stop(t+offset+decay+.005)}
  tone(t,170,.04,.24*v,'triangle');
 }catch{}}
 function test(c){clearTimeout(previewTimer);prepare(c);setTimeout(()=>tick(c,1),70);previewTimer=setTimeout(()=>shutter(c),480)}
 window.MOMENT_SOUND={prepare,tick,shutter,test};
})();
