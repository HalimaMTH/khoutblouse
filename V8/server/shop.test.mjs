import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createShop } from "./shop.mjs";
import catalogue from "../assets/js/catalogue.js";

export class MemoryStore {
  entries=new Map();
  async list({prefix}) { return {blobs:[...this.entries.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))}; }
  async get(key) { return structuredClone(this.entries.get(key)?.data??null); }
  async getWithMetadata(key) {return structuredClone(this.entries.get(key)??null);}
  async setJSON(key,data,options={}) {
    const old=this.entries.get(key);
    if((options.onlyIfNew&&old)||(options.onlyIfMatch&&old?.etag!==options.onlyIfMatch))return {modified:false};
    this.entries.set(key,{data:structuredClone(data),etag:randomUUID()});
    return {modified:true};
  }
}
export const exampleEnv = {ADMIN_USERNAME:"owner",ADMIN_PASSWORD:"local-check-only-2026",ADMIN_SESSION_SECRET:"local-only-secret-for-verification-42",WA_ACCESS_TOKEN:"not-a-real-token",WA_PHONE_NUMBER_ID:"123456",WA_GRAPH_VERSION:"v27.0",WA_TEMPLATE_NAME:"khout_nouvelle_commande",WA_TEMPLATE_LANGUAGE:"fr",WA_RECIPIENT:"212717474370"};
const order = () => ({requestId:randomUUID(),name:"Example Client",phone:"0612345678",city:"Marrakech",address:"Rue exemple 10",note:"Matin",items:[{id:"pyjama",size:"M",qty:2}],expectedTotal:398});
function call(handler,op,payload,cookie,extra={}) {
  return handler(new Request("https://example.net/.netlify/functions/shop?op="+op,{method:payload===undefined?"GET":"POST",headers:{...(payload===undefined?{}:{"Content-Type":"application/json",Origin:"https://example.net"}),...(cookie?{Cookie:cookie}:{}),...extra},...(payload===undefined?{}:{body:JSON.stringify(payload)})}),{ip:"127.0.0.1"});
}
test("catalogue partagé, protection, montant serveur, réception et idempotence",async()=>{
  const store=new MemoryStore(),sent=[];
  const handler=createShop({store,env:exampleEnv,sendFetch:async(url,options)=>{
    assert.match(url,/graph\.facebook\.com\/.+\/123456\/messages$/);
    assert.equal(options.headers.Authorization,"Bearer "+exampleEnv.WA_ACCESS_TOKEN);
    sent.push(JSON.parse(options.body));return Response.json({messages:[{id:"simulated-message-id"}]});
  }});
  assert.equal((await call(handler,"orders")).status,401);
  assert.equal((await call(handler,"product",{id:"abc",deleted:true})).status,401);
  assert.equal((await call(handler,"login",{user:"owner",password:"wrong"})).status,401);
  const login=await call(handler,"login",{user:exampleEnv.ADMIN_USERNAME,password:exampleEnv.ADMIN_PASSWORD});
  assert.equal(login.status,200);const setCookie=login.headers.get("set-cookie");
  assert.match(setCookie,/HttpOnly/);assert.match(setCookie,/Secure/);assert.match(setCookie,/SameSite=Strict/);
  const cookie=setCookie.split(";")[0];
  assert.equal((await (await call(handler,"session",undefined,cookie)).json()).authenticated,true);
  const image = await call(handler,"upload",{src:"data:image/png;base64,iVBORw0KGgo="},cookie);
  assert.equal(image.status,201);
  const {src}=await image.json();
  const p={...catalogue.products.pyjama,id:"article-nouveau",name:"Article ajouté",photo:{src},published:false};
  assert.equal((await call(handler,"product",p,cookie)).status,200);
  assert.equal((await (await call(handler,"products")).json()).products.length,9);
  assert.equal((await (await call(handler,"products",undefined,cookie)).json()).products.length,10);
  p.published=true;
  assert.equal((await call(handler,"product",p,cookie)).status,200);
  assert.equal((await (await call(handler,"products")).json()).products.length,10);
  const data=order();
  assert.equal((await call(handler,"order",{...data,expectedTotal:1})).status,409);
  assert.equal((await call(handler,"order",data,undefined,{Origin:"https://foreign.net"})).status,403);
  const first=await call(handler,"order",data);
  assert.equal(first.status,201);
  const receipt=await first.json();assert.equal(receipt.status,"received");
  assert.equal(sent.length,1);assert.equal(sent[0].to,"212717474370");
  assert.equal(sent[0].template.name,"khout_nouvelle_commande");
  assert.equal(sent[0].template.components[0].parameters[5].text,"398");
  assert.equal((await (await call(handler,"order",data)).json()).ref,receipt.ref);
  assert.equal(sent.length,1);
  const rows=(await (await call(handler,"orders",undefined,cookie)).json()).orders;
  assert.equal(rows.length,1);assert.equal(rows[0].client.name,data.name);assert.equal(rows[0].notification,"accepted");
  assert.ok(!("digest" in rows[0]));
  assert.equal((await call(handler,"product",{id:p.id,deleted:true},cookie)).status,200);
  assert.equal((await (await call(handler,"products")).json()).products.length,9);
});
test("configuration absente, erreur API conservée puis relancée, incertitude non relancée",async()=>{
  const store=new MemoryStore();
  const absent=createShop({store,env:{}});
  assert.equal((await call(absent,"order",order())).status,503);
  let mode=400;
  const handler=createShop({store,env:exampleEnv,sendFetch:async()=>mode===200?Response.json({messages:[{id:"simulated"}]}):Response.json({error:{code:mode}},{status:mode})});
  const login=await call(handler,"login",{user:exampleEnv.ADMIN_USERNAME,password:exampleEnv.ADMIN_PASSWORD}),cookie=login.headers.get("set-cookie").split(";")[0];
  const data=order();
  assert.equal((await call(handler,"order",data)).status,201);
  assert.equal((await store.get("order/"+data.requestId)).notification,"failed");
  mode=200;
  assert.equal((await (await call(handler,"retry",{requestId:data.requestId},cookie)).json()).notification,"accepted");
  assert.equal((await call(handler,"retry",{requestId:data.requestId},cookie)).status,409);
  mode=500;const uncertain=order();
  assert.equal((await call(handler,"order",uncertain)).status,201);
  assert.equal((await store.get("order/"+uncertain.requestId)).notification,"uncertain");
  assert.equal((await call(handler,"retry",{requestId:uncertain.requestId},cookie)).status,409);
});
