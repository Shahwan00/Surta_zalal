const key='surta-zalal-v1'
const paths=['./','./index.html','./app.js','./icon.svg','./demo.jpg','./app.webmanifest','./icon192.png','./icon512.png'].map(p=>new URL(p,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(paths))))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&paths.includes(e.request.url))
 e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(e.request))))
})
