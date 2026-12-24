import { rm, mkdir, cp } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = new URL("./",import.meta.url);
const dist = new URL("dist/",root);
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
await cp(new URL("index.html",root),new URL("index.html",dist));
await cp(new URL("assets/",root),new URL("assets/",dist),{recursive:true});
console.log("Boutique prête dans",fileURLToPath(dist));
