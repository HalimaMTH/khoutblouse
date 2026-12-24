/* Commerce serverless, sans secret côté navigateur.
   Le stockage et le transport sont injectés pour les vérifications locales. */
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import initialCatalog from "../assets/js/catalogue.js";

const SIZES = ["XS","S","M","L","XL","XXL"];
const THEMES = ["#0a1a2f","#e6d5ac","#c3d8ea","#516b87","#15565c","#6c1b34"];
const SHEETS = {stylesA:3,stylesB:3,stylesABack:3,stylesBBack:3,pyjamaPair:2,blouseVPair:2,blouseRondPair:2};
const CATEGORIES = ["Blouse","Ensemble médical","Pyjama de bloc"];
const idPattern = /^[a-z0-9-]{1,80}$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const imagePattern = /^\/\.netlify\/functions\/shop\?op=image&key=([0-9a-f-]{36})$/;
const cookieName = "kb_admin";
class HttpError extends Error { constructor(status,message){super(message);this.status=status;} }
const fail = (status,message) => {throw new HttpError(status,message);};
const text = (value,max) => typeof value==="string" ? value.trim().slice(0,max) : "";
const hash = value => createHash("sha256").update(value).digest("hex");
const equal = (a,b) => timingSafeEqual(createHash("sha256").update(String(a)).digest(),createHash("sha256").update(String(b)).digest());
const json = (data,status=200,headers={}) => new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...headers}});
const now = () => new Date().toISOString();
const money = n => (Math.round(n*100)/100).toString();
const imageUrl = key => "/.netlify/functions/shop?op=image&key="+key;
const cleanParam = (value,max) => {
  const v = String(value).replace(/[\r\n\t]+/g," ").replace(/\s+/g," ").trim();
  return v.length > max ? v.slice(0,max-1)+"…" : v || "Non renseigné";
};
export function createShop({store,env=process.env,sendFetch=globalThis.fetch}) {
  const adminReady = () => !!env.ADMIN_USERNAME && String(env.ADMIN_PASSWORD||"").length>=12 && String(env.ADMIN_SESSION_SECRET||"").length>=32;
  const waReady = () => Boolean(env.WA_ACCESS_TOKEN && /^\d+$/.test(env.WA_PHONE_NUMBER_ID||"") && /^v\d+\.\d+$/.test(env.WA_GRAPH_VERSION||"") && /^[a-z0-9_]+$/.test(env.WA_TEMPLATE_NAME||"") && /^212[5-7]\d{8}$/.test(env.WA_RECIPIENT||"212717474370"));
  function sign(value) { return createHmac("sha256",env.ADMIN_SESSION_SECRET).update(value).digest("base64url"); }
  function authorized(req) {
    if (!adminReady()) return false;
    const token = (req.headers.get("cookie")||"").split(";").map(s=>s.trim()).find(s=>s.startsWith(cookieName+"="))?.slice(cookieName.length+1);
    if (!token) return false;
    const [payload,sig] = token.split(".");
    if (!payload || !sig || !equal(sign(payload),sig)) return false;
    try { const data=JSON.parse(Buffer.from(payload,"base64url").toString()); return data.exp>Date.now() && data.user===env.ADMIN_USERNAME; } catch {return false;}
  }
  function requireAdmin(req) { if (!authorized(req)) fail(401,"Connecte-toi à l’espace administrateur."); }
  function sessionCookie(req,token,maxAge) {
    const secure = new URL(req.url).protocol==="https:" ? "; Secure" : "";
    return cookieName+"="+token+"; Path=/; HttpOnly; SameSite=Strict"+secure+"; Max-Age="+maxAge;
  }
  function requireSameOrigin(req) {
    const url=new URL(req.url);
    const origin=req.headers.get("origin");
    if (req.headers.get("sec-fetch-site")==="cross-site" || (origin && origin!==url.origin)) fail(403,"Requête non autorisée.");
  }
  async function body(req,limit=32000) {
    requireSameOrigin(req);
    if (!/^application\/json(?:;|$)/i.test(req.headers.get("content-type")||"")) fail(415,"Format JSON requis.");
    if (Number(req.headers.get("content-length")||0)>limit) fail(413,"Fichier ou demande trop volumineuse.");
    const raw=await req.text();
    if (Buffer.byteLength(raw)>limit) fail(413,"Fichier ou demande trop volumineuse.");
    try {const result=JSON.parse(raw); if (!result || typeof result!=="object" || Array.isArray(result)) throw Error(); return result;} catch{fail(400,"Données invalides.");}
  }
  async function all(prefix) {
    const {blobs}=await store.list({prefix});
    return (await Promise.all(blobs.map(b=>store.get(b.key,{type:"json",consistency:"strong"})))).filter(Boolean);
  }
  async function catalog() {
    const products=structuredClone(initialCatalog.products);
    for(const p of await all("product/")) {
      if(!idPattern.test(p.id)) continue;
      if(p.deleted) delete products[p.id]; else products[p.id]=p;
    }
    return products;
  }
  async function rate(context,kind,limit,interval) {
    // Compteur partagé entre instances, sans conserver l'adresse IP en clair.
    const key="rate/"+kind+"/"+hash(String(context.ip||"unknown")).slice(0,24)+"/"+Math.floor(Date.now()/interval);
    for(let i=0;i<5;i++){
      const current=await store.getWithMetadata(key,{type:"json",consistency:"strong"});
      const count=current?.data?.count||0;
      if(count>=limit) fail(429,"Trop de demandes. Réessaie un peu plus tard.");
      const result=await store.setJSON(key,{count:count+1},current?{onlyIfMatch:current.etag}:{onlyIfNew:true});
      if(result.modified) return;
    }
    fail(429,"Réessaie dans quelques instants.");
  }
  async function photo(raw) {
    if(raw && Object.hasOwn(SHEETS,raw.sheet) && Number.isInteger(raw.panel) && raw.panel>=0 && raw.panel<SHEETS[raw.sheet])
      return {sheet:raw.sheet,panel:raw.panel,trim:Math.max(0,Math.min(10,Number(raw.trim)||0))};
    const match=typeof raw?.src==="string" && raw.src.match(imagePattern);
    if(match && uuidPattern.test(match[1]) && await store.get("image/"+match[1],{type:"json"})) return {src:imageUrl(match[1])};
    fail(400,"Les deux photos sont nécessaires.");
  }
  async function validateProduct(raw) {
    const name=text(raw.name,100),desc=text(raw.desc,800),price=Number(raw.price),old=Number(raw.old);
    const sizes=SIZES.filter(s=>Array.isArray(raw.sizes)&&raw.sizes.includes(s));
    if(!idPattern.test(raw.id)||!name||!desc||!Number.isFinite(price)||price<=0||price>100000||!sizes.length) fail(400,"Vérifie le nom, les tailles et le prix.");
    const category=CATEGORIES.includes(raw.category)?raw.category:"Blouse",audience=["Mixte","Femme","Homme"].includes(raw.audience)?raw.audience:"Mixte",colour=THEMES.includes(raw.colour)?raw.colour:THEMES[0];
    return {id:raw.id,name,desc,price:Math.round(price*100)/100,old:old>price&&old<=100000?Math.round(old*100)/100:null,sub:text(raw.sub,140)||category+" · "+audience,tag:["Nouveau","Essentiel","Signature","Best-seller"].includes(raw.tag)?raw.tag:"Nouveau",media:["m-pyjama","m-blouse-v","m-blouse-r"].includes(raw.media)?raw.media:"m-photo",category,audience,sizes,colour,on:["#e6d5ac","#c3d8ea"].includes(colour)?"#142845":"#ffffff",published:raw.published!==false,createdAt:Number.isFinite(raw.createdAt)?raw.createdAt:Date.now(),photo:await photo(raw.photo),photoBack:await photo(raw.photoBack)};
  }
  async function makeOrder(raw) {
    const requestId=text(raw.requestId,36);
    if(!uuidPattern.test(requestId)) fail(400,"Identifiant de demande invalide.");
    const client={name:text(raw.name,100),phone:text(raw.phone,30).replace(/\s+/g,""),city:text(raw.city,70),address:text(raw.address,250),note:text(raw.note,350)};
    if(client.name.length<3||!/^(?:0|\+212)[5-7]\d{8}$/.test(client.phone)||!client.city||client.address.length<6) fail(400,"Vérifie tes coordonnées de livraison.");
    if(!Array.isArray(raw.items)||!raw.items.length||raw.items.length>50) fail(400,"Ton panier est vide ou invalide.");
    const products=await catalog(),items=[],seen=new Set();
    let totalCents=0,quantity=0;
    for(const row of raw.items) {
      const p=products[row?.id],qty=Number(row?.qty),size=row?.size,key=row?.id+"/"+size;
      if(!p?.published||!p.sizes.includes(size)||!Number.isInteger(qty)||qty<1||qty>20||seen.has(key)) fail(409,"Ton panier a changé. Consulte les articles disponibles puis réessaie.");
      seen.add(key);const cents=Math.round(p.price*100);
      totalCents+=cents*qty;quantity+=qty;
      items.push({id:p.id,name:p.name,size,qty,unitPrice:cents/100,lineTotal:cents*qty/100});
    }
    if(!Number.isFinite(raw.expectedTotal)||Math.round(raw.expectedTotal*100)!==totalCents) fail(409,"Le prix a changé. Vérifie le nouveau total avant de confirmer.");
    const digest=hash(JSON.stringify({client,items}));
    return {requestId,ref:"KB-"+randomUUID().slice(0,12).replace("-","").toUpperCase(),date:now(),client,items,total:totalCents/100,quantity,digest,channel:"whatsapp",status:"received",notification:"sending"};
  }
  async function notify(order) {
    const recipient=env.WA_RECIPIENT||"212717474370";
    const delivery=order.client.city+" – "+order.client.address+(order.client.note?" ; Note : "+order.client.note:"");
    const items=order.items.map(i=>i.name+" / "+i.size+" × "+i.qty+" ("+money(i.lineTotal)+" DH)").join(" ; ");
    const params=[order.ref,cleanParam(order.client.name,90),order.client.phone,cleanParam(delivery,220),cleanParam(items,340),money(order.total)];
    try {
      const result=await sendFetch("https://graph.facebook.com/"+env.WA_GRAPH_VERSION+"/"+env.WA_PHONE_NUMBER_ID+"/messages",{
        method:"POST",headers:{"Authorization":"Bearer "+env.WA_ACCESS_TOKEN,"Content-Type":"application/json"},
        body:JSON.stringify({messaging_product:"whatsapp",to:recipient,type:"template",template:{name:env.WA_TEMPLATE_NAME,language:{code:env.WA_TEMPLATE_LANGUAGE||"fr"},components:[{type:"body",parameters:params.map(value=>({type:"text",text:value}))}]}}),
        signal:AbortSignal.timeout(12000)
      });
      const data=await result.json().catch(()=>({}));
      if(result.ok && data.messages?.[0]?.id) return {notification:"accepted",messageId:data.messages[0].id,notifiedAt:now()};
      // Un refus HTTP explicite peut être corrigé et relancé par l'admin.
      return {notification:result.status>=500||result.ok?"uncertain":"failed",notificationError:String(data.error?.code||result.status),notifiedAt:now()};
    } catch { return {notification:"uncertain",notifiedAt:now()}; }
  }
  const publicReceipt=order=>({ref:order.ref,status:"received"});
  return async function handler(req,context={}) {
    try {
      const url=new URL(req.url),op=url.searchParams.get("op"),method=req.method;
      if(op==="health"&&method==="GET") return json({mode:"server",checkoutReady:waReady()&&adminReady(),adminReady:adminReady()});
      if(op==="session"&&method==="GET") return json({authenticated:authorized(req)});
      if(op==="products"&&method==="GET") {
        const items=Object.values(await catalog());
        return json({products:authorized(req)?items:items.filter(p=>p.published)});
      }
      if(op==="image"&&method==="GET") {
        const key=url.searchParams.get("key");
        if(!uuidPattern.test(key||"")) fail(404,"Image absente.");
        const data=await store.get("image/"+key,{type:"json"});
        if(!data) fail(404,"Image absente.");
        return new Response(Buffer.from(data.base64,"base64"),{headers:{"Content-Type":data.mime,"Cache-Control":"public,max-age=31536000,immutable","X-Content-Type-Options":"nosniff"}});
      }
      if(op==="login"&&method==="POST") {
        if(!adminReady()) fail(503,"L’accès administrateur n’est pas encore configuré.");
        const data=await body(req);
        await rate(context,"login",10,15*60*1000);
        if(!equal(data.user,env.ADMIN_USERNAME)||!equal(data.password,env.ADMIN_PASSWORD)) fail(401,"Identifiant ou mot de passe incorrect.");
        const payload=Buffer.from(JSON.stringify({user:env.ADMIN_USERNAME,exp:Date.now()+8*3600000,nonce:randomUUID()})).toString("base64url");
        return json({authenticated:true},200,{"Set-Cookie":sessionCookie(req,payload+"."+sign(payload),8*3600)});
      }
      if(op==="logout"&&method==="POST") {
        await body(req);
        return json({authenticated:false},200,{"Set-Cookie":sessionCookie(req,"",0)});
      }
      if(op==="upload"&&method==="POST") {
        requireAdmin(req);
        const data=await body(req,4400000);
        const match=typeof data.src==="string" && data.src.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
        if(!match) fail(400,"Image invalide.");
        const binary=Buffer.from(match[2],"base64");
        if(!binary.length||binary.length>3*1024*1024) fail(413,"Photo limitée à 3 Mo.");
        const kind=match[1];
        const valid=kind==="png"?binary.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):kind==="jpeg"?binary[0]===255&&binary[1]===216:binary.toString("ascii",0,4)==="RIFF"&&binary.toString("ascii",8,12)==="WEBP";
        if(!valid) fail(400,"Le fichier ne correspond pas à son format.");
        const key=randomUUID();
        await store.setJSON("image/"+key,{mime:"image/"+kind,base64:binary.toString("base64")});
        return json({src:imageUrl(key)},201);
      }
      if(op==="product"&&method==="POST") {
        requireAdmin(req);
        const raw=await body(req,32000);
        if(!idPattern.test(raw.id)) fail(400,"Article invalide.");
        const product=raw.deleted?{id:raw.id,deleted:true}:await validateProduct(raw);
        await store.setJSON("product/"+product.id,product);
        return json({ok:true});
      }
      if(op==="orders"&&method==="GET") {
        requireAdmin(req);
        const orders=await all("order/");
        return json({orders:orders.sort((a,b)=>b.date.localeCompare(a.date)).map(({digest,...order})=>order)});
      }
      if(op==="order"&&method==="POST") {
        if(!adminReady()||!waReady()) fail(503,"Les commandes en ligne ne sont pas encore disponibles.");
        const raw=await body(req);
        if(text(raw.website,200)) fail(400,"Demande invalide.");
        const order=await makeOrder(raw),key="order/"+order.requestId;
        const existing=await store.get(key,{type:"json",consistency:"strong"});
        if(existing) {
          if(existing.digest!==order.digest) fail(409,"Cette référence correspond déjà à une autre demande.");
          return json(publicReceipt(existing));
        }
        await rate(context,"orders",12,10*60*1000);
        const created=await store.setJSON(key,order,{onlyIfNew:true});
        if(!created.modified){
          const saved=await store.get(key,{type:"json",consistency:"strong"});
          if(!saved||saved.digest!==order.digest) fail(409,"Demande en cours. Réessaie.");
          return json(publicReceipt(saved));
        }
        const result=await notify(order);
        await store.setJSON(key,{...order,...result});
        return json(publicReceipt(order),201);
      }
      if(op==="retry"&&method==="POST") {
        requireAdmin(req);
        if(!waReady()) fail(503,"WhatsApp n’est pas configuré.");
        const data=await body(req);
        if(!uuidPattern.test(data.requestId||"")) fail(400,"Référence invalide.");
        const key="order/"+data.requestId,current=await store.getWithMetadata(key,{type:"json",consistency:"strong"});
        if(!current?.data||current.data.notification!=="failed") fail(409,"Cette notification ne peut pas être relancée automatiquement.");
        const order={...current.data,notification:"sending"};
        const claimed=await store.setJSON(key,order,{onlyIfMatch:current.etag});
        if(!claimed.modified) fail(409,"Notification déjà en cours.");
        const result=await notify(order);
        await store.setJSON(key,{...order,...result});
        return json({notification:result.notification});
      }
      fail(404,"Service introuvable.");
    } catch (error) {
      if(error instanceof HttpError) return json({error:error.message},error.status);
      // Ne jamais journaliser les coordonnées, les mots de passe ou les tokens.
      console.error("Khout Blouse: erreur de traitement",error?.name||"Error");
      return json({error:"Le service est indisponible. Réessaie dans quelques instants."},503);
    }
  };
}
