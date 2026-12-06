/* Service worker for My Very Own Self's Music Thing Machine.
   Page: network first (so a new index.html shows up at once), cached copy when offline.
   Sound samples, the MP3 encoder and fonts: cache first, saved the first time they are fetched. */
var PAGE="alf-page-v1",SOUNDS="alf-sounds-v1";
var CORE=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
var SOUND_HOSTS=/(^|\.)(gleitz\.github\.io|paulrosen\.github\.io|smpldsnds\.github\.io|oramics\.github\.io|raw\.githubusercontent\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;
self.addEventListener("install",function(e){e.waitUntil(caches.open(PAGE).then(function(c){return c.addAll(CORE)}).then(function(){return self.skipWaiting()}))});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==PAGE&&k!==SOUNDS}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){var r=e.request;if(r.method!=="GET")return;var u=new URL(r.url);
  if(u.origin===self.location.origin){
    e.respondWith(fetch(r).then(function(res){if(res.ok){var cp=res.clone();caches.open(PAGE).then(function(c){c.put(r,cp)})}return res}).catch(function(){return caches.match(r,{ignoreSearch:true}).then(function(m){return m||(r.mode==="navigate"?caches.match("./index.html"):undefined)})}));return}
  if(SOUND_HOSTS.test(u.hostname)){
    e.respondWith(caches.open(SOUNDS).then(function(c){return c.match(r).then(function(m){if(m)return m;return fetch(r).then(function(res){if(res.ok||res.type==="opaque")c.put(r,res.clone());return res})})}))}});
