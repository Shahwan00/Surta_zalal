const $=id=>document.getElementById(id)
let photo,scale=2,width,height,queued,version=0,request=0
const sliders=['الوضوح','تقليل التشويش','التباين','الإضاءة'].map((title,i)=>{
 const label=document.createElement('label')
 label.innerHTML='<span class="row">'+title+'<output></output></span><input type="range" min="'+(i<2?0:-50)+'" value="'+[55,18,12,4][i]+'" aria-label="'+title+'">'
 $('controls').append(label)
 const input=label.lastChild
 input.oninput=refresh
 return input
})
function compare(){$('stage').style.setProperty('--pos',$('split').value+'%')}
$('split').oninput=compare
$('help').onclick=()=>$('dialog').showModal()
$('open').onclick=()=>$('file').click()
$('file').onchange=e=>{
 const file=e.target.files[0]
 if(file)load(URL.createObjectURL(file),file.name)
 e.target.value=''
}
async function load(url,name){
 const id=++request,img=new Image()
 try{
  img.src=url
  await img.decode()
  if(id!==request)return
  photo=img
  $('name').textContent=name.slice(0,32)
  reset()
 }catch{$('msg').textContent='تعذّر فتح الصورة. جرّب ملف JPEG أو PNG.'}
 finally{if(url.startsWith('blob:'))URL.revokeObjectURL(url)}
}
const sizes=[...$('sizes').children]
sizes.forEach((b,i)=>b.onclick=()=>{scale=2**i;refresh()})
function reset(){
 sliders.forEach(s=>s.value=s.defaultValue)
 scale=2;$('split').value=45;compare();refresh()
}
$('reset').onclick=reset
function fit(){
 if(!photo)return
 const ratio=photo.naturalWidth/photo.naturalHeight
 const w=Math.min($('frame').clientWidth,ratio*(innerWidth<=780?innerHeight*.44:520))
 $('stage').style.width=w+'px'
 $('stage').style.height=w/ratio+'px'
}
addEventListener('resize',fit)
function draw(canvas,w,h){
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.imageSmoothingQuality='high'
 c.drawImage(photo,0,0,w,h)
 return c
}
// Edge-aware smoothing and unsharp masking. Read neighboring pixels from the unchanged source.
function enhance(c,w,h){
 const [sharp,noise,contrast,light]=sliders.map(s=>+s.value/100)
 const frame=c.getImageData(0,0,w,h),src=frame.data,dst=c.createImageData(w,h),out=dst.data
 const stride=w*4
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=y*stride+x*4,l=x?p-4:p,r=x<w-1?p+4:p,t=y?p-stride:p,b=y<h-1?p+stride:p
  for(let k=0;k<3;k++){
   const v=src[p+k],detail=v-(src[l+k]+src[r+k]+src[t+k]+src[b+k])*.25
   const edge=Math.min(1,Math.abs(detail)/18)
   const change=detail*(sharp*1.7*edge-noise*(1-edge))
   out[p+k]=(v+Math.max(-32,Math.min(32,change))-128)*(1+contrast)+128+light*155
  }
  out[p+3]=src[p+3]
 }
 c.putImageData(dst,0,0)
}
function refresh(){
 version++
 sliders.forEach(s=>s.previousSibling.lastChild.value=s.value)
 if(!photo)return
 sizes.forEach((b,i)=>b.setAttribute('aria-pressed',scale===2**i))
 const w=photo.naturalWidth,h=photo.naturalHeight
 const f=Math.min(scale,Math.sqrt(12000000/(w*h)),8192/Math.max(w,h))
 width=Math.max(1,Math.floor(w*f));height=Math.max(1,Math.floor(h*f))
 $('dims').value=width+' × '+height+' px'
 $('msg').textContent=f<scale?'تم خفض الأبعاد لتناسب ذاكرة المتصفح. راجع أبعاد الحفظ.':''
 fit()
 cancelAnimationFrame(queued)
 queued=requestAnimationFrame(()=>{
  const ratio=Math.min(1,1150/Math.max(width,height))
  const a=Math.max(1,Math.round(width*ratio)),b=Math.max(1,Math.round(height*ratio))
  draw($('before'),a,b)
  enhance(draw($('after'),a,b),a,b)
  $('save').disabled=false
 })
}
async function save(share){
 const button=$(share?'share':'save'),old=button.textContent
 const canvas=document.createElement('canvas'),stamp=version
 try{
  $('share').disabled=$('save').disabled=true;button.textContent='جارٍ التجهيز…'
  const jpg=$('format').value==='JPEG',type=jpg?'image/jpeg':'image/png'
  const c=draw(canvas,width,height)
  enhance(c,width,height)
  if(jpg){c.globalCompositeOperation='destination-over';c.fillStyle='white';c.fillRect(0,0,width,height)}
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,type,.95))
  if(stamp!==version)return
  if(!blob)throw Error()
  const file=new File([blob],'Surta_zalal-'+Date.now()+(jpg?'.jpg':'.png'),{type})
  if(share)await navigator.share({files:[file]})
  else{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob);a.download=file.name;document.body.append(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }
 }catch(e){if(e.name!=='AbortError')$('msg').textContent=share?'تعذرت المشاركة. استخدم حفظ الصورة.':'تعذّر حفظ الصورة. جرّب حجمًا أصغر.'}
 finally{canvas.width=canvas.height=1;button.textContent=old;$('share').disabled=$('save').disabled=false}
}
$('save').onclick=()=>save(false)
if(navigator.canShare?.({files:[new File(['x'],'image.png',{type:'image/png'})]})){
 $('share').hidden=false;$('share').onclick=()=>save(true)
}
refresh();load('demo.jpg','صورة تجريبية')
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
