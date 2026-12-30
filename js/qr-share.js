'use strict';
/* Local LAN HTTP + encrypted Firebase Realtime Database QR transfer. */
(() => {
const C=M.config,QR={};let auth=null,sweepTimer=0;
const enc=bytes=>{let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s)};
const b64url=bytes=>enc(bytes).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const dbURL=raw=>{const u=new URL(raw);if(u.protocol!=='https:'||!(/^[a-z0-9-]+(?:\.[a-z0-9-]+)?\.firebasedatabase\.app$/i.test(u.hostname)||/^[a-z0-9-]+\.firebaseio\.com$/i.test(u.hostname))||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('Firebase Realtime Database의 루트 HTTPS URL을 입력하세요.');return u.origin};
const downloadURL=raw=>{const u=new URL(raw||new URL('download.html',location.href).href);if(u.protocol!=='https:'||u.username||u.password||u.hash||u.search||!u.pathname.endsWith('/download.html'))throw Error('휴대폰이 접속할 수 있는 HTTPS download.html 주소를 입력하세요.');return u.href};
function firebaseSettings(){if(!C.qrApiKey||!C.qrDbURL)throw Error('관리자 QR 설정에서 Firebase 연결 정보를 저장하세요.');return {key:C.qrApiKey.trim(),db:dbURL(C.qrDbURL),download:downloadURL(C.qrDownloadURL)}}
async function req(url,opts={}){const r=await fetch(url,{cache:'no-store',referrerPolicy:'no-referrer',...opts});let data;try{data=await r.json()}catch{}if(!r.ok)throw Error(typeof data?.error==='string'?data.error:(data?.error?.message||'연결 오류 ('+r.status+')'));return data}
const localOrigin=()=>location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
async function localStatus(){if(!localOrigin())throw Error('로컬 QR은 start_windows.bat로 접속한 윈도우 PC에서 사용할 수 있습니다.');const d=await req('/api/qr/status');if(d?.service!=='moment-qr-v1')throw Error('새 MOMENT QR 서버를 실행하세요.');return d}
function logout(){auth=null;clearInterval(sweepTimer);sweepTimer=0}
async function login(email,password,override){
 const cfg=override||firebaseSettings();logout();
 const d=await req('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(cfg.key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
 auth={key:cfg.key,db:cfg.db,id:d.idToken,refresh:d.refreshToken,uid:d.localId,expires:Date.now()+Number(d.expiresIn||3600)*1000};
 try{const ok=await req(cfg.db+'/momentQrOperators/'+encodeURIComponent(auth.uid)+'.json?auth='+encodeURIComponent(auth.id));if(ok!==true)throw Error('이 Firebase 사용자의 UID를 momentQrOperators에 등록하세요.');await sweep(cfg)}catch(e){logout();throw e}
 sweepTimer=setInterval(()=>sweep().catch(console.warn),60000);return auth.uid;
}
async function idToken(cfg){if(!auth||auth.key!==cfg.key||auth.db!==cfg.db)throw Error('관리자가 Firebase 운영 계정으로 먼저 로그인해야 합니다.');if(auth.expires-Date.now()>120000)return auth.id;
 const d=await req('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(cfg.key),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:auth.refresh})});auth.id=d.id_token;auth.refresh=d.refresh_token;auth.expires=Date.now()+Number(d.expires_in||3600)*1000;return auth.id}
async function sweep(cfg=firebaseSettings()){if(!auth)return 0;const id=await idToken(cfg);const base=cfg.db+'/momentQrShares.json';const q=new URLSearchParams({auth:id,orderBy:'"expiresAt"',endAt:String(Date.now()-30000),limitToFirst:'40'});const expired=await req(base+'?'+q);const keys=Object.keys(expired||{});if(keys.length)await req(base+'?auth='+encodeURIComponent(id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(keys.map(k=>[k,null])))});return keys.length}
async function create(blob){
 if(!(blob instanceof Blob)||blob.size<=0||blob.size>5*1024*1024)throw Error('QR 사진은 JPEG 5MB 이하로 저장해야 합니다.');const ttl=M.clamp(Math.round(+C.qrTtl||15),5,30);
 if(C.qrMode==='lan'){
  const info=await localStatus(),ip=C.qrLanIp||info.ips[0];if(!ip||!info.ips.includes(ip))throw Error('QR 설정에서 Wi-Fi IP를 확인하세요.');
  const data=await req('/api/qr/share',{method:'POST',headers:{'Content-Type':'image/jpeg','X-Moment':'1','X-Moment-Ttl':String(ttl),'X-Moment-Lan':ip},body:blob});
  return {...data,mode:'lan'};
 }
 if(C.qrMode!=='firebase')throw Error('관리자에서 QR 다운로드를 켜 주세요.');
 const cfg=firebaseSettings(),id=await idToken(cfg);
 if(!crypto.subtle)throw Error('암호화는 HTTPS 또는 localhost 환경이 필요합니다.');
 // The decryption key is in the QR URL fragment only, never in Firebase.
 const raw=random(32),iv=random(12),token=b64url(random(24)),key=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt']);
 const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(token)},key,await blob.arrayBuffer()));
 const expiresAt=Date.now()+ttl*60000;
 const record={owner:auth.uid,expiresAt,cipher:enc(ciphertext),iv:enc(iv),mime:'image/jpeg'};
 await req(cfg.db+'/momentQrShares/'+token+'.json?auth='+encodeURIComponent(id),{method:'PUT',headers:{'Content-Type':'application/json','If-Match':'null_etag'},body:JSON.stringify(record)});
 const url=cfg.download+'#'+new URLSearchParams({id:token,k:b64url(raw),db:cfg.db});
 sweep(cfg).catch(console.warn);return {token,expiresAt,url,mode:'firebase',db:cfg.db};
}
async function revoke(item){
 if(item.mode==='lan'){await req('/api/qr/revoke',{method:'POST',headers:{'Content-Type':'application/json','X-Moment':'1'},body:JSON.stringify({token:item.token})});return}
 const cfg=firebaseSettings();if(cfg.db!==item.db)throw Error('연결 프로젝트가 변경되었습니다.');const id=await idToken(cfg);await req(cfg.db+'/momentQrShares/'+encodeURIComponent(item.token)+'.json?auth='+encodeURIComponent(id),{method:'DELETE'})
}
function draw(canvas,value){
 const m=window.MOMENT_QRMatrix(value),n=m.length,scale=Math.max(4,Math.floor(340/(n+8)));canvas.width=canvas.height=(n+8)*scale;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000000';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m[y][x])ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale);return canvas
}
function canShow(){return C.qrMode==='lan'||C.qrMode==='firebase'}
Object.assign(QR,{create,revoke,draw,localStatus,login,logout,sweep,dbURL,downloadURL,canShow,status:()=>auth?{uid:auth.uid,db:auth.db}:null});window.MOMENT_QR=QR;
})();
