/* Permet de rouvrir l'application sans réseau. Les données, elles, sont gérées par Firebase. */
var V="panier-v1",FILES=["./","index.html","admin.html","base.css","eval.css","admin.css","core.js","eval.js","admin.js","store.js","config.js","vendor/lib.js","img/logo.png","img/icone-192.png","manifest.webmanifest","fonts/barlow-latin-400-normal.woff2","fonts/barlow-latin-500-normal.woff2","fonts/barlow-latin-600-normal.woff2","fonts/barlow-condensed-latin-600-normal.woff2","fonts/barlow-condensed-latin-700-normal.woff2"];
self.addEventListener("install",function(e){self.skipWaiting();e.waitUntil(caches.open(V).then(function(c){return c.addAll(FILES)}))});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x.indexOf("panier-")===0&&x!==V}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  var old=caches.match(e.request,{ignoreSearch:true});
  var net=fetch(e.request).then(function(r){if(r.ok){var c=r.clone();caches.open(V).then(function(x){x.put(e.request,c)})}return r});
  var slow=new Promise(function(ok){setTimeout(ok,3000)}).then(function(){return old}).then(function(r){return r||net});
  e.respondWith(Promise.race([net,slow]).catch(function(){return old.then(function(r){return r||Response.error()})}));
});
