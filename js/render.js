'use strict';
(() => {
const {P,clamp,filters}=M;
function size(layout){const p=P[layout.paper],land=layout.orientation==='landscape';return {width:p.px[land?1:0],height:p.px[land?0:1],mmW:p.mm[land?1:0],mmH:p.mm[land?0:1]}}
function slots(layout,frame){
 if(frame.elements&&frame.paper===layout.paper&&(!frame.orientation||frame.orientation===layout.orientation))return frame.elements.filter(e=>e.type==='photo').map((e,i)=>({...e,index:e.index??i}));
 const {mmW,mmH}=size(layout),f=frame,margin=clamp(+f.margin||4,P[layout.paper].safe,12),gap=clamp(+f.gap||2,0.4,7),safe=margin/mmW,top=Math.max(margin/mmH,clamp(+f.topPct||0,0,.18)),footer=clamp(+f.footerPct||(layout.kind==='pola'?0.22:layout.kind==='event'?0.20:layout.paper==='KC'?0.105:0.095),.07,.28);
 const out=[],gX=gap/mmW,gY=gap/mmH,h=(1-top-footer-(layout.rows-1)*gY)/layout.rows;
 if(['duplicate','strips'].includes(layout.kind)){
  const w=.5-2*safe;
  for(let col=0;col<2;col++)for(let row=0;row<4;row++)out.push({type:'photo',x:col*.5+safe,y:top+row*(h+gY),w,h,index:layout.kind==='duplicate'?row:col*4+row,rotation:0});
 }else{
 const w=(1-2*safe-(layout.cols-1)*gX)/layout.cols;
 for(let row=0;row<layout.rows;row++)for(let col=0;col<layout.cols;col++)out.push({type:'photo',x:safe+col*(w+gX),y:top+row*(h+gY),w,h,index:row*layout.cols+col,rotation:0});
 }return out;
}
function needed(layout,frame){return frame?.elements&&frame.paper===layout.paper&&(!frame.orientation||frame.orientation===layout.orientation)?Math.max(1,...slots(layout,frame).map(e=>(e.index||0)+1)):layout.count}
function isFourFrame(layout,frame){
 if(!layout||!frame||layout.count!==M.SELECT_COUNT||(frame.allowedKind&&frame.allowedKind!==layout.kind))return false;
 const indices=new Set(slots(layout,frame).map(s=>s.index));
 return indices.size===M.SELECT_COUNT&&[0,1,2,3].every(i=>indices.has(i));
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function img(src){return new Promise((res,rej)=>{if(!src)return res(null);const i=new Image();let revoke=false;if(src instanceof Blob){src=URL.createObjectURL(src);revoke=true}i.onload=()=>{if(revoke)URL.revokeObjectURL(src);res(i)};i.onerror=()=>{if(revoke)URL.revokeObjectURL(src);rej(Error('이미지 디코딩 실패'))};i.src=src})}
function rounded(ctx,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function crop(ctx,source,w,h,adj){
 const iw=source.videoWidth||source.naturalWidth||source.width,ih=source.videoHeight||source.naturalHeight||source.height;
 if(!iw||!ih)return;
 const rot=(+adj.rotate||0)%360,sw=rot%180?ih:iw,sh=rot%180?iw:ih;
 let s=Math.max(w/sw,h/sh)*clamp(+adj.zoom||1,1,3),dw=sw*s,dh=sh*s;
 const ox=clamp(+adj.x||0,-100,100)/100*(dw-w)/2,oy=clamp(+adj.y||0,-100,100)/100*(dh-h)/2;
 ctx.save();ctx.translate(w/2+ox,h/2+oy);ctx.rotate(rot*Math.PI/180);ctx.drawImage(source,-iw*s/2,-ih*s/2,iw*s,ih*s);ctx.restore();
}
function adjust(c,adj){
 const a=filters[adj.filter]||filters.original,vals=['brightness','contrast','saturation','warmth','exposure','sharpness'].map((k,i)=>clamp((+adj[k]||0)+a[i],-100,100));
 const mode=window.MOMENT_CARTOON?.modes[adj.filter]?adj.filter:null;if(vals.every(x=>!x)&&!mode)return;
 const [b,ct,sa,wa,ex,sh]=vals,ctx=c.getContext('2d',{willReadFrequently:true}),im=ctx.getImageData(0,0,c.width,c.height),d=im.data;
 const contrast=(259*(ct+255))/(255*(259-ct)),saturation=1+sa/100,exposure=Math.pow(2,ex/80),brightness=b*1.8;
 for(let i=0;i<d.length;i+=4){
 let r=d[i],g=d[i+1],bl=d[i+2],gray=.2126*r+.7152*g+.0722*bl;
 r=(gray+(r-gray)*saturation)*exposure+brightness+wa*.7;
 g=(gray+(g-gray)*saturation)*exposure+brightness+wa*.08;
 bl=(gray+(bl-gray)*saturation)*exposure+brightness-wa*.7;
 d[i]=contrast*(r-128)+128;d[i+1]=contrast*(g-128)+128;d[i+2]=contrast*(bl-128)+128;
 }
 if(sh>0){const copy=new Uint8ClampedArray(d),stride=c.width*4,k=sh/180;
 for(let y=1;y<c.height-1;y++)for(let x=1;x<c.width-1;x++){const i=(y*c.width+x)*4;for(let ch=0;ch<3;ch++){let j=i+ch;d[j]=copy[j]*(1+4*k)-k*(copy[j-4]+copy[j+4]+copy[j-stride]+copy[j+stride])}}
 }if(mode)window.MOMENT_CARTOON.pixels(d,c.width,c.height,mode);ctx.putImageData(im,0,0);
}
function demo(w,h,index=0){const c=canvas(w,h),ctx=c.getContext('2d'),colors=[['#588a8b','#d5e4b6'],['#926ba7','#ffbcb0'],['#d89a69','#dce8df'],['#566c9b','#b1cbe0'],['#5b8f68','#f7d88e'],['#b77d9d','#e6d1c3']][index%6],g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.fillStyle='#ffffff40';ctx.beginPath();ctx.arc(w*.72,h*.32,w*.23,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffffffbb';ctx.font='bold '+Math.max(14,w*.12)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('DEMO '+(index+1),w/2,h/2);return c}
async function demoPhoto(w,h,index=0){
 const src=window.MOMENT_DEMO_PHOTOS?.[index%6];
 if(!src)return demo(w,h,index);
 try{const c=canvas(w,h);crop(c.getContext('2d'),await img(src),w,h,{zoom:1});return c}catch{return demo(w,h,index)}
}
const demoCache=new Map();
async function demoSource(index){if(!demoCache.has(index))demoCache.set(index,img(window.MOMENT_DEMO_PHOTOS?.[index%6]).catch(()=>null));return demoCache.get(index)}
function decor(ctx,f,w,h,mmW,mmH){if(f.decor==='simple')return;ctx.save();ctx.globalAlpha=.43;ctx.fillStyle=f.text||'#fff';ctx.strokeStyle=f.text||'#fff';const n=24,unit=Math.min(w,h)*.014;for(let i=0;i<n;i++){const pos=(i*0.61803398875)%1,side=i%4,x=side===0?unit*1.3:side===1?w-unit*1.3:pos*w,y=side===2?unit*1.3:side===3?h-unit*1.3:pos*h;ctx.save();ctx.translate(x,y);ctx.rotate(i*0.67);
 if(f.decor==='dots'||f.decor==='petals'){ctx.beginPath();ctx.ellipse(0,0,unit*.45,unit*.85,0,0,Math.PI*2);ctx.fill()}
 else if(f.decor==='stars'||f.decor==='confetti'){ctx.fillRect(-unit*.15,-unit*.8,unit*.3,unit*1.6);ctx.fillRect(-unit*.8,-unit*.15,unit*1.6,unit*.3)}
 else if(f.decor==='hearts'){ctx.font=unit*1.8+'px sans-serif';ctx.fillText('♥',-unit/2,unit/2)}
 else if(f.decor==='film'){ctx.fillRect(-unit*.6,-unit*.55,unit*1.2,unit*1.1)}
 else{ctx.fillRect(-unit,-unit*.12,2*unit,unit*.24)}ctx.restore()}ctx.restore()}
const fitText=(ctx,text,maxWidth)=>{if(!text)return;let s=String(text);while(s.length>1&&ctx.measureText(s).width>maxWidth)s=s.slice(0,-1);return s===text?s:s.slice(0,-1)+'…'};
let fontReady=null;
function loadFrameFonts(){
 if(!document.fonts?.load)return Promise.resolve();
 if(!fontReady)fontReady=Promise.allSettled(['bold 20px "Moment Jost"','italic 20px "Moment Playfair"','bold 20px "Moment Caveat"','20px "Moment Mono"'].map(x=>document.fonts.load(x)));
 return fontReady;
}
async function render(out,layout,frame,photos=[],opts={}){
 if(frame.dynamicText)await loadFrameFonts();
 const {width,height,mmW,mmH}=size(layout),scale=opts.scale||1;out.width=Math.max(1,Math.round(width*scale));out.height=Math.max(1,Math.round(height*scale));
 const w=out.width,h=out.height,ctx=out.getContext('2d');ctx.fillStyle=frame.bg||'#fff';ctx.fillRect(0,0,w,h);
 if(frame.background&&M.validImg(frame.background)){try{const im=await img(frame.background);if(frame.artVariant==='STRIP'){const half=Math.floor(w/2);ctx.drawImage(im,0,0,half,h);ctx.drawImage(im,half,0,w-half,h)}else crop(ctx,im,w,h,{zoom:1})}catch{}}
 else if(frame.art){try{const src=M.artImage(frame,layout,scale<=.20);if(src){const im=await img(src);if(M.artKey(layout,frame)==='STRIP'){const split=Math.floor(w/2);ctx.drawImage(im,0,0,split,h);ctx.drawImage(im,split,0,w-split,h)}else ctx.drawImage(im,0,0,w,h)}}catch(e){console.warn('프레임 아트 렌더링 실패',e)}}
 decor(ctx,frame,w,h,mmW,mmH);
 const custom=frame.elements&&frame.paper===layout.paper&&(!frame.orientation||frame.orientation===layout.orientation);
 const arr=custom?frame.elements:slots(layout,frame);
 const photoSlots=arr.filter(e=>e.type==='photo');const sources=new Map();
 let photoCursor=0;
 for(const el of arr){
 const x=el.x*w,y=el.y*h,ew=Math.max(1,el.w*w),eh=Math.max(1,el.h*h);
 ctx.save();ctx.translate(x+ew/2,y+eh/2);ctx.rotate((+el.rotation||0)*Math.PI/180);ctx.translate(-ew/2,-eh/2);
 if(el.type==='photo'){
 const index=el.index??photoCursor;photoCursor++;
 const photo=photos[index],radius=clamp(+frame.radius||0,0,10)*w/mmW;
 rounded(ctx,0,0,ew,eh,radius);ctx.save();ctx.clip();
 if(photo){try{if(!sources.has(index))sources.set(index,await img(photo.blob||photo.src));const im=sources.get(index),tmp=canvas(Math.max(1,Math.round(ew)),Math.max(1,Math.round(eh)));crop(tmp.getContext('2d'),im,tmp.width,tmp.height,photo.adjust||M.zero());adjust(tmp,photo.adjust||M.zero());ctx.drawImage(tmp,0,0,ew,eh);tmp.width=tmp.height=1}catch(e){ctx.fillStyle='#cbd1cd';ctx.fillRect(0,0,ew,eh)}}else if(opts.demo){const sample=await demoSource(index);if(sample){crop(ctx,sample,ew,eh,{zoom:1})}else ctx.drawImage(demo(Math.round(ew),Math.round(eh),index),0,0,ew,eh)}else{ctx.fillStyle='#d9e0dc';ctx.fillRect(0,0,ew,eh);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#657970';ctx.font='bold '+Math.max(10,Math.min(ew,eh)*.26)+'px sans-serif';ctx.fillText(index+1,ew/2,eh/2)}
 ctx.restore();const bw=clamp(+frame.borderWidth||0,0,4)*w/mmW;if(bw){rounded(ctx,bw/2,bw/2,Math.max(1,ew-bw),Math.max(1,eh-bw),radius);ctx.strokeStyle=frame.border||'#fff';ctx.lineWidth=bw;ctx.stroke()}
 }else if(el.type==='text'){ctx.fillStyle=el.color||frame.text||'#333';ctx.font='bold '+Math.max(7,Math.min(eh*.8,(el.fontSize||5)*w/mmW))+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(fitText(ctx,String(el.text||'').replaceAll('{행사}',opts.event?.name||'').replaceAll('{학교}',opts.event?.school||'').replaceAll('{날짜}',M.dateString()),ew),ew/2,eh/2)}
 else if(el.type==='shape'){ctx.fillStyle=el.color||frame.text;ctx.globalAlpha=clamp(el.opacity??.8,0,1);if(el.shape==='circle'){ctx.beginPath();ctx.ellipse(ew/2,eh/2,ew/2,eh/2,0,0,Math.PI*2);ctx.fill()}else if(el.shape==='star'){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=eh+'px sans-serif';ctx.fillText('★',ew/2,eh/2)}else{rounded(ctx,0,0,ew,eh,Math.min(ew,eh)*.12);ctx.fill()}}
 else if(el.type==='logo'||el.type==='image'){const s=el.src||(el.type==='logo'?opts.event?.logo:null);if(M.validImg(s)){try{let im=await img(s),r=Math.min(ew/im.width,eh/im.height);ctx.drawImage(im,(ew-im.width*r)/2,(eh-im.height*r)/2,im.width*r,im.height*r)}catch{}}}
 ctx.restore();
 }
 if(frame.dynamicText){
  const split=['duplicate','strips'].includes(layout.kind)||frame.artVariant==='STRIP',cols=split?2:1,cw=w/cols,u=Math.min(cw,h),fontMap={serif:'italic "Moment Playfair", Georgia, serif',bold:'bold "Moment Jost", Arial, sans-serif',mono:'"Moment Mono", "Courier New", monospace',script:'bold "Moment Caveat", cursive',sans:'Arial, sans-serif'};
  const words={title:frame.title||'',kicker:frame.kicker||''};
  function smart(text,cx,y,base,font,color,max){
   if(!text)return;let size=base;ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
   const spec=font.startsWith('italic ')?['italic ',font.slice(7)]:font.startsWith('bold ')?['bold ',font.slice(5)]:['',font];
   const set=()=>ctx.font=spec[0]+Math.max(4,size)+'px '+spec[1];set();while(ctx.measureText(text).width>max&&size>5){size*=.94;set()}
   ctx.fillText(fitText(ctx,text,max),cx,y);
  }
  for(let i=0;i<cols;i++){
   const cx=cw*(i+.5);
   if(frame.coverOriginal){
    // Previous rasterized titles are intentionally replaced by a clean matching band.
    ctx.fillStyle=frame.bg||'#fff';ctx.fillRect(i*cw+cw*.045,h*.015,cw*.91,h*.052);ctx.fillRect(i*cw+cw*.035,h*.834,cw*.93,h*.097);
   }
   smart(words.kicker,cx,h*.039,Math.min(u*.025,h*.033),'Arial, sans-serif',frame.kickerColor||frame.text||'#222',cw*.84);
   const font=fontMap[frame.titleFont]||fontMap.bold,scale=clamp(+frame.titleScale||100,60,140)/100;
   smart(words.title,cx,h*.884,Math.min(u*.099*scale,h*.07),font,frame.titleColor||frame.text||'#222',cw*.84);
  }
 }
 if(!custom){
 const label=frame.label||opts.event?.name||'MOMENT',date=frame.showDate?M.dateString():'',school=opts.event?.school||'',split=['duplicate','strips'].includes(layout.kind),cols=split?2:1;
 for(let i=0;i<cols;i++){const cw=w/cols,cx=cw*(i+.5),fs=clamp(+frame.fontSize||4,2,8)*w/mmW;ctx.fillStyle=frame.text||'#24312b';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.min(fs,cw*.10)+'px sans-serif';ctx.fillText(fitText(ctx,label,cw*.83),cx,h*(layout.kind==='pola'?.85:.937));ctx.font=Math.min(fs*.61,cw*.064)+'px sans-serif';ctx.fillText(fitText(ctx,[school,date].filter(Boolean).join(' · '),cw*.84),cx,h*(layout.kind==='pola'?.91:.968));
 if(opts.event?.logo&&M.validImg(opts.event.logo)&&!split&&layout.kind!=='pola'){try{const im=await img(opts.event.logo),lim=h*.045,r=Math.min(lim/im.height,w*.12/im.width);ctx.drawImage(im,w*.06,h*.928,im.width*r,im.height*r)}catch{}}
 }
 if(frame.cutLine&&split){ctx.strokeStyle=frame.text||'#888';ctx.globalAlpha=.55;ctx.setLineDash([w*.009,w*.009]);ctx.lineWidth=Math.max(1,w*.0015);ctx.beginPath();ctx.moveTo(w/2,0);ctx.lineTo(w/2,h);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1}
 }
 if(frame.overlay&&M.validImg(frame.overlay)){try{ctx.drawImage(await img(frame.overlay),0,0,w,h)}catch{}}
 if(opts.stickers?.length){for(const sticker of opts.stickers){const asset=M.stickerAsset(sticker.assetId);if(!asset)continue;const image=await img(asset.src);for(const pos of stickerPlacement(layout,w,h,sticker)){ctx.save();ctx.beginPath();ctx.rect(pos.half*pos.cw,0,pos.cw,h);ctx.clip();ctx.translate(pos.x,pos.y);ctx.rotate(pos.rad);const ratio=Math.min(pos.side/image.width,pos.side/image.height),iw=image.width*ratio,ih=image.height*ratio;ctx.drawImage(image,-iw/2,-ih/2,iw,ih);ctx.restore()}}}
 if(opts.selection!=null&&arr[opts.selection]){const e=arr[opts.selection];ctx.strokeStyle='#19aaff';ctx.lineWidth=Math.max(2,w*.005);ctx.setLineDash([8,5]);ctx.strokeRect(e.x*w,e.y*h,e.w*w,e.h*h);ctx.setLineDash([])}
 return out;
}
function stickerPlacement(layout,w,h,sticker){const halves=layout.kind==='duplicate'?2:1,cw=w/halves,unit=Math.min(cw,h),side=clamp(+sticker.size||.22,.08,.48)*unit,rad=(+sticker.rotation||0)*Math.PI/180;return Array.from({length:halves},(_,i)=>({x:i*cw+clamp(+sticker.x||0,0,1)*cw,y:clamp(+sticker.y||0,0,1)*h,side,rad,half:i,cw}));}
function toBlob(c,type='image/png',quality=.96){return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('이미지 생성 실패')),type,quality))}
function crc(buf){let c=0xffffffff;for(const x of buf){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
async function dpiBlob(c,type='image/png'){
 const blob=await toBlob(c,type,.96),u=new Uint8Array(await blob.arrayBuffer()),dv=new DataView(u.buffer);
 if(type==='image/png'&&u[0]===137){const chunk=new Uint8Array(21),v=new DataView(chunk.buffer);v.setUint32(0,9);chunk.set([112,72,89,115],4);v.setUint32(8,11811);v.setUint32(12,11811);chunk[16]=1;v.setUint32(17,crc(chunk.subarray(4,17)));
 const parts=[u.subarray(0,33),chunk];let p=33;while(p+12<=u.length){let len=dv.getUint32(p),end=p+12+len;if(end>u.length)break;if(String.fromCharCode(...u.subarray(p+4,p+8))!=='pHYs')parts.push(u.subarray(p,end));p=end}return new Blob(parts,{type})}
 if(type==='image/jpeg'){let found=false;for(let i=2;i+16<u.length;i++){if(u[i]===255&&u[i+1]===224&&String.fromCharCode(...u.subarray(i+4,i+9))==='JFIF\u0000'){u[i+11]=1;dv.setUint16(i+12,300);dv.setUint16(i+14,300);found=true;break}if(u[i]===255&&u[i+1]===218)break}if(!found&&u[0]===255&&u[1]===216){const jfif=new Uint8Array([255,224,0,16,74,70,73,70,0,1,2,1,1,44,1,44,0,0]);return new Blob([u.subarray(0,2),jfif,u.subarray(2)],{type})}return new Blob([u],{type})}
 return blob
}
window.R={size,slots,needed,isFourFrame,canvas,img,crop,adjust,stickerPlacement,demo,demoPhoto,render,toBlob,dpiBlob};
})();
