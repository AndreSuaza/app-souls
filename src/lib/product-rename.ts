import { randomUUID } from "node:crypto";
import { ObjectId, type ClientSession } from "mongodb";
import client from "@/lib/db";
import { assetExists, copyVerifiedImage, deleteAsset } from "@/lib/assets-storage";
import { productImagePaths } from "@/lib/product-image-storage";
import type { UpdateProductInput } from "@/schemas/products/product.schema";
import { buildCardImageKey } from "@/utils/card-image";
import { buildCardSlug } from "@/utils/card-slug";
import { toAssetPath } from "@/utils/asset-path";

type Move = {source: string; target: string};
type CardMove = {
  id: ObjectId; name: string; idd: string; before: string; after: string;
  slug: string; image: Move; originalUrl: string | null;
};
type Job = {
  _id: ObjectId; operation: string; oldCode: string; newCode: string;
  input: UpdateProductInput; cards: CardMove[]; images: Move[];
  phase: "copy" | "commit" | "cleanup" | "done"; cursor: number;
  error: string | null; lease: string | null; expires: Date;
};
const db = client.db();
const jobs = db.collection<Job>("ProductRenameJob");
const regexEscape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const status = (j: Job) => ({
  phase: j.phase, done: j.phase === "done" ? j.images.length : j.cursor, total: j.images.length,
  oldCode: j.oldCode, newCode: j.newCode, error: j.error,
});

export async function readRename(id: string) {
  const job = await jobs.findOne({ _id: new ObjectId(id) });
  return job ? status(job) : null;
}

export async function beginRename(input: UpdateProductInput, oldCode: string) {
  const id = new ObjectId(input.productId);
  const current = await jobs.findOne({_id:id});
  if (current && current.phase !== "done") {
    if (current.newCode === input.code) return status(current);
    throw new Error("Hay otro cambio de código pendiente para este producto.");
  }
  const rows = await db.collection("Card").find({productId:id}, {
    projection:{name:1, code:1, idd:1, imageUrl:1},
  }).toArray();
  const cards = rows.map((row): CardMove => {
    const suffix = String(row.code).slice(oldCode.length + 1);
    if (!String(row.code).toUpperCase().startsWith(oldCode.toUpperCase() + "-") ||
        !/^[\p{L}\p{N}_-]+$/u.test(suffix) || !/^\d+$/.test(row.idd)) {
      throw new Error(`Revisa la numeración de la carta ${row.name} (${row.code}).`);
    }
    const after = `${input.code}-${suffix}`;
    const source = row.imageUrl ? toAssetPath(row.imageUrl) : buildCardImageKey(row.code,row.idd);
    if (!source.startsWith("cards/")) throw new Error(`Revisa la imagen de ${row.code}.`);
    return { id:row._id, name:row.name, idd:row.idd, before:row.code, after,
      originalUrl:row.imageUrl ?? null, slug:buildCardSlug(row.name,after),
      image:{ source, target:buildCardImageKey(after,row.idd) } };
  });
  if (new Set(cards.map(c=>c.after)).size !== cards.length ||
      new Set(cards.map(c=>c.slug)).size !== cards.length) throw new Error("Hay cartas con códigos o slugs de destino repetidos.");
  await checkCardConflicts(id,cards);
  const images = [productImagePaths(input.imageUrl,input.code)];
  // Algunas cartas antiguas usan una ruta inferida, incluso si nunca tuvieron imagen.
  for (let offset = 0; offset < cards.length; offset += 12) {
    const moves = await Promise.all(cards.slice(offset, offset + 12).map(async card =>
      card.originalUrl || await assetExists(card.image.source) ? card.image : null
    ));
    for (const move of moves) if (move) images.push(move);
  }
  for (let offset = 0; offset < images.length; offset += 12) {
    await Promise.all(images.slice(offset, offset + 12).map(async move => {
      if (move.source !== move.target && await assetExists(move.target))
        throw new Error(`La imagen de destino ya existe: ${move.target}.`);
      if (!await assetExists(move.source)) throw new Error(`No se encontró la imagen ${move.source}.`);
    }));
  }
  const job: Job = { _id:id, operation:randomUUID(), oldCode, newCode:input.code, input,
    phase:"copy", cursor:0, cards, images, error:null, lease:null, expires:new Date(0) };
  if (current) {
    const result = await jobs.replaceOne({_id:id,operation:current.operation,phase:"done"},job);
    if (!result.matchedCount) throw new Error("Otra operación acaba de comenzar.");
  } else await jobs.insertOne(job);
  return status(job);
}

async function checkCardConflicts(id: ObjectId,cards: CardMove[],session?: ClientSession) {
  const collision = await db.collection("Card").findOne({productId:{$ne:id},$or:[
    {code:{$in:cards.map(c=>c.after)}},{slug:{$in:cards.map(c=>c.slug)}},
  ]},{session, projection:{code:1}});
  if (collision) throw new Error(`Conflicto con la carta existente ${collision.code}.`);
}

async function migrateDecks(job: Job, session: ClientSession) {
  const codes = new Map<string,string>();
  const covers = new Map<string,string>();
  for (const c of job.cards) {
    // Las listas antiguas guardan el código o código-IDD; los IDs permanecen estables.
    codes.set(c.before.toUpperCase(), c.after);
    codes.set(`${c.before}-${c.idd}`.toUpperCase(), `${c.after}-${c.idd}`);
    const old = c.image.source;
    const base = old.replace(/^cards\//,"").replace(/\.webp$/i,"");
    covers.set(base, `${c.after}-${c.idd}`);
    covers.set(old, c.image.target);
    covers.set(base+".webp",c.image.target);
  }
  const re = new RegExp(regexEscape(job.oldCode)+"-","i");
  const decks = db.collection("Deck");
  const cursor = decks.find({$or:[{cards:re},{tokenCards:re},{imagen:re},{imagen:{$in:[...covers.keys()]}}]},
    {session,projection:{cards:1,tokenCards:1,imagen:1}});
  for await (const deck of cursor) {
    const changes: Record<string,string> = {};
    for (const field of ["cards","tokenCards"]) {
      if (typeof deck[field] !== "string") continue;
      const value = deck[field].replace(/(^|%3B|%7C|[;|])([^%;:|]+)(?=%3A|:)/gi,
        (all:string,sep:string,key:string)=> codes.has(key.toUpperCase()) ? sep + codes.get(key.toUpperCase()) : all);
      if (value !== deck[field]) changes[field] = value;
    }
    const cover = covers.get(toAssetPath(deck.imagen));
    if (cover) changes.imagen = cover;
    if (Object.keys(changes).length) await decks.updateOne({_id:deck._id},{$set:changes},{session});
  }
}

async function commit(job: Job, lease: string) {
  await client.withSession(session=>session.withTransaction(async()=>{
    const cards = db.collection("Card");
    if (await cards.countDocuments({productId:job._id},{session}) !== job.cards.length)
      throw new Error("La colección de cartas cambió durante la operación.");
    await checkCardConflicts(job._id,job.cards,session);
    if (job.cards.length) {
      const targets = new Set(job.images.map(move => move.target));
      const result = await cards.bulkWrite(job.cards.map(c=>({updateOne:{
        filter:{_id:c.id, productId:job._id, code:c.before,name:c.name,idd:c.idd,imageUrl:c.originalUrl},
        update:{ $set:{code:c.after,slug:c.slug,...(targets.has(c.image.target) ? {imageUrl:c.image.target} : {})} },
      }})),{session});
      if (result.matchedCount !== job.cards.length) throw new Error("Una carta cambió durante la operación.");
    }
    await migrateDecks(job,session);
    const { name,code,index,releaseDate,price,description,url,show,visibility,numberCards,deckId } = job.input;
    const saved = await db.collection("Product").updateOne({_id:job._id,code:job.oldCode,status:{$ne:"deleted"}},
      {$set:{name,code,index,releaseDate,price,description,url,show,numberCards,deckId:new ObjectId(deckId),...(visibility ? { visibility } : {})}},{session});
    if (!saved.matchedCount) throw new Error("El producto cambió durante la operación.");
    const photos = db.collection("ProductImage");
    await photos.deleteMany({productId:job._id},{session});
    await photos.insertOne({productId:job._id,url:job.images[0].target,alt:name,createDate:new Date()},{session});
    const result = await jobs.updateOne({_id:job._id,lease},{$set:{phase:"cleanup",cursor:0,error:null,lease:null}},{session});
    if (!result.matchedCount) throw new Error("La operación ya está siendo procesada.");
  }));
}

export async function retireImage(move: Move) {
  if (move.source === move.target) return;
  const pattern = new RegExp(`(?:^|/)${regexEscape(move.source)}(?:[?#]|$)`,"i");
  const fields: [string,string[]][] = [
    ["ProductImage",["url"]],["Card",["imageUrl"]],["Deck",["imagen"]],
    ["New",["featuredImage","cardImage","content"]],["Event",["featuredImage","cardImage","content"]],
    ["Avatar",["imageUrl"]],["BattlePassLevel",["imageUrl"]],
  ];
  for (const [collection,keys] of fields) {
    const referenced = await db.collection(collection).findOne({$or:keys.map(k=>({[k]:k==="content"?new RegExp(regexEscape(move.source),"i"):pattern}))},{projection:{_id:1}});
    if (referenced) return;
  }
  await deleteAsset(move.source);
}

export async function advanceRename(id:string) {
  const _id = new ObjectId(id);
  const lease = randomUUID();
  const job = await jobs.findOneAndUpdate({_id,phase:{$ne:"done"},$or:[{lease:null},{expires:{$lt:new Date()}}]},
    {$set:{lease,expires:new Date(Date.now()+120_000),error:null}},{returnDocument:"after"});
  if (!job) return readRename(id);
  try {
    if (job.phase === "commit") await commit(job,lease);
    else {
      const chunk = job.images.slice(job.cursor,job.cursor+8);
      await Promise.all(chunk.map(async move=>{
        if (job.phase === "cleanup") return retireImage(move);
        if (move.source !== move.target) return copyVerifiedImage(move.source,move.target,job.operation);
        if (!await assetExists(move.source)) throw new Error(`No se encontró la imagen ${move.source}.`);
      }));
      const cursor = job.cursor + chunk.length;
      const phase = cursor < job.images.length ? job.phase : job.phase === "copy" ? "commit" : "done";
      await jobs.updateOne({_id,lease},{$set:{phase,cursor,lease:null,error:null}});
    }
  } catch (error) {
    await jobs.updateOne({_id,lease},{$set:{lease:null,error:error instanceof Error ? error.message : "No se completó la operación."}});
  }
  return readRename(id);
}
