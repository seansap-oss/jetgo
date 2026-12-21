import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const root = "dist/client";
const files = [
  "/",
  "/index.html",
  "/cities.png",
  "/india.webp",
  "/jetgo-192.png",
  "/jetgo-512.png",
  "/manifest.webmanifest",
  ...readdirSync(root + "/assets")
    .filter((s) => /\.(css|js|woff2|png)$/.test(s))
    .map((s) => "/assets/" + s),
];
const core = [
  "/",
  ...Array.from(
    readFileSync(root + "/index.html", "utf8").matchAll(
      /(?:src|href)="(\/assets\/[^"]+\.(?:css|js))"/g,
    ),
    (m) => m[1],
  ),
];
const hash = createHash("sha256")
  .update(JSON.stringify(files))
  .update(readFileSync(root + "/index.html"))
  .update(readFileSync("scripts/offline.mjs"))
  .digest("hex")
  .slice(0, 14);
writeFileSync(
  root + "/sw.js",
  `
const key="jetgo-shell-${hash}",paths=${JSON.stringify(files)};
const core=${JSON.stringify(core)};
self.addEventListener("install",e=>e.waitUntil(caches.open(key).then(c=>c.addAll(core))));
let warming;
self.addEventListener("message",event=>{
 if(event.data!=="warm-shell")return;
 event.waitUntil(warming??=(async()=>{
 const cache=await caches.open(key);
 const pending=paths.filter(p=>!core.includes(p))
 async function warm(){
 while(pending.length){
 const path=pending.shift();
 try{if(!await cache.match(path))await cache.add(new Request(path,{signal:AbortSignal.timeout(25000)}))}catch{/* Retry on next launch */}
 }
 }
 await Promise.all([warm(),warm(),warm()])
 })().finally(()=>{warming=null}))
});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("jetgo-shell-")&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(url.origin===location.origin && url.pathname==="/share-in" && event.request.method==="POST"){
 event.respondWith((async()=>{
 const data=await event.request.formData(), params=new URLSearchParams();
 for(const field of ["title","text","url"]) params.set(field,String(data.get(field)||"").slice(0,2000));
 return Response.redirect(location.origin+"/#incoming?"+params,303);
 })());return;
 }
 if(event.request.method!=="GET"||url.origin!==location.origin||!paths.includes(url.pathname)||url.search)return;
 event.respondWith((async()=>{
  const cache=await caches.open(key);
  if(event.request.mode==="navigate"){
    try{return await fetch(event.request)}catch{return (await cache.match("/"))||Response.error()}
  }
  return await cache.match(event.request)||fetch(event.request);
 })());
});`,
);
