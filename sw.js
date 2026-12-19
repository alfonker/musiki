/* Service worker for My Very Own Self's Music Thing Machine.
   Page: network first with a 3 s limit (a new index.html shows up at once on a good connection; on a slow or dead one the saved copy is used and refreshed in the background).
   Sound samples, the MP3 encoder and fonts: cache first, saved the first time they are fetched. Only complete (non-opaque) answers are saved.
   Cache names start with "alf-"; activation deletes only this app's old caches, never another site's on the same host. */
var PAGE="alf-page-v4",SOUNDS="alf-sounds-v1",OWN=/^alf-(page|sounds)-v[0-9]+$/;
/* the page and manifest must be saved for the install to succeed; a missing icon is skipped instead of failing the whole install */
var CORE=["./index.html","./manifest.webmanifest"],OPTIONAL=["./icon-192.png","./icon-512.png","./icon-maskable-512.png"];
var SOUND_HOSTS=/(^|\.)(gleitz\.github\.io|paulrosen\.github\.io|smpldsnds\.github\.io|oramics\.github\.io|raw\.githubusercontent\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;
self.addEventListener("install",function(e){e.waitUntil(caches.open(PAGE).then(function(c){return c.addAll(CORE).then(function(){return Promise.all(OPTIONAL.map(function(u){return c.add(u).catch(function(){})}))})}).then(function(){return self.skipWaiting()}))});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return OWN.test(k)&&k!==PAGE&&k!==SOUNDS}).map(function(k){return caches.delete(k)}))}).then(function(){
  /* the page used to be saved twice, under "./" and "./index.html"; drop the "./" copy */
  return caches.open(PAGE).then(function(c){return c.delete(new URL("./",self.registration.scope).href)})}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){var r=e.request;if(r.method!=="GET")return;var u=new URL(r.url);
  if(u.origin===self.location.origin){
    /* only the app page itself is saved under "./index.html"; other same-origin files keep their own key */
    var scope=new URL(self.registration.scope);
    if(!u.pathname.startsWith(scope.pathname))return;
    var path=u.pathname.slice(scope.pathname.length),nav=r.mode==="navigate"&&(path===""||path==="index.html"),key=nav?"./index.html":r,cacheName=path.startsWith("sounds/")?SOUNDS:PAGE;
    if(r.headers.has("Range"))return;
    /* local samples (sounds/): cache first, like the CDN samples */
    if(cacheName===SOUNDS){e.respondWith(caches.open(SOUNDS).then(function(c){return c.match(r).then(function(m){if(m)return m;return fetch(r).then(function(res){if(res.status===200&&!res.redirected){var cp=res.clone();e.waitUntil(c.put(r,cp).catch(function(){}))}return res})})}));return}
    var net=fetch(r).then(function(res){if(res.status===200&&!res.redirected){var cp=res.clone();e.waitUntil(caches.open(cacheName).then(function(c){return c.put(key,cp)}).catch(function(){}))}return res});
    e.waitUntil(net.catch(function(){}));
    var cached=function(){return caches.open(cacheName).then(function(c){return c.match(key,{ignoreSearch:nav})}).catch(function(){})};
    e.respondWith(new Promise(function(done){var settled=false;
      var t=setTimeout(function(){cached().then(function(m){if(m&&!settled){settled=true;done(m)}})},3000);
      net.then(function(res){if(!settled){settled=true;clearTimeout(t);done(res)}},function(){clearTimeout(t);cached().then(function(m){if(!settled){settled=true;done(m||Response.error())}})})}));
    return}
  if(SOUND_HOSTS.test(u.hostname)){
    e.respondWith(caches.open(SOUNDS).then(function(c){return c.match(r).then(function(m){if(m)return m;return fetch(r).then(function(res){if(res.status===200){var cp=res.clone();e.waitUntil(c.put(r,cp).catch(function(){}))}return res})})}))}});
