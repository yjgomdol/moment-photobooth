'use strict';
(() => {
const P={
 KP:{name:'KP-108IN',desc:'엽서형 인화지',mm:[100,148],px:[1181,1748],cassette:'PCPL-CP400 (엽서용, 지역에 따라 명칭 상이)',safe:3},
 KC:{name:'KC-18IF',desc:'카드형 전체 스티커',mm:[54,86],px:[638,1016],cassette:'PCC-CP400 (카드 전용)',safe:2}
};
const L=[
 ['kp-strip','KP','4컷 스트립 × 2',4,2,4,'portrait','duplicate'],
 ['kp-grid','KP','2 × 2 사진',4,2,2,'portrait','grid'],
 ['kp-land4','KP','가로 2 × 2 사진',4,2,2,'landscape','grid'],
 ['kp-six','KP','6컷 사진',6,2,3,'portrait','grid'],
 ['kp-two','KP','2컷 사진',2,1,2,'portrait','grid'],
 ['kp-one','KP','엽서 포토카드',1,1,1,'portrait','grid'],
 ['kp-eight','KP','서로 다른 스트립 2개',8,2,4,'portrait','strips'],
 ['kc-one','KC','세로 포토카드',1,1,1,'portrait','grid'],
 ['kc-land','KC','가로 포토카드',1,1,1,'landscape','grid'],
 ['kc-two','KC','세로 2컷',2,1,2,'portrait','grid'],
 ['kc-four','KC','세로 4컷',4,1,4,'portrait','grid'],
 ['kc-grid','KC','2 × 2 사진',4,2,2,'portrait','grid'],
 ['kc-land4','KC','가로 2 × 2 사진',4,2,2,'landscape','grid'],
 ['kc-pola','KC','폴라로이드',1,1,1,'portrait','pola'],
 ['kc-event','KC','행사 기념 스티커',1,1,1,'portrait','event']
].map(([id,paper,name,count,cols,rows,orientation,kind])=>({id,paper,name,count,cols,rows,orientation,kind}));
const F=[
 ['white','기본 화이트','#ffffff','#e2e2dc','#24292f','simple'],
 ['black','기본 블랙','#191d22','#f4f4ec','#ffffff','simple'],
 ['pastel','파스텔','#f9dce0','#ffffff','#74485c','dots'],
 ['film','감성 필름','#272624','#e0ceab','#f4e9d5','film'],
 ['vintage','빈티지','#eacda7','#9f784e','#503d2b','lines'],
 ['pola','폴라로이드','#fdfcf4','#e8e3d9','#34352f','simple'],
 ['minimal','미니멀','#dce7e3','#ffffff','#354a40','simple'],
 ['festival','학교 축제','#dbefa6','#ffffff','#324c29','confetti'],
 ['entrance','입학식','#dce9ff','#fff','#354b80','stars'],
 ['graduation','졸업식','#343e5d','#e6d3a6','#f9efd7','stars'],
 ['christmas','크리스마스','#315a43','#f8e2c6','#ffffff','dots'],
 ['newyear','새해','#e7d0b2','#ffffff','#854b2e','stars'],
 ['cherry','벚꽃','#fce0e3','#ffffff','#b85c7a','petals'],
 ['friends','우정','#c6def2','#fff','#3e6480','hearts'],
 ['club','동아리','#dcd4f5','#fff','#57418c','confetti']
].map(([id,name,bg,border,text,decor])=>({id,name,bg,border,text,decor,radius:2,borderWidth:0.6,gap:2,margin:4,showDate:true,label:'',fontSize:4.0,cutLine:false,enabled:false,category:'이전 디자인',builtin:true,order:999}));
if(window.MOMENT_ART?.frames)F.push(...window.MOMENT_ART.frames);
const CAPTURE_COUNT=6,SELECT_COUNT=4,studentLayouts=()=>L.filter(l=>l.count===SELECT_COUNT);
const frameCategories=['전체','신규 디자인','미니멀 · 에디토리얼','필름 · 아날로그','Y2K · 팝','스크랩북','학교 행사','감성 디자인','계절 디자인','사용자','이전 디자인'];
const frameCategory=f=>frameCategories.includes(f.category)&&f.category!=='전체'?f.category:(f.builtin?'기본':'사용자');
const filterFrames=(items,cat='전체',query='')=>items.filter(f=>(cat==='전체'||(cat==='신규 디자인'?f.builtin&&f.id.startsWith('canva-'):cat==='사용자'?!f.builtin:frameCategory(f)===cat))&&(!query||[f.name,f.category].join(' ').toLowerCase().includes(query.trim().toLowerCase())));
const canvaLinks=()=>window.MOMENT_CANVA_LINKS||{};
const validCanvaUrl=s=>{if(!s)return true;try{const u=new URL(s);return u.protocol==='https:'&&(u.hostname==='canva.com'||u.hostname.endsWith('.canva.com'))}catch{return false}};
const artKey=(layout,frame)=>layout.paper==='KP'&&(['duplicate','strips'].includes(layout.kind)||frame?.artVariant==='STRIP')?'STRIP':layout.orientation==='landscape'?layout.paper+'L':layout.paper;
const artImage=(frame,layout,small=false)=>{const a=window.MOMENT_ART;const key=artKey(layout,frame);return (small?a?.thumbs?.[frame.art]?.[key]:null)||a?.images?.[frame.art]?.[key]||a?.images?.[frame.art]?.[layout.paper]||''};
const filters={
 original:[0,0,0,0,0,0],natural:[4,4,5,2,0,3],bright:[13,-4,9,3,5,0],warm:[3,2,5,20,0,0],cool:[2,5,0,-20,0,0],
 mono:[0,8,-100,0,0,6],vintage:[1,-10,-24,17,0,0],film:[-3,13,-12,-4,0,2],muted:[2,-4,-45,0,0,0],contrast:[0,28,6,0,0,8],cartoon:[0,0,0,0,0,0],webtoon:[0,0,0,0,0,0],comic:[0,0,0,0,0,0],sketch:[0,0,0,0,0,0]
};
const filterNames={original:'원본',natural:'자연스러운 보정',bright:'밝고 화사함',warm:'따뜻한 색감',cool:'차가운 색감',mono:'흑백',vintage:'빈티지',film:'필름 감성',muted:'저채도',contrast:'고대비'};
const cartoonNames={cartoon:'만화풍',webtoon:'웹툰풍',comic:'팝아트',sketch:'흑백 스케치'};
const zero=()=>({filter:'original',brightness:0,contrast:0,saturation:0,warmth:0,exposure:0,sharpness:0,zoom:1,x:0,y:0,rotate:0});
const device=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'ipad':'windows';
const defaults=()=>({brand:'모먼트',mode:device(),paper:'KP',layout:'kp-strip',frame:'trend-paper-archive',count:6,prep:5,interval:5,sound:true,soundVolume:75,soundCountdown:true,soundShutter:true,showPreset:true,showCartoon:false,stickersEnabled:true,stickerSeconds:30,stickerMax:5,showManual:false,showCrop:false,showDecor:false,showRetake:false,qrMode:'lan',qrTtl:15,qrLanIp:'',qrApiKey:'',qrDbURL:'',qrDownloadURL:'',filter:'original',cameraId:'',facing:'user',mirror:true,resolution:'1920',zoom:1,bright:0,contrast:0,saturation:0,orientation:'auto',copies:1,maxCopies:2,idle:120,display:100,stock:{KP:null,KC:null},cal:{KP:{x:0,y:0,sx:100,sy:100,margin:0},KC:{x:0,y:0,sx:100,sy:100,margin:0}},eventId:'default',pin:null});
const emptyEvent={id:'default',name:'오늘의 순간',school:'',date:'',logo:'',background:'',color:'#151f2b',paper:'',count:null,prep:null,interval:null,layouts:[],frames:[]};
const get=(key,fallback)=>{try{const x=localStorage.getItem('moment.v1.'+key);return x?JSON.parse(x):fallback}catch{return fallback}};
const set=(key,data)=>{try{localStorage.setItem('moment.v1.'+key,JSON.stringify(data));return true}catch(e){console.error(e);return false}};
const base=defaults(), saved=get('settings',{}), config={...base,...saved,stock:{...base.stock,...saved.stock},cal:{KP:{...base.cal.KP,...saved.cal?.KP},KC:{...base.cal.KC,...saved.cal?.KC}}};
let events=get('events',[emptyEvent]), logs=get('logs',[]), custom=[], frameOverrides=get('frameOverrides',{}), db=null;
// Upgrade stored settings once; never delete old frame assets or custom designs.
const oldIds=new Set(F.filter(f=>f.category==='이전 디자인').map(f=>f.id));
function normalize(){
 config.count=CAPTURE_COUNT;config.showCartoon=config.showCartoon===true;config.stickerSeconds=Math.min(120,Math.max(10,Math.round(+config.stickerSeconds||30)));config.stickerMax=Math.min(15,Math.max(1,Math.round(+config.stickerMax||5)));if(!(config.filter in filterNames))config.filter='original';config.qrMode=['off','lan','firebase'].includes(config.qrMode)?config.qrMode:'lan';config.qrTtl=Math.min(30,Math.max(5,Math.round(+config.qrTtl||15)));
 if(!studentLayouts().some(l=>l.id===config.layout))config.layout=config.paper==='KC'?'kc-four':'kp-strip';
 config.soundVolume=Math.min(100,Math.max(0,Number(config.soundVolume)||0));
 for(const e of events){e.count=CAPTURE_COUNT;e.layouts=(e.layouts||[]).filter(id=>studentLayouts().some(l=>l.id===id));}
}
if(!get('upgrade12',false)){
 for(const id of oldIds){if(frameOverrides[id])frameOverrides[id]={...frameOverrides[id],enabled:false};}
 if(oldIds.has(config.frame))config.frame=base.frame;
 config.sound=true;
 for(const e of events)e.frames=(e.frames||[]).filter(id=>!oldIds.has(id));
 normalize();set('settings',config);set('events',events);set('frameOverrides',frameOverrides);set('upgrade12',true);
}
if(!get('upgrade14',false)){config.filter='original';set('settings',config);set('upgrade14',true);}
// v1.4.1: existing installations hide optional cartoon effects once, then keep the administrator's own setting.
if(!get('upgrade141',false)){config.showCartoon=false;if(set('settings',config))set('upgrade141',true);}
normalize();
const openDB=()=>new Promise((res,rej)=>{if(!window.indexedDB)return rej(new Error('IndexedDB 미지원'));const req=indexedDB.open('moment-frame-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('frames',{keyPath:'id'});req.onsuccess=()=>{db=req.result;res(db)};req.onerror=()=>rej(req.error)});
const tx=(mode,fn)=>new Promise((resolve,reject)=>{if(!db)return reject(new Error('프레임 저장소 미연결'));const t=db.transaction('frames',mode),o=t.objectStore('frames');let req;try{req=fn(o)}catch(e){reject(e);return}t.oncomplete=()=>resolve(req?.result);t.onerror=()=>reject(t.error||req?.error);t.onabort=()=>reject(t.error||new Error('저장 취소'))});
const init=async()=>{try{await openDB();custom=await tx('readonly',o=>o.getAll())||[]}catch(e){console.warn(e)}};
const stickerBuiltins=()=>window.MOMENT_STICKERS||[];
const allStickers=()=>{const disabled=get('stickerDisabled',[]),user=get('userStickers',[]);return [...stickerBuiltins().map(a=>({...a,enabled:!disabled.includes(a.id)})),...user];};
const stickerAsset=id=>allStickers().find(a=>a.id===id);
const stickerCategories=()=>['전체',...new Set(allStickers().map(a=>a.category))];
const validSticker=a=>!!a&&typeof a.id==='string'&&typeof a.name==='string'&&typeof a.category==='string'&&typeof a.source==='string'&&typeof a.license==='string'&&validImg(a.src)&&a.src.startsWith('data:image/png;')&&a.src.length<1_000_000;
function toggleSticker(id,enabled){if(stickerBuiltins().some(a=>a.id===id)){let ids=get('stickerDisabled',[]).filter(x=>x!==id);if(!enabled)ids.push(id);if(!set('stickerDisabled',ids))throw Error('저장 공간이 부족합니다.');}else{const a=get('userStickers',[]);const item=a.find(x=>x.id===id);if(item){item.enabled=enabled;if(!set('userStickers',a))throw Error('저장 공간이 부족합니다.');}}}
function saveSticker(a){if(!validSticker(a))throw Error('스티커 정보 또는 PNG를 확인하세요.');const user=get('userStickers',[]).filter(x=>x.id!==a.id);if(user.length>=50)throw Error('사용자 스티커는 최대 50개까지 등록할 수 있습니다.');if(!set('userStickers',[...user,{...a,builtin:false}]))throw Error('저장 공간이 부족합니다. 작은 PNG를 사용하세요.');}
function removeSticker(id){if(!set('userStickers',get('userStickers',[]).filter(x=>x.id!==id)))throw Error('저장 실패');}
function stickerBackup(){return {user:get('userStickers',[]),disabled:get('stickerDisabled',[])}}
function restoreStickers(b){if(!b||!Array.isArray(b.user)||b.user.length>50||b.user.some(a=>!validSticker(a))||!Array.isArray(b.disabled)||b.disabled.some(x=>typeof x!=='string'))throw Error('스티커 백업 형식 오류');if(!set('userStickers',b.user.map(a=>({...a,builtin:false})))||!set('stickerDisabled',b.disabled))throw Error('스티커 복원 공간 부족');}

const allFrames=()=>[...F.map(f=>({...f,...frameOverrides[f.id]})),...custom].sort((a,b)=>(a.order??999)-(b.order??999));
const textKeys=['dynamicText','coverOriginal','title','kicker','titleColor','kickerColor','titleFont','titleScale','label','showDate','text','fontSize','topPct','footerPct'];
const saveFrame=async f=>{
 if(f.builtin){
  const {id,enabled,order}=f;
  if(!F.some(x=>x.id===id))throw Error('기본 프레임을 찾을 수 없습니다.');
  const next={...frameOverrides,[id]:{...frameOverrides[id],enabled,order,...Object.fromEntries(textKeys.filter(k=>k in f).map(k=>[k,f[k]]))}};
  if(!set('frameOverrides',next))throw Error('기본 프레임 설정 저장 실패');
  frameOverrides=next;
 }else{await tx('readwrite',o=>o.put(f));const i=custom.findIndex(x=>x.id===f.id);if(i<0)custom.push(f);else custom[i]=f}
};
const resetFrameText=async f=>{
 if(!f.builtin)throw Error('사용자 프레임은 원본 문구가 없습니다.');
 const x=F.find(a=>a.id===f.id),next={...frameOverrides,[f.id]:{...frameOverrides[f.id]}};
 for(const k of textKeys)delete next[f.id][k];
 if(!set('frameOverrides',next))throw Error('문구 초기화 실패');frameOverrides=next;return x;
};
const legacyWords={
 'trend-paper-archive':['the little things.','MOMENT / PHOTO ARCHIVE','serif'],
 'trend-noir-studio':['MOMENT','PRIVATE PHOTO SESSION','bold'],
 'trend-butter-room':['a good day','MEMORIES IN FOUR FRAMES','serif'],
 'trend-ice-blue':['still, here.','MOMENT STUDIO / 01—04','serif'],
 'trend-contact-35':['CONTACT / 35','FRAME 01 — 04 • 35MM','mono'],
 'trend-sepia-file':['a memory file','ARCHIVE NO. 004','serif'],
 'trend-silver-chrome':['SILVER / 04','REFLECT / REPEAT','bold'],
 'trend-wine-room':['after hours','PHOTOGRAPHIC JOURNAL','serif'],
 'trend-hype-club':['HYPE CLUB','MOMENT / PHOTO DROP','bold'],
 'trend-soda-club':['SODA CLUB','SWEET MOMENTS / 04','bold'],
 'trend-lime-pop':['good energy!','MOMENT / GOOD VIBES','bold'],
 'trend-ribbon-note':['dear, you','LOVE LETTER / NO. 04','serif'],
 'trend-tape-diary':['our little diary','COLLECTED MEMORIES / 04','script'],
 'trend-blue-note':['notes on us','PAGE 04 / IN THE MAKING','script'],
 'trend-school-days':['school days','CLASS MEMORY / PHOTO 04','serif'],
 'trend-after-class':['after class','THE BEST PART OF TODAY','serif'],
 'trend-festival-pass':['FESTIVAL PASS','ADMIT ONE / MOMENT STUDIO','bold'],
 'trend-friends-club':['friends club','TOGETHER LOOKS GOOD','bold']
};
function textDraft(f){const old=legacyWords[f.id]||legacyWords[f.art];return {...f,title:f.title??old?.[0]??'',kicker:f.kicker??old?.[1]??'',titleFont:f.titleFont||old?.[2]||'bold',titleColor:f.titleColor||f.text||'#222222',kickerColor:f.kickerColor||f.text||'#222222',titleScale:f.titleScale||100,coverOriginal:f.coverOriginal??!!old,label:f.label||'',text:f.text||'#222222',showDate:f.showDate!==false}}
const removeFrame=async id=>{await tx('readwrite',o=>o.delete(id));custom=custom.filter(f=>f.id!==id)};
const event=()=>events.find(e=>e.id===config.eventId)||events[0]||emptyEvent;
const effective=()=>({...config,count:CAPTURE_COUNT,...Object.fromEntries(['paper','prep','interval'].filter(k=>event()[k]!=null&&event()[k]!=='').map(k=>[k,event()[k]]))});
const saveConfig=()=>{normalize();return set('settings',config)};
const addLog=(type,info={})=>{logs.push({id:uid(),type,at:new Date().toISOString(),eventId:config.eventId,...info});logs=logs.slice(-10000);set('logs',logs)};
const uid=()=>window.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const clone=x=>JSON.parse(JSON.stringify(x));
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const validImg=s=>typeof s==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(s)&&s.length<15_000_000;
const validFrame=f=>f&&typeof f.id==='string'&&typeof f.name==='string'&&(!f.paper||P[f.paper])&&(!f.elements||Array.isArray(f.elements)&&f.elements.length<=32&&f.elements.every(e=>['photo','text','logo','shape','image'].includes(e.type)&&[e.x,e.y,e.w,e.h].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=-1&&v<=2)&&e.w>0&&e.h>0&&(!e.src||validImg(e.src))))&&(!f.background||validImg(f.background))&&(!f.overlay||validImg(f.overlay))&&(!f.art||!!window.MOMENT_ART?.images?.[f.art])&&validCanvaUrl(f.canvaUrl);
const readImage=(file,max=1800)=>new Promise((res,rej)=>{if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type))return rej(Error('PNG, JPEG, WebP 이미지를 선택하세요.'));if(file.size>15_000_000)return rej(Error('15MB 이하 파일을 선택하세요.'));let url=URL.createObjectURL(file),im=new Image;im.onload=()=>{try{const c=document.createElement('canvas'),scale=Math.min(1,max/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL(file.type==='image/jpeg'?'image/jpeg':'image/png',.92))}catch(e){rej(e)}finally{URL.revokeObjectURL(url)}};im.onerror=()=>{URL.revokeObjectURL(url);rej(Error('이미지 읽기 실패'))};im.src=url});
function download(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
const dateString=()=>new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
window.M={P,L,F,CAPTURE_COUNT,SELECT_COUNT,studentLayouts,frameCategories,frameCategory,filterFrames,canvaLinks,validCanvaUrl,artKey,artImage,filters,filterNames,cartoonNames,allStickers,stickerAsset,stickerCategories,saveSticker,toggleSticker,removeSticker,stickerBackup,restoreStickers,zero,device,defaults,config,get,set,init,allFrames,saveFrame,resetFrameText,textDraft,removeFrame,saveConfig,event,effective,addLog,uid,clone,esc,clamp,validImg,validFrame,readImage,download,dateString,
get events(){return events},set events(v){events=v;set('events',events)},get logs(){return logs},set logs(v){logs=v;set('logs',logs)},get storageReady(){return !!db}};
})();
