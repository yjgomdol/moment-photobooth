'use strict';
(async()=>{
 const $=id=>document.getElementById(id),msg=$('message'),img=$('photo'),link=$('save'),validity=$('validity');let objectURL='',timer=0;
 function clear(text){clearTimeout(timer);if(objectURL)URL.revokeObjectURL(objectURL);objectURL='';img.removeAttribute('src');link.removeAttribute('href');img.hidden=link.hidden=true;validity.textContent='';msg.textContent=text}
 const decode=str=>Uint8Array.from(atob(str.replaceAll('-','+').replaceAll('_','/').padEnd(Math.ceil(str.length/4)*4,'=')),c=>c.charCodeAt(0));
 try{
  if(!crypto.subtle)throw Error('HTTPS 브라우저에서 열어 주세요.');
  const p=new URLSearchParams(location.hash.slice(1)),id=p.get('id')||'',raw=p.get('k')||'',db=new URL(p.get('db')||'');
  if(!/^[A-Za-z0-9_-]{32}$/.test(id)||!/^[A-Za-z0-9_-]{43}$/.test(raw)||db.protocol!=='https:'||!(/^[a-z0-9-]+(?:\.[a-z0-9-]+)?\.firebasedatabase\.app$/i.test(db.hostname)||/^[a-z0-9-]+\.firebaseio\.com$/i.test(db.hostname))||db.pathname!=='/'||db.search||db.hash||db.username||db.password)throw Error('올바른 사진 QR 코드가 아닙니다.');
  const r=await fetch(db.origin+'/momentQrShares/'+id+'.json',{cache:'no-store',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('QR이 만료되었거나 다운로드 권한이 없습니다.');
  const d=await r.json();if(!d||d.expiresAt<=Date.now()||d.mime!=='image/jpeg'||typeof d.cipher!=='string'||d.cipher.length>7100000)throw Error('사진이 만료되었거나 삭제되었습니다.');
  const key=await crypto.subtle.importKey('raw',decode(raw),{name:'AES-GCM'},false,['decrypt']);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(d.iv),additionalData:new TextEncoder().encode(id)},key,decode(d.cipher));
  if(d.expiresAt<=Date.now())throw Error('사진이 만료되었습니다.');
  objectURL=URL.createObjectURL(new Blob([plain],{type:'image/jpeg'}));img.src=objectURL;img.hidden=false;link.href=objectURL;link.hidden=false;msg.textContent='완성된 사진을 기기에 저장해 주세요.';validity.textContent='다운로드 가능: '+new Date(d.expiresAt).toLocaleTimeString('ko-KR');timer=setTimeout(()=>clear('QR 유효 시간이 종료되었습니다.'),Math.min(1800000,Math.max(0,d.expiresAt-Date.now())));window.addEventListener('pagehide',()=>{if(objectURL)URL.revokeObjectURL(objectURL)},{once:true});
 }catch(e){clear(e.message||'사진을 불러올 수 없습니다.')}
})();
