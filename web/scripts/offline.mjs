import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const root = "dist/client";
const files = [
  "/",
  "/index.html",
  "/cities.png", "/india.webp",
  "/jetgo-192.png",
  "/jetgo-512.png",
  "/manifest.webmanifest",
  ...readdirSync(root + "/assets")
    .filter((s) => /\.(css|js|woff2|png)$/.test(s))
    .map((s) => "/assets/" + s),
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
self.addEventListener("install",e=>e.waitUntil(caches.open(key).then(c=>c.addAll(paths))));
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
