'use strict';
// Local, deterministic image stylization. No network, AI model, face detection or original-photo mutation.
window.MOMENT_CARTOON=(()=>{
 const modes={cartoon:{steps:12,sat:1.16,light:3,threshold:29,edge:.70,smooth:38},webtoon:{steps:11,sat:.91,light:15,threshold:35,edge:.58,smooth:42},comic:{steps:8,sat:1.45,light:7,threshold:24,edge:.88,smooth:47},sketch:{steps:12,sat:0,light:0,threshold:19,edge:.91,smooth:32}};
 const clamp=(v,a=0,b=255)=>Math.max(a,Math.min(b,v));
 function pixels(data,w,h,mode){
  const p=modes[mode];if(!p||w<3||h<3||data.length!==w*h*4)return data;
  const n=w*h,src=new Uint8ClampedArray(data),luma=new Uint8Array(n),smooth=new Uint8ClampedArray(n*3),sl=new Uint8Array(n),r=Math.max(1,Math.round(Math.min(w,h)/170));
  for(let i=0,j=0;i<n;i++,j+=4)luma[i]=.299*src[j]+.587*src[j+1]+.114*src[j+2];
  // Edge-aware 9-tap smoothing reduces skin/background noise while preserving facial features.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,j=i*4,l=luma[i];let rr=src[j]*3,gg=src[j+1]*3,bb=src[j+2]*3,k=3;
   for(let dy=-r;dy<=r;dy+=r)for(let dx=-r;dx<=r;dx+=r){if(!dx&&!dy)continue;const z=clamp(y+dy,0,h-1)*w+clamp(x+dx,0,w-1),q=z*4,delta=Math.abs(luma[z]-l),weight=delta<p.smooth?1-delta/p.smooth:0;rr+=src[q]*weight;gg+=src[q+1]*weight;bb+=src[q+2]*weight;k+=weight;}
   const z=i*3;smooth[z]=rr/k;smooth[z+1]=gg/k;smooth[z+2]=bb/k;sl[i]=.299*smooth[z]+.587*smooth[z+1]+.114*smooth[z+2];
  }
  const step=255/p.steps;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,j=i*4,z=i*3,L=sl[i],xm=Math.max(0,x-1),xp=Math.min(w-1,x+1),ym=Math.max(0,y-1),yp=Math.min(h-1,y+1);
   const a=sl[ym*w+xm],b=sl[ym*w+x],c=sl[ym*w+xp],d=sl[y*w+xm],f=sl[y*w+xp],g=sl[yp*w+xm],q=sl[yp*w+x],t=sl[yp*w+xp];
   const edge=(Math.abs(c+2*f+t-a-2*d-g)+Math.abs(g+2*q+t-a-2*b-c))/8;
   const ink=clamp((edge-p.threshold*.68)/(p.threshold*1.6),0,1)*p.edge;
   if(mode==='sketch'){
    let paper=clamp(242-(255-L)*.31);if(L<105&&((x+y)%Math.max(3,r*4)===0))paper-=16;
    let v=paper*(1-ink)+32*ink;data[j]=data[j+1]=data[j+2]=v;
   }else{
    for(let ch=0;ch<3;ch++){let v=clamp(L+(smooth[z+ch]-L)*p.sat+p.light);const poster=Math.round(v/step)*step;v=.35*v+.65*poster;if(mode==='comic'&&L<105&&x%Math.max(3,r*4)===0&&y%Math.max(3,r*4)===0)v-=20;data[j+ch]=clamp(v*(1-ink)+(ch===2?44:31)*ink);}
   }
  }
  return data;
 }
 return {modes,pixels};
})();
