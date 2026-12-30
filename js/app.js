'use strict';
(() => {
const $=s=>document.querySelector(s),root=$('#app'),esc=M.esc,C=M.config;
const state={page:'home',paper:'KP',layout:null,frame:null,photos:[],selected:[],stream:null,running:false,token:0,previewToken:0,sessionId:null,isDemo:false,printed:0,final:null,finalURL:'',cameraError:'',activeAdjust:0,globalAdjust:true,retake:null,admin:false,adminUnlocked:false,stickers:[],decorDeadline:0,decorLocked:false,decorSelected:null,decorCategory:'전체'};
let idleTimer=0,toastTimer=0,connection=0,busy=false,printPending=false,frameCategory='전체';
const toast=(msg)=>{const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),4000)};
const btn=(txt,action,cls='secondary',extra='')=>'<button class="'+cls+'" data-action="'+action+'" '+extra+'>'+txt+'</button>';
const field=(label,html)=>'<div class="field"><label>'+label+'</label>'+html+'</div>';
const select=(id,opts,val)=>'<select id="'+id+'">'+opts.map(o=>{const [v,n]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(v)+'" '+(String(v)===String(val)?'selected':'')+'>'+esc(n)+'</option>'}).join('')+'</select>';
const slider=(id,val,min,max,step=1)=>'<input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'">';
const num=(id,val,min,max,step=1)=>'<input id="'+id+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+esc(val??'')+'">';
const input=(id,val,type='text')=>'<input id="'+id+'" type="'+type+'" value="'+esc(val)+'">';
const check=(id,val)=>'<input id="'+id+'" type="checkbox" '+(val?'checked':'')+'>';
const brand=()=>'<div class="brand"><span class="mark">✳</span>'+esc(C.brand)+'</div>';
const stepNames=['용지 · 레이아웃','프레임','촬영','사진 선택','편집','완성'];
const pageNum={layout:0,frame:1,camera:2,select:3,edit:4,decorate:4,result:5};
function shell(title,sub,body,bottom=''){
 root.innerHTML='<main class="shell"><header class="header">'+brand()+'<div class="actions">'+btn('처음으로','reset','ghost small')+'</div></header><div class="stepbar" aria-label="진행 단계">'+stepNames.map((n,i)=>'<i title="'+n+'" class="'+(i<pageNum[state.page]?'on':i===pageNum[state.page]?'active':'')+'"></i>').join('')+'</div><div class="pagehead"><div><span class="eyebrow">'+(pageNum[state.page]+1)+' / 6 · '+stepNames[pageNum[state.page]]+'</span><h1>'+title+'</h1><p class="muted">'+sub+'</p></div></div>'+body+(bottom?'<footer class="bottom">'+bottom+'</footer>':'')+'</main>';
}
function activeFrames(){const e=M.event();return M.allFrames().filter(f=>f.enabled!==false&&(!f.paper||f.paper===state.paper)&&(!f.orientation||f.orientation===state.layout?.orientation)&&(!e.frames?.length||e.frames.includes(f.id))&&R.isFourFrame(state.layout,f))}
function availableLayouts(){let a=M.studentLayouts().filter(l=>l.paper===state.paper);if(M.event().layouts?.length)a=a.filter(l=>M.event().layouts.includes(l.id));return a}
const needed=()=>M.SELECT_COUNT;
function photoCleanup(p){if(p?.thumb)URL.revokeObjectURL(p.thumb)}
function clearFinal(){closeQr();state.qrItem=null;if(state.finalURL)URL.revokeObjectURL(state.finalURL);state.finalURL='';if(state.final){state.final.width=state.final.height=1}state.final=null;state.finalBlob=null;$('#printOnly').innerHTML=''}
function stopCamera(){state.token++;state.running=false;connection++;if(state.stream){state.stream.getTracks().forEach(t=>t.stop());state.stream=null}let v=$('#cameraVideo');if(v)v.srcObject=null}
function reset(ask=false){if(ask&&state.photos.length&&!confirm('촬영한 사진이 삭제됩니다. 처음으로 돌아갈까요?'))return;stopDecorTimer();stopCamera();document.querySelectorAll('dialog').forEach(d=>{try{d.close()}catch{}d.remove()});state.photos.forEach(photoCleanup);clearFinal();Object.assign(state,{page:'home',photos:[],selected:[],sessionId:null,isDemo:false,printed:0,cameraError:'',retake:null,admin:false,adminUnlocked:false,frame:null,layout:null,activeAdjust:0,globalAdjust:true,stickers:[],decorDeadline:0,decorLocked:false,decorSelected:null,decorCategory:'전체'});printPending=false;state.previewToken++;render();resetIdle()}
function resetIdle(){clearTimeout(idleTimer);if(state.page!=='home'&&state.page!=='decorate'&&!state.running&&!printPending)idleTimer=setTimeout(()=>{reset();toast('미사용 시간이 지나 촬영 데이터를 삭제했습니다.')},Math.max(30,+C.idle||120)*1000)}
function start(demo=false){frameCategory='전체';const cfg=M.effective();Object.assign(state,{page:'layout',paper:cfg.paper,sessionId:M.uid(),isDemo:demo,printed:0,photos:[],selected:[],frame:null,stickers:[],decorDeadline:0,decorLocked:false,decorSelected:null,decorCategory:'전체'});const list=availableLayouts();state.layout=list.find(l=>l.id===C.layout)||list[0]||null;render()}
function home(){
 const e=M.event(),badge=C.mode==='ipad'?'iPad 모드':'Windows 모드';
 root.innerHTML='<main class="hero" '+(M.validImg(e.background)?'style="background-image:linear-gradient(90deg,#192533e8,#19253355),url('+esc(e.background)+');background-size:cover;background-position:center"':e.color?'style="background-color:'+esc(e.color)+'"':'')+'><header class="header">'+brand()+'<div class="actions">'+btn('관리자','admin','ghost small')+btn('전체 화면','fullscreen','ghost small')+'</div></header><div class="hero-grid"><section>'+(M.validImg(e.logo)?'<img class="logo" src="'+esc(e.logo)+'" alt="행사 로고">':'')+'<div class="eyebrow" style="color:#b9d69d">'+esc(e.school||'SCHOOL PHOTO BOOTH')+' · '+esc(e.name)+'</div><h1>지금 이 순간,<br><em>한 컷.</em></h1><p class="subtitle">우리의 오늘을 사진으로 남겨요.</p>'+btn('촬영 시작 →','start','primary')+'<div class="row" style="margin-top:18px;justify-content:inherit">'+btn('카메라 없이 테스트','demo','ghost small')+'</div></section><section class="hero-art" aria-hidden="true">'+[0,1].map((i)=>'<div class="strip '+(i?'alt':'')+'">'+[0,1,2,3].map(j=>'<div class="hero-photo">'+(window.MOMENT_DEMO_PHOTOS?.[j]?'<img src="'+window.MOMENT_DEMO_PHOTOS[j]+'" alt="">':'<b>✳</b>')+'</div>').join('')+'<label>'+esc(C.brand.toUpperCase())+' / TODAY</label></div>').join('')+'</section></div><footer class="hero-footer"><span>'+esc(M.P[C.paper].name)+' · '+badge+'</span><span>촬영 사진은 종료 시 삭제됩니다.</span><span>v1.4.1</span></footer></main>';
}
function layoutPage(){
 const layouts=availableLayouts();if(!layouts.includes(state.layout)&&!layouts.some(l=>l.id===state.layout?.id))state.layout=layouts[0]||null;
 shell('어떤 사진을 남길까요?','용지와 레이아웃을 선택하세요. 실제 프린터에 장착된 용지와 일치해야 합니다.',
 '<div class="layout"><section><div class="papergrid">'+Object.entries(M.P).map(([id,p])=>'<button class="paper '+(state.paper===id?'active':'')+'" data-action="paper" data-id="'+id+'"><strong>'+p.name+'</strong><span>'+p.desc+' · '+p.mm.join(' × ')+' mm</span></button>').join('')+'</div><div class="cardgrid" id="layoutCards">'+layouts.map(l=>'<button class="choice '+(state.layout?.id===l.id?'active':'')+'" data-action="layout" data-id="'+l.id+'"><canvas data-layout="'+l.id+'"></canvas><strong>'+l.name+'</strong><small>'+l.count+'장 선택</small></button>').join('')+'</div></section><aside class="panel"><h2>선택한 레이아웃</h2>'+(state.layout?'<div class="previewWrap"><canvas id="layoutPreview"></canvas></div><p><strong>'+esc(state.layout.name)+'</strong></p><p class="muted">'+M.P[state.paper].mm.join(' × ')+' mm · '+R.size(state.layout).width+' × '+R.size(state.layout).height+' px</p>':'<div class="notice warn">이 행사에 허용된 레이아웃이 없습니다.</div>')+(state.paper!==C.paper?'<div class="notice warn">관리자 장착 용지: '+M.P[C.paper].name+' · 해당 용지로 변경 또는 저장만 가능</div>':'')+'</aside></div>',btn('← 이전','back')+btn('프레임 선택 →','next','primary',state.layout?'':'disabled'));
 document.querySelectorAll('[data-layout]').forEach(c=>{R.render(c,M.L.find(l=>l.id===c.dataset.layout),M.F[0],[],{scale:.13,demo:true})});if(state.layout)R.render($('#layoutPreview'),state.layout,M.F[0],[],{scale:.35,demo:true});
}
function framePage(){
 const a=activeFrames();if(!state.frame||!a.some(f=>f.id===state.frame.id))state.frame=M.clone(a.find(f=>f.id===C.frame)||a[0]||null);const filtered=M.filterFrames(a,frameCategory);
 shell('프레임을 골라요','행사와 어울리는 디자인을 선택하세요.',
 '<div class="layout"><section><div class="frame-tabs" role="group" aria-label="프레임 분류">'+M.frameCategories.filter(c=>c==='전체'||M.filterFrames(a,c).length).map(c=>btn(c,'frameCategory','chip '+(frameCategory===c?'active':''),'data-id="'+esc(c)+'" aria-pressed="'+(frameCategory===c)+'"')).join('')+'</div><p class="muted gallery-count">'+filtered.length+'개 디자인</p><div class="cardgrid frame-gallery">'+filtered.map(f=>'<button class="choice '+(state.frame?.id===f.id?'active':'')+'" data-action="frame" data-id="'+esc(f.id)+'"><canvas data-frame="'+esc(f.id)+'"></canvas><strong>'+esc(f.name)+'</strong><small>'+esc(f.category||'사용자')+'</small></button>').join('')+(filtered.length?'':'<p class="notice">이 분류에 표시할 프레임이 없습니다.</p>')+'</div></section><aside class="panel"><h2>프레임 미리보기</h2><div class="previewWrap"><canvas id="framePreview"></canvas></div><p class="muted">'+(state.frame?esc(state.frame.name)+' · '+needed()+'장 선택':'사용 가능한 프레임이 없습니다.')+'</p><div class="notice">6장 연속 촬영 후 가장 마음에 드는 4장을 선택합니다.</div></aside></div>',btn('← 이전','back')+btn('촬영 준비 →','next','primary',state.frame?'':'disabled'));
 document.querySelectorAll('[data-frame]').forEach(c=>R.render(c,state.layout,a.find(f=>f.id===c.dataset.frame),[],{scale:.13,demo:true,event:M.event()}));if(state.frame)R.render($('#framePreview'),state.layout,state.frame,[],{scale:.42,demo:true,event:M.event()});
}
function camStyle(){const v=$('#cameraVideo');if(v){v.style.transform='scale('+((C.mirror?-1:1)*(+C.zoom||1))+','+(+C.zoom||1)+')';v.style.filter='brightness('+(1+C.bright/100)+') contrast('+(1+C.contrast/100)+') saturate('+(1+C.saturation/100)+')'}}
function cameraPage(){
 const cfg=M.effective(),n=state.retake!=null?1:M.CAPTURE_COUNT,s=R.slots(state.layout,state.frame)[0],aspect=s?(s.w*R.size(state.layout).width)/(s.h*R.size(state.layout).height):4/3;
 shell(state.retake!=null?'사진 다시 찍기':'촬영 준비','가이드 안에 얼굴과 상반신을 맞춰 주세요.',
 '<div class="layout"><section><div class="cam" id="cameraStage" style="aspect-ratio:'+M.clamp(aspect,.7,2.3)+'"><video id="cameraVideo" autoplay playsinline muted></video><div class="empty" id="camEmpty">'+(state.isDemo?'테스트 모드<br>카메라 대신 예시 이미지를 사용합니다.':'카메라 연결 중…')+'</div><div class="guide"></div><div class="count" id="countdown"></div><div class="flash" id="flash"></div><div class="status" id="cameraStatus">'+(state.isDemo?'DEMO · 사진 저장 테스트':'연결 상태 확인 중')+'</div></div><div class="film" id="film">'+state.photos.map(p=>'<img src="'+p.thumb+'" alt="촬영 사진">').join('')+'</div></section><aside class="panel"><h2>'+n+'장 자동 촬영</h2><div class="progress"><div id="camProgress" style="width:0%"></div></div><p id="captureNumber" class="muted">준비 '+cfg.prep+'초 · 촬영 간격 '+cfg.interval+'초</p><div id="camWarning" class="notice warn hide"></div>'+field('카메라',select('camFacing',[['user','전면 카메라'],['environment','후면 카메라']],C.facing))+field('연결된 카메라','<select id="camDevice"><option value="">자동 선택</option></select>')+field('미리보기 좌우 반전',check('camMirror',C.mirror))+field('디지털 확대',slider('camZoom',C.zoom,1,3,.1))+field('밝기',slider('camBright',C.bright,-50,50))+field('대비',slider('camContrast',C.contrast,-50,50))+field('채도',slider('camSaturation',C.saturation,-100,100))+'<div class="actions">'+btn('카메라 재연결','reconnect')+'</div></aside></div>',btn('← 이전','back')+'<div class="actions">'+btn('촬영 취소','cancelCapture','danger hide','id="cancelCapture"')+btn('촬영 시작','capture','primary','id="captureBtn" '+(state.isDemo?'':'disabled'))+'</div>');
 if(state.isDemo){$('#cameraVideo').classList.add('hide');['camFacing','camDevice','camMirror','camZoom','camBright','camContrast','camSaturation'].forEach(id=>$('#'+id).disabled=true);$('[data-action=reconnect]').disabled=true}
 else connectCamera();
}
async function listCameras(){try{const list=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'),el=$('#camDevice');if(el){el.innerHTML='<option value="">자동 선택</option>'+list.map((d,i)=>'<option value="'+esc(d.deviceId)+'">'+esc(d.label||'카메라 '+(i+1))+'</option>').join('');el.value=C.cameraId||'';el.disabled=!list.some(d=>d.deviceId)}}catch{}}
async function connectCamera(){
 if(state.isDemo||state.page!=='camera')return;
 const attempt=++connection;if(state.stream){state.stream.getTracks().forEach(t=>t.stop());state.stream=null}
 const v=$('#cameraVideo'),empty=$('#camEmpty'),warn=$('#camWarning'),st=$('#cameraStatus'),b=$('#captureBtn');if(!v)return;
 b.disabled=true;empty.classList.remove('hide');empty.textContent='카메라 연결 중…';warn.classList.add('hide');st.textContent='연결 중';
 try{
 if(!navigator.mediaDevices?.getUserMedia)throw Error('카메라를 사용할 수 없습니다. HTTPS 또는 localhost로 접속하고 Safari/Chrome/Edge 권한을 확인하세요.');
 const res=+C.resolution||1920,video={width:{ideal:res},height:{ideal:Math.round(res*.75)},...(C.cameraId?{deviceId:{exact:C.cameraId}}:{facingMode:{ideal:C.facing}})};
 let stream=await navigator.mediaDevices.getUserMedia({video,audio:false});
 if(attempt!==connection||state.page!=='camera'){stream.getTracks().forEach(t=>t.stop());return}
 state.stream=stream;v.srcObject=stream;await v.play();
 if(attempt!==connection||state.page!=='camera')return;
 if(!v.videoWidth)await new Promise((resolve,reject)=>{v.addEventListener('loadedmetadata',resolve,{once:true});setTimeout(()=>v.videoWidth?resolve():reject(Error('영상 준비 시간 초과')),3000)});
 if(attempt!==connection||state.page!=='camera')return;
 if(!v.videoWidth)throw Error('영상 해상도를 얻지 못했습니다.');
 empty.classList.add('hide');st.textContent='연결됨 · '+v.videoWidth+' × '+v.videoHeight;b.disabled=false;camStyle();await listCameras();
 stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{if(state.stream===stream&&state.page==='camera'){state.running=false;state.token++;b.disabled=true;warn.classList.remove('hide');warn.textContent='카메라 연결이 끊겼습니다. 재연결하세요.'}}));
 }catch(e){if(attempt!==connection||state.page!=='camera')return;if(state.stream){state.stream.getTracks().forEach(t=>t.stop());state.stream=null}warn.classList.remove('hide');warn.textContent=e.name==='NotAllowedError'?'카메라 권한이 거부됐습니다. 브라우저의 사이트 권한에서 카메라를 허용하고 재연결하세요.':e.name==='NotFoundError'?'카메라를 찾을 수 없습니다. 연결을 확인하세요.':e.name==='OverconstrainedError'?'선택한 카메라를 사용할 수 없습니다. 자동 선택 후 재연결하세요.':String(e.message||e);st.textContent='연결 실패';empty.textContent='카메라를 사용할 수 없습니다.';listCameras()}
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function capturePhoto(index){
 const v=$('#cameraVideo');let c;if(state.isDemo)c=await R.demoPhoto(1280,960,index);else{
 if(!v||!v.videoWidth||!state.stream?.active)throw Error('카메라 영상이 연결되지 않았습니다.');
 // Preserve source resolution (bounded at 4096 for Safari memory), no DOM screenshot.
 const scale=Math.min(1,4096/Math.max(v.videoWidth,v.videoHeight));c=R.canvas(Math.round(v.videoWidth*scale),Math.round(v.videoHeight*scale));
 const ctx=c.getContext('2d');ctx.save();if(C.mirror){ctx.translate(c.width,0);ctx.scale(-1,1)}
 const zoom=M.clamp(+C.zoom||1,1,3),sw=v.videoWidth/zoom,sh=v.videoHeight/zoom;ctx.drawImage(v,(v.videoWidth-sw)/2,(v.videoHeight-sh)/2,sw,sh,0,0,c.width,c.height);ctx.restore();
 R.adjust(c,{...M.zero(),brightness:+C.bright,contrast:+C.contrast,saturation:+C.saturation});
 }
 const blob=await R.toBlob(c,'image/jpeg',.96),thumb=R.canvas(320,Math.round(c.height/c.width*320));thumb.getContext('2d').drawImage(c,0,0,thumb.width,thumb.height);const t=await R.toBlob(thumb,'image/jpeg',.78);c.width=c.height=thumb.width=thumb.height=1;return {id:M.uid(),blob,thumb:URL.createObjectURL(t),adjust:{...M.zero(),filter:C.filter}}
}
async function capture(){
 if(state.running||(!state.isDemo&&!state.stream?.active))return;window.MOMENT_SOUND.prepare(C);clearTimeout(idleTimer);state.running=true;let token=++state.token,retake=state.retake;
 if(retake==null){state.photos.forEach(photoCleanup);state.photos=[];state.selected=[];$('#film').innerHTML=''}
 const cfg=M.effective(),n=retake==null?M.CAPTURE_COUNT:1;
 $('#captureBtn').disabled=true;$('#cancelCapture').classList.remove('hide');document.querySelectorAll('#camFacing,#camDevice,#camMirror,#camZoom,#camBright,#camContrast,#camSaturation,[data-action=reconnect]').forEach(e=>e.disabled=true);
 try{for(let i=0;i<n;i++){
 for(let k=state.isDemo?1:(i===0?cfg.prep:cfg.interval);k>0;k--){if(token!==state.token)return;$('#countdown').textContent=k;$('#captureNumber').textContent=(i+1)+' / '+n+' · 촬영까지 '+k+'초';window.MOMENT_SOUND.tick(C,k);await sleep(1000)}
 if(token!==state.token)return;$('#countdown').textContent='';window.MOMENT_SOUND.shutter(C);const flash=$('#flash');flash.classList.remove('go');void flash.offsetWidth;flash.classList.add('go');
 const p=await capturePhoto(retake??i);if(token!==state.token){photoCleanup(p);return}
 if(retake!=null){const old=state.photos[retake];photoCleanup(old);state.photos[retake]=p}else state.photos.push(p);
 $('#film').innerHTML=state.photos.map(p=>'<img src="'+p.thumb+'" alt="촬영 사진">').join('');$('#camProgress').style.width=((i+1)/n*100)+'%';$('#captureNumber').textContent=(i+1)+' / '+n+' 완료';
 }
 state.retake=null;stopCamera();state.page='select';render();resetIdle()
 }catch(e){if(token!==state.token)return;state.running=false;$('#countdown').textContent='';toast(e.message||'촬영 실패');if(state.photos.length===M.CAPTURE_COUNT){state.retake=null;stopCamera();state.page='select';render()}else{state.photos.forEach(photoCleanup);state.photos=[];state.selected=[];stopCamera();cameraPage()}resetIdle()}
}
function selectPage(){
 shell('마음에 드는 컷을 골라요','촬영한 6장 중 4장을 선택하세요. 선택 순서대로 사진에 들어갑니다.',
 '<div class="layout"><section><div class="thumbgrid">'+state.photos.map((p,i)=>'<div><button class="thumb '+(state.selected.includes(i)?'active':'')+'" data-action="pick" data-id="'+i+'"><img src="'+p.thumb+'" alt="'+(i+1)+'번 사진">'+(state.selected.includes(i)?'<span class="num">'+(state.selected.indexOf(i)+1)+'</span>':'')+'</button><div class="row">'+btn('확대','zoomPhoto','ghost small','data-id="'+i+'"')+(C.showRetake?btn('재촬영','retake','ghost small','data-id="'+i+'"'):'')+'</div></div>').join('')+'</div></section><aside class="panel"><h2>선택 '+state.selected.length+' / '+needed()+'</h2>'+state.selected.map((i,k)=>'<div class="slot"><img src="'+state.photos[i].thumb+'"><strong>'+(k+1)+'번 컷</strong>'+btn('↑','up','secondary small','data-id="'+k+'" '+(k===0?'disabled':''))+btn('↓','down','secondary small','data-id="'+k+'" '+(k===state.selected.length-1?'disabled':''))+btn('×','pick','ghost small','data-id="'+i+'"')+'</div>').join('')+'<p class="muted">위·아래 버튼으로 순서를 바꿀 수 있습니다.</p>'+btn('전체 다시 촬영','retakeAll','secondary')+'</aside></div>',btn('← 촬영 준비','back')+btn('다음 · 결과 확인 →','next','primary',state.selected.length===needed()?'':'disabled'));
}
function selectedPhotos(){return state.selected.map(i=>state.photos[i])}
let previewDebounce=0;
function updatePreview(){const t=++state.previewToken;clearTimeout(previewDebounce);previewDebounce=setTimeout(async()=>{let dest=$('#editPreview');if(!dest||state.page!=='edit')return;try{const c=R.canvas(1,1);await R.render(c,state.layout,state.frame,selectedPhotos(),{scale:.48,event:M.event(),stickers:state.stickers});if(t!==state.previewToken||state.page!=='edit')return;dest.width=c.width;dest.height=c.height;dest.getContext('2d').drawImage(c,0,0)}catch(e){toast('미리보기: '+e.message)}},80)}
function editPage(){
 const p=selectedPhotos()[state.activeAdjust]||selectedPhotos()[0],a=p?.adjust||M.zero(),f=state.frame;
 const hr='<hr style="border:0;border-top:1px solid var(--line);margin:20px 0">';
 let controls='';
 if(C.showPreset||C.showManual||C.showCartoon){
  controls+='<h2>사진 보정</h2>'+field('적용 대상',select('editTarget',[['all','선택한 전체 사진'],...state.selected.map((_,i)=>[String(i),(i+1)+'번 사진'])],state.globalAdjust?'all':state.activeAdjust));
  if(C.showPreset)controls+='<div class="filter-chips">'+Object.entries(M.filterNames).map(([k,n])=>btn(esc(n),'quickFilter','chip '+(a.filter===k?'active':''),'data-id="'+k+'" aria-pressed="'+(a.filter===k)+'"')).join('')+'</div>';
  if(C.showCartoon)controls+='<h3 class="filter-label">만화 효과 · 선택 사항</h3><div class="filter-chips">'+Object.entries({original:'원본',...M.cartoonNames}).map(([k,n])=>btn(esc(n),'quickFilter','chip '+(a.filter===k?'active':''),'data-id="'+k+'" aria-pressed="'+(a.filter===k)+'"')).join('')+'</div><p class="muted">선택한 사진만 만화 효과가 적용됩니다. 원본을 누르면 효과가 해제돼요.</p>';
  if(C.showManual)controls+='<div class="fields">'+['brightness','contrast','saturation','warmth','exposure','sharpness'].map((k,i)=>field(['밝기','대비','채도','색온도','노출','선명도'][i]+' <span id="val-'+k+'">'+a[k]+'</span>',slider(k,a[k],k==='sharpness'?0:-50,k==='sharpness'?100:50))).join('')+'</div>'+btn('보정 초기화','zero','secondary small');
 }
 if(C.showCrop)controls+=(controls?hr:'')+'<h2>사진 위치 · 방향</h2>'+field('편집할 컷',select('cropTarget',state.selected.map((_,i)=>[i,(i+1)+'번']),state.activeAdjust))+field('확대',slider('zoom',a.zoom,1,3,.05))+field('가로 위치',slider('x',a.x,-100,100))+field('세로 위치',slider('y',a.y,-100,100))+btn('90° 회전','rotate','secondary small');
 if(C.showDecor)controls+=(controls?hr:'')+'<h2>프레임 꾸미기</h2>'+((f.art||f.background)?'<div class="notice">배경색 변경 시 디자인 이미지를 제거합니다.</div>':'')+'<div class="fields">'+field('배경색',input('frameBg',f.bg,'color'))+field('테두리색',input('frameBorder',f.border,'color'))+field('테두리 두께 (mm)',slider('frameBW',f.borderWidth,0,3,.1))+field('모서리 (mm)',slider('frameRadius',f.radius,0,8,.2))+field('사진 간격 (mm)',slider('frameGap',f.gap,1,6,.2))+field('여백 (mm)',slider('frameMargin',f.margin,2,10,.5))+field('문구',input('frameLabel',f.label))+field('글자 색상',input('frameText',f.text,'color'))+field('글자 크기 (mm)',slider('frameFont',f.fontSize,2,8,.2))+field('날짜 표시',check('frameDate',f.showDate))+field('절취선 (스트립)',check('frameCut',f.cutLine))+'</div>';
 if(!controls)controls='<h2>사진 확인</h2><p>선택한 4장으로 인화할 사진을 확인한 후 완성해 주세요.</p>';
 shell('우리의 순간','4장의 사진이 프레임에 들어갔어요. 최종 결과를 확인하세요.','<div class="layout"><section class="panel"><div class="previewWrap"><canvas id="editPreview"></canvas></div><p class="muted">'+M.P[state.paper].name+' · '+R.size(state.layout).width+' × '+R.size(state.layout).height+' px</p></section><aside class="panel">'+controls+'</aside></div>',btn('← 사진 선택','back')+(canDecorate()?btn('스티커 꾸미기 건너뛰기','finish','secondary')+btn('스티커 꾸미기 →','decorate','primary'):btn('최종 이미지 만들기 →','finish','primary')));
 updatePreview();
}
// A single, absolute deadline runs for the entire decoration stage. It cannot be restarted by switching categories.
let decorTimer=0,dragSticker=null,decorRenderToken=0;
const canDecorate=()=>C.stickersEnabled&&!state.decorLocked&&M.allStickers().some(a=>a.enabled!==false);
function stopDecorTimer(){clearInterval(decorTimer);decorTimer=0;dragSticker=null;decorRenderToken++}
function decorOpen(){if(state.page!=='decorate'||state.decorLocked||busy)return false;if(Date.now()>=state.decorDeadline){finish();return false}return true}
function enterDecor(){if(state.page!=='edit'||!canDecorate()||busy)return;state.decorDeadline=Date.now()+C.stickerSeconds*1000;state.page='decorate';render()}
function decorTick(){if(state.page!=='decorate'||state.decorLocked)return;const remain=Math.max(0,Math.ceil((state.decorDeadline-Date.now())/1000)),label=$('#decorTime'),bar=$('#decorBar');if(label)label.textContent=remain+'초';if(bar)bar.style.width=(100*remain/C.stickerSeconds)+'%';if(!remain)finish()}
function decorPage(){
 const {width,height}=R.size(state.layout),cols=state.layout.kind==='duplicate'?2:1;
 shell('스티커로 꾸며요','시간이 끝나면 지금 상태로 자동 완성됩니다. '+(cols===2?'두 스트립에 같은 스티커가 표시돼요.':''),'<div class="decor-clock"><span>남은 시간</span><strong id="decorTime"></strong><div class="decor-track"><i id="decorBar"></i></div></div><div class="layout decor-layout"><section class="panel"><div class="decor-stage" id="decorStage" style="aspect-ratio:'+width+'/'+height+';max-width:'+ (width>height?630:450)+'px"><canvas id="decorPreview"></canvas><div id="stickerLayer" class="sticker-layer"></div></div><p class="muted">스티커를 누르고 드래그해서 위치를 바꾸세요.</p></section><aside class="panel"><div class="row"><h2>스티커 선택</h2><strong id="stickerCount"></strong></div><div id="stickerPicker"></div><div id="stickerTools"></div><p class="muted">Google Noto Emoji · Lucide (오픈소스)</p></aside></div>',btn('지금 완성하기 →','finish','primary'));
 renderStickerPicker();drawStickers();
 const token=++decorRenderToken;const sid=state.sessionId;const canvas=R.canvas(1,1);
 R.render(canvas,state.layout,state.frame,selectedPhotos(),{scale:.48,event:M.event()}).then(()=>{const dest=$('#decorPreview');if(dest&&state.page==='decorate'&&state.sessionId===sid&&token===decorRenderToken){dest.width=canvas.width;dest.height=canvas.height;dest.getContext('2d').drawImage(canvas,0,0);}}).catch(e=>toast(e.message));
 decorTick();clearInterval(decorTimer);if(!state.decorLocked)decorTimer=setInterval(decorTick,150);
}
function renderStickerPicker(){const node=$('#stickerPicker');if(!node)return;const list=M.allStickers().filter(a=>a.enabled!==false),categories=['전체',...new Set(list.map(a=>a.category))];if(!categories.includes(state.decorCategory))state.decorCategory='전체';node.innerHTML='<div class="filter-chips">'+categories.map(c=>btn(esc(c),'stickerCategory','chip '+(state.decorCategory===c?'active':''),'data-id="'+esc(c)+'"')).join('')+'</div><div class="sticker-grid">'+list.filter(a=>state.decorCategory==='전체'||a.category===state.decorCategory).map(a=>'<button class="sticker-choice" data-action="stickerAdd" data-id="'+esc(a.id)+'" title="'+esc(a.name)+'"><img src="'+a.src+'" alt="'+esc(a.name)+'"></button>').join('')+'</div>'}
function addSticker(assetId){const a=M.stickerAsset(assetId);if(!a||a.enabled===false)return;if(state.stickers.length>=C.stickerMax)return toast('스티커는 최대 '+C.stickerMax+'개까지 붙일 수 있어요.');const i=state.stickers.length,s={id:M.uid(),assetId,x:.5+(i%3-1)*.16,y:.43+(i%4)*.105,size:.23,rotation:0};state.stickers.push(s);state.decorSelected=s.id;drawStickers()}
function drawStickers(){const layer=$('#stickerLayer'),tools=$('#stickerTools'),count=$('#stickerCount');if(!layer||!tools)return;const {width,height}=R.size(state.layout),cols=state.layout.kind==='duplicate'?2:1;
 layer.innerHTML=Array.from({length:cols},(_,half)=>'<div class="sticker-half" style="left:'+half*100/cols+'%;width:'+100/cols+'%">'+state.stickers.map(s=>{const a=M.stickerAsset(s.assetId);return a?'<img draggable="false" data-sticker-instance="'+esc(s.id)+'" data-half="'+half+'" class="placed-sticker '+(state.decorSelected===s.id?'selected':'')+'" src="'+a.src+'" alt="'+esc(a.name)+'" style="left:'+s.x*100+'%;top:'+s.y*100+'%;width:'+s.size*Math.min(width/cols,height)/(width/cols)*100+'%;transform:translate(-50%,-50%) rotate('+s.rotation+'deg)">':''}).join('')+'</div>').join('');
 if(count)count.textContent=state.stickers.length+' / '+C.stickerMax;const s=state.stickers.find(x=>x.id===state.decorSelected);
 tools.innerHTML=s?'<div class="fields sticker-tools">'+field('크기',slider('stickerSize',s.size,.08,.48,.01))+field('회전',slider('stickerRotation',s.rotation,-180,180,5))+'</div><div class="row">'+btn('선택 삭제','stickerDelete','secondary small')+btn('전체 삭제','stickerClear','ghost small')+'</div>':state.stickers.length?btn('전체 삭제','stickerClear','ghost small'):'<p class="muted">스티커를 선택하면 크기와 회전을 조절할 수 있어요.</p>';
}
function updateStickerPositions(){const layer=$('#stickerLayer');if(!layer)return;const {width,height}=R.size(state.layout),cols=state.layout.kind==='duplicate'?2:1;
 layer.querySelectorAll('[data-sticker-instance]').forEach(el=>{const s=state.stickers.find(x=>x.id===el.dataset.stickerInstance);if(!s)return;el.style.left=s.x*100+'%';el.style.top=s.y*100+'%';el.style.width=s.size*Math.min(width/cols,height)/(width/cols)*100+'%';el.style.transform='translate(-50%,-50%) rotate('+s.rotation+'deg)'})}
root.addEventListener('pointerdown',e=>{const el=e.target.closest?.('[data-sticker-instance]');if(!el||!decorOpen())return;e.preventDefault();state.decorSelected=el.dataset.stickerInstance;const s=state.stickers.find(x=>x.id===state.decorSelected),rect=$('#decorStage').getBoundingClientRect(),cols=state.layout.kind==='duplicate'?2:1,cw=rect.width/cols,half=+el.dataset.half;if(!s||!cw||!rect.height)return;
 dragSticker={id:s.id,pointer:e.pointerId,half,dx:(e.clientX-rect.left-half*cw)/cw-s.x,dy:(e.clientY-rect.top)/rect.height-s.y};root.setPointerCapture?.(e.pointerId);drawStickers()});
root.addEventListener('pointermove',e=>{if(!dragSticker||dragSticker.pointer!==e.pointerId||!decorOpen())return;e.preventDefault();const s=state.stickers.find(x=>x.id===dragSticker.id),rect=$('#decorStage').getBoundingClientRect(),cols=state.layout.kind==='duplicate'?2:1,cw=rect.width/cols;if(!s||!cw||!rect.height)return;s.x=M.clamp((e.clientX-rect.left-dragSticker.half*cw)/cw-dragSticker.dx,.035,.965);s.y=M.clamp((e.clientY-rect.top)/rect.height-dragSticker.dy,.025,.975);updateStickerPositions()});
for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,()=>{dragSticker=null});
async function finish(){
 const sourcePage=state.page; if(busy||!['edit','decorate'].includes(sourcePage)||state.photos.length!==M.CAPTURE_COUNT||state.selected.length!==M.SELECT_COUNT||!R.isFourFrame(state.layout,state.frame))return;busy=true;if(sourcePage==='decorate'){state.decorLocked=true;stopDecorTimer();}const button=$('[data-action=finish]');if(button)button.disabled=true;
 try{const sid=state.sessionId;clearFinal();const final=R.canvas(1,1);await R.render(final,state.layout,state.frame,selectedPhotos(),{event:M.event(),stickers:state.stickers});if(state.page!==sourcePage||state.sessionId!==sid){final.width=final.height=1;return}
 const png=await R.dpiBlob(final);if(state.page!==sourcePage||state.sessionId!==sid){final.width=final.height=1;return}state.final=final;state.finalBlob=png;state.finalURL=URL.createObjectURL(png);if(state.sessionLogged!==state.sessionId&&!state.isDemo){M.addLog('session',{sessionId:state.sessionId,paper:state.paper,frame:state.frame.id,layout:state.layout.id});state.sessionLogged=state.sessionId}
 state.page='result';render()
 }catch(e){toast('최종 이미지 생성 실패: '+e.message);if(button)button.disabled=false}finally{busy=false}
}
let qrTimer=0,qrDialog=null,qrBusy=false;
function closeQr(){clearInterval(qrTimer);qrTimer=0;if(qrDialog){try{qrDialog.close()}catch{}qrDialog.remove();qrDialog=null}}
function showQrDialog(item){
 closeQr();
 const d=document.createElement('dialog');d.className='qr-dialog';
 d.innerHTML='<div class="qr-box"><h2>휴대폰으로 사진 받기</h2><p>휴대폰 카메라로 아래 QR 코드를 스캔하세요.</p><canvas id="shareQR" aria-label="사진 다운로드 QR 코드"></canvas><strong id="qrRemain"></strong><p class="muted">'+(item.mode==='lan'?'촬영 PC와 같은 Wi-Fi에 연결해 주세요.':'인터넷 연결이 필요합니다.')+' 종료 후에도 유효 시간까지 받을 수 있습니다.</p><div class="row"><button id="qrClose" class="primary">닫기</button><button id="qrCopy" class="secondary">링크 복사</button><button id="qrRevoke" class="ghost">QR 폐기</button></div></div><p id="qrError" class="muted"></p>';
 document.body.append(d);qrDialog=d;d.showModal();
 try{window.MOMENT_QR.draw(d.querySelector('#shareQR'),item.url)}catch(e){d.querySelector('#qrError').textContent='QR 표시 실패 · 링크 복사를 이용하세요.'}
 const update=()=>{const sec=Math.max(0,Math.ceil((item.expiresAt-Date.now())/1000));d.querySelector('#qrRemain').textContent=sec?'남은 시간 '+Math.floor(sec/60)+'분 '+(sec%60)+'초':'유효 시간이 종료되었습니다.';if(!sec){clearInterval(qrTimer);d.querySelector('#qrCopy').disabled=true;d.querySelector('#shareQR').hidden=true;}};
 update();qrTimer=setInterval(update,1000);
 d.querySelector('#qrClose').onclick=()=>closeQr();d.querySelector('#qrCopy').onclick=async()=>{try{await navigator.clipboard.writeText(item.url);d.querySelector('#qrError').textContent='링크를 복사했습니다.'}catch{const el=document.createElement('input');el.value=item.url;el.readOnly=true;d.querySelector('#qrError').replaceChildren(el);el.select();}};
 d.querySelector('#qrRevoke').onclick=async()=>{try{await window.MOMENT_QR.revoke(item);if(state.qrItem===item)state.qrItem=null;closeQr();toast('사진 QR을 폐기했습니다.')}catch(e){d.querySelector('#qrError').textContent=e.message;}};
 d.addEventListener('close',()=>{if(qrDialog===d)closeQr()});
}
async function shareQR(){
 if(qrBusy||state.page!=='result'||!state.final)return;
 if(state.qrItem&&state.qrItem.expiresAt>Date.now()){showQrDialog(state.qrItem);return}
 const sid=state.sessionId,result=state.final;
 if(!confirm('완성된 사진 한 장을 QR 다운로드용으로 '+C.qrTtl+'분간 임시 등록합니다. '+(C.qrMode==='lan'?'같은 Wi-Fi 내에서만 이용하세요.':'암호화된 사진을 Firebase에 임시 저장합니다.')+' 계속할까요?'))return;
 qrBusy=true;const b=$('[data-action=qr]');if(b)b.disabled=true;
 try{
  const blob=await R.dpiBlob(result,'image/jpeg');if(state.sessionId!==sid||state.final!==result||state.page!=='result')return;
  const item=await window.MOMENT_QR.create(blob);
  if(state.sessionId!==sid||state.final!==result||state.page!=='result'){await window.MOMENT_QR.revoke(item).catch(console.warn);return}
  state.qrItem=item;showQrDialog(item);resetIdle();
 }catch(e){toast('QR 생성 실패: '+(e.message||e))}finally{qrBusy=false;if(b)b.disabled=false}
}
function resultPage(){
 const p=M.P[state.paper],sz=R.size(state.layout),stock=C.stock[state.paper],wrong=C.paper!==state.paper,req=+C.maxCopies;
 shell('오늘의 순간, 완성!','저장하거나 프린터로 출력하세요. 종료하면 임시 사진이 삭제됩니다.',
 '<div class="layout"><section class="panel"><div class="previewWrap"><img src="'+state.finalURL+'" alt="최종 사진"></div><p class="muted">'+p.name+' · '+sz.mmW+' × '+sz.mmH+' mm · '+sz.width+' × '+sz.height+' px</p></section><aside class="panel"><h2>사진 저장</h2><div class="stack">'+btn('PNG 인쇄용 저장','savePng','dark')+btn('고품질 JPEG 저장','saveJpg')+(['duplicate','strips'].includes(state.layout.kind)?btn('개별 스트립 저장','saveStrips'):'')+btn('선택한 원본 사진 저장','saveOriginals')+'</div><hr style="border:0;border-top:1px solid var(--line);margin:20px 0"><h2>사진 인쇄</h2><div class="notice '+(wrong?'warn':'')+'">장착 용지 '+M.P[C.paper].name+' · '+p.cassette+'</div>'+field('인쇄 요청 매수 (확인창에서 동일하게 선택)',num('copies',Math.min(C.copies,C.maxCopies),1,C.maxCopies))+'<p class="muted">관리자 입력 잔여: '+(stock==null?'미입력':stock+'장')+' · 인쇄 요청: '+state.printed+' / '+req+'장</p>'+(wrong?'<div class="notice warn">용지가 다릅니다. 관리자 설정을 변경해 주세요.</div>':'')+'<div class="stack">'+btn(state.printed?'인쇄 다시 요청':'인쇄 확인창 열기','print','primary',wrong?'disabled':'')+(state.printed>=C.maxCopies?btn('관리자 승인 추가 인쇄','extraPrint','secondary'):'')+(C.qrMode==='off'?'':btn('QR 다운로드','qr','secondary'))+'</div><div class="notice">iPad: AirPrint 또는 사진 앱/SELPHY Photo Layout으로 저장한 사진 인쇄. Windows: CP1500을 선택하세요. 실제 인쇄 성공 여부는 자동 확인할 수 없습니다.</div></aside></div>',btn('← 수정','back')+btn('종료 · 사진 삭제','done','primary'));
 if(!wrong)prepPrint(state.final,state.layout,C.cal[state.paper],state.finalURL);
}
function prepPrint(canvas,layout,cal,src){const {mmW,mmH}=R.size(layout),target=$('#printOnly');$('#pageStyle').textContent='@page {size:'+mmW+'mm '+mmH+'mm;margin:0}';target.innerHTML='<div class="printbox" style="width:'+mmW+'mm;height:'+mmH+'mm"><img style="width:calc(100% - '+(cal.margin*2)+'mm);height:calc(100% - '+(cal.margin*2)+'mm);margin:'+cal.margin+'mm;transform:translate('+cal.x+'mm,'+cal.y+'mm) scale('+cal.sx/100+','+cal.sy/100+')" src="'+src+'" alt="인쇄용 이미지"></div>';return target.querySelector('img')}
async function printResult(extra=false){
 if(printPending||!state.final||C.paper!==state.paper)return;const amount=Math.max(1,Math.min(+C.maxCopies,Math.floor(+$('#copies').value||1)));
 if(!extra&&state.printed+amount>C.maxCopies){toast('최대 요청 매수를 넘습니다. 관리자 승인이 필요합니다.');return}
 if(state.printed&&!extra&&!confirm('이전 요청의 실제 출력 여부를 확인했나요? 인쇄를 다시 요청하면 요청 매수가 추가 기록됩니다.'))return;
 if(C.stock[state.paper]!=null&&amount>C.stock[state.paper]&&!confirm('관리자 입력 잔여 용지가 요청 매수보다 적습니다. 그래도 인쇄 확인창을 열까요?'))return;
 if(!confirm(M.P[state.paper].name+' 용지 및 카세트가 장착되었나요? 인쇄창에서 CP1500, 실제 크기, '+amount+'매를 확인하세요.'))return;
 printPending=true;clearTimeout(idleTimer);const im=$('#printOnly img')||prepPrint(state.final,state.layout,C.cal[state.paper],state.finalURL);
 try{if(!im.complete)await im.decode?.();if(!im.complete||!im.naturalWidth)throw Error('인쇄 이미지 준비 실패');if(state.page!=='result')return;
 window.print();state.printed+=amount;if(!state.isDemo)M.addLog('print',{sessionId:state.sessionId,paper:state.paper,frame:state.frame.id,amount,confirmed:0});toast('인쇄 확인창을 요청했습니다. 실제 출력 성공 여부는 관리자 확인이 필요합니다.');
 }catch(e){toast('인쇄 확인창 실행 실패: '+e.message)}finally{printPending=false;if(state.page==='result')resultPage();resetIdle()}
}
async function downloadResult(type){
 if(!state.final||busy)return;busy=true;try{const name='MOMENT-'+new Date().toISOString().replace(/[:.]/g,'-');if(type==='png')M.download(state.finalBlob,name+'.png');else if(type==='jpg')M.download(await R.dpiBlob(state.final,'image/jpeg'),name+'.jpg');else if(type==='strips'){for(let i=0;i<2;i++){const x=i===0?0:Math.floor(state.final.width/2),w=i===0?Math.floor(state.final.width/2):state.final.width-x,c=R.canvas(w,state.final.height);c.getContext('2d').drawImage(state.final,x,0,w,c.height,0,0,w,c.height);M.download(await R.dpiBlob(c),name+'-strip-'+(i+1)+'.png');await sleep(150)}}else for(let i=0;i<state.selected.length;i++){M.download(state.photos[state.selected[i]].blob,name+'-source-'+(i+1)+'.jpg');await sleep(140)}}catch(e){toast(e.message)}finally{busy=false}
}
function render(){root.style.filter='brightness('+M.clamp(+C.display||100,70,110)/100+')';if(state.page==='home')home();else if(state.page==='layout')layoutPage();else if(state.page==='frame')framePage();else if(state.page==='camera')cameraPage();else if(state.page==='select')selectPage();else if(state.page==='edit')editPage();else if(state.page==='decorate')decorPage();else if(state.page==='result')resultPage();else if(state.page==='admin')window.A?.render();resetIdle()}
function back(){if(state.page==='layout'){reset(true);return}if(state.page==='frame')state.page='layout';else if(state.page==='camera'){stopCamera();state.page=state.retake!=null?'select':'frame';state.retake=null}else if(state.page==='select'){if(!confirm('촬영 준비로 돌아갈까요? 다시 촬영하면 현재 사진이 삭제됩니다.'))return;state.page='camera'}else if(state.page==='edit')state.page='select';else if(state.page==='result'){clearFinal();state.page='edit'}render()}
function next(){if(state.page==='layout'&&state.layout){state.page='frame';state.frame=null}else if(state.page==='frame'&&state.frame&&R.isFourFrame(state.layout,state.frame)){state.page='camera'}else if(state.page==='select'&&state.photos.length===M.CAPTURE_COUNT&&state.selected.length===needed()){state.page='edit';state.activeAdjust=0}else return;render()}
function zoomPhoto(i){const p=state.photos[i],sid=state.sessionId;R.img(p.blob).then(im=>{if(state.page!=='select'||state.sessionId!==sid)return;const d=document.createElement('dialog');d.style.cssText='max-width:95vw;max-height:90vh;border:0;border-radius:15px;padding:12px;background:white';const c=R.canvas(im.width,im.height);c.getContext('2d').drawImage(im,0,0);c.style.cssText='max-width:85vw;max-height:75vh;object-fit:contain;display:block';d.append(c);const b=document.createElement('button');b.textContent='닫기';b.className='secondary';b.onclick=()=>d.close();d.append(b);d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal()}).catch(e=>toast(e.message))}
root.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action]');if(!b||b.disabled)return;const a=b.dataset.action,id=b.dataset.id;resetIdle();if(state.page==='admin'&&!['reset'].includes(a)){window.A?.action(a,b,e);return}
 switch(a){
 case 'start':state.sessionLogged=null;start(false);break;case 'demo':state.sessionLogged=null;start(true);break;
 case 'fullscreen':try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('iPad Safari에서 홈 화면에 추가해 사용할 수 있습니다.')}catch{toast('전체 화면을 지원하지 않습니다.')}break;
 case 'admin':await window.A?.enter();break;case 'reset':reset(true);break;case 'done':reset();break;
 case 'paper':state.paper=id;state.layout=availableLayouts()[0];state.frame=null;frameCategory='전체';render();break;
 case 'layout':state.layout=M.L.find(l=>l.id===id);state.frame=null;frameCategory='전체';render();break;
 case 'frameCategory':frameCategory=id;render();break;
 case 'frame':state.frame=M.clone(activeFrames().find(f=>f.id===id));render();break;
 case 'next':next();break;case 'back':back();break;case 'reconnect':connectCamera();break;
 case 'capture':capture();break;case 'cancelCapture':stopCamera();if(state.retake==null){state.photos.forEach(photoCleanup);state.photos=[];state.selected=[]}cameraPage();resetIdle();break;
 case 'pick':{const i=+id,pos=state.selected.indexOf(i);if(pos>=0)state.selected.splice(pos,1);else if(Number.isInteger(i)&&state.photos[i]&&state.photos.length===M.CAPTURE_COUNT&&state.selected.length<needed())state.selected.push(i);else return toast('필요한 사진 수를 선택했습니다. 먼저 선택을 취소하세요.');render();break}
 case 'up':case 'down':{let i=+id,j=i+(a==='up'?-1:1);if(j>=0&&j<state.selected.length)[state.selected[i],state.selected[j]]=[state.selected[j],state.selected[i]];render();break}
 case 'zoomPhoto':zoomPhoto(+id);break;
 case 'retake':if(!C.showRetake||state.photos.length!==M.CAPTURE_COUNT)return;state.retake=+id;state.page='camera';render();break;
 case 'retakeAll':if(confirm('전체 사진을 삭제하고 다시 촬영할까요?')){state.photos.forEach(photoCleanup);state.photos=[];state.selected=[];state.page='camera';render()}break;
 case 'quickFilter':{if(!M.filters[id]||!(id==='original'?(C.showPreset||C.showCartoon):(id in M.cartoonNames?C.showCartoon:C.showPreset)))return;const targets=state.globalAdjust?selectedPhotos():[selectedPhotos()[state.activeAdjust]];targets.filter(Boolean).forEach(p=>p.adjust.filter=id);editPage();break}
 case 'zero':{if(!C.showManual)return;const targets=state.globalAdjust?selectedPhotos():[selectedPhotos()[state.activeAdjust]];targets.filter(Boolean).forEach(p=>{const {zoom,x,y,rotate}=p.adjust;p.adjust={...M.zero(),zoom,x,y,rotate}});editPage();break}
 case 'rotate':{if(!C.showCrop)return;let p=selectedPhotos()[state.activeAdjust];p.adjust.rotate=(p.adjust.rotate+90)%360;updatePreview();break}
 case 'decorate':enterDecor();break;
 case 'stickerCategory':if(decorOpen()){state.decorCategory=id;renderStickerPicker()}break;
 case 'stickerAdd':if(decorOpen())addSticker(id);break;
 case 'stickerDelete':if(decorOpen()){state.stickers=state.stickers.filter(x=>x.id!==state.decorSelected);state.decorSelected=null;drawStickers()}break;
 case 'stickerClear':if(decorOpen()){state.stickers=[];state.decorSelected=null;drawStickers()}break;
 case 'finish':finish();break;
 case 'qr':shareQR();break;
 case 'savePng':downloadResult('png');break;case 'saveJpg':downloadResult('jpg');break;case 'saveStrips':downloadResult('strips');break;case 'saveOriginals':downloadResult('original');break;
 case 'print':printResult();break;case 'extraPrint':if(await window.A?.authorize())printResult(true);break;
 }
});
root.addEventListener('input',e=>{
 if(state.page==='admin'){window.A?.input(e);return}
 const id=e.target.id,v=e.target.type==='checkbox'?e.target.checked:e.target.value;
 if(state.page==='camera'){
 if(state.running)return;
 const map={camMirror:'mirror',camZoom:'zoom',camBright:'bright',camContrast:'contrast',camSaturation:'saturation'};if(map[id]){C[map[id]]=id==='camMirror'?v:+v;camStyle();M.saveConfig()}
 }
 if(state.page==='decorate'&&decorOpen()&&['stickerSize','stickerRotation'].includes(id)){const sticker=state.stickers.find(x=>x.id===state.decorSelected);if(sticker){sticker[id==='stickerSize'?'size':'rotation']=+v;updateStickerPositions()}return}
 if(state.page==='edit'){
 const a=selectedPhotos()[state.activeAdjust]?.adjust;if(!a)return;
 if(C.showManual&&['brightness','contrast','saturation','warmth','exposure','sharpness'].includes(id)){(state.globalAdjust?selectedPhotos():[selectedPhotos()[state.activeAdjust]]).forEach(p=>p.adjust[id]=id==='filter'?v:+v);let label=$('#val-'+id);if(label)label.textContent=v;updatePreview()}
 else if(C.showCrop&&['zoom','x','y'].includes(id)){a[id]=+v;updatePreview()}
 else {const map={frameBg:'bg',frameBorder:'border',frameBW:'borderWidth',frameRadius:'radius',frameGap:'gap',frameMargin:'margin',frameLabel:'label',frameText:'text',frameFont:'fontSize',frameDate:'showDate',frameCut:'cutLine'};if(C.showDecor&&map[id]){if(id==='frameBg'){delete state.frame.art;state.frame.background=''}state.frame[map[id]]=['frameBW','frameRadius','frameGap','frameMargin','frameFont'].includes(id)?+v:v;updatePreview()}}
 }
});
root.addEventListener('change',e=>{if(state.page==='admin'){window.A?.change(e);return}let id=e.target.id;
 if(state.page==='camera'&&!state.running){if(id==='camFacing'){C.facing=e.target.value;C.cameraId='';M.saveConfig();connectCamera()}if(id==='camDevice'){C.cameraId=e.target.value;M.saveConfig();connectCamera()}}
 if(state.page==='edit'){if((C.showPreset||C.showManual||C.showCartoon)&&id==='editTarget'){state.globalAdjust=e.target.value==='all';if(!state.globalAdjust)state.activeAdjust=+e.target.value;editPage()}if(C.showCrop&&id==='cropTarget'){state.activeAdjust=+e.target.value;editPage()}}
});
['pointerdown','keydown','touchstart'].forEach(x=>document.addEventListener(x,resetIdle,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.page==='camera'&&!state.isDemo){stopCamera();state.cameraError='화면 전환으로 카메라가 중단되었습니다.'}else if(!document.hidden&&state.page==='camera'&&state.cameraError){state.cameraError='';cameraPage();toast('촬영이 중단되어 다시 연결합니다.')}});
window.addEventListener('pagehide',()=>{stopDecorTimer();stopCamera();state.photos.forEach(photoCleanup);clearFinal()});
window.B={state,root,$,toast,btn,field,select,slider,num,input,check,render,reset,brand,resetIdle,prepPrint,connectCamera};
M.init().then(()=>{render();if(!M.storageReady)console.warn('IndexedDB를 사용할 수 없습니다. 사용자 프레임 저장이 제한됩니다.')});
})();
