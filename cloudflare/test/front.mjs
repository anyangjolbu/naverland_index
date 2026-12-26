// Tries the front door alone, with the Python server somewhere else as in the first step of the move: node test/front.mjs
import { at, check, done, front, get, meet, put, python, spare } from "./tools.mjs";

const SERVER = 8972;
const server = python(`import uvicorn
from pathlib import Path
from server.main import create_app
uvicorn.run(create_app(Path(${JSON.stringify(spare + "/data/app.db")}), start_scheduler=False), port=${SERVER}, access_log=False)`);
let shop;
try {
  shop = await front(null, "--binding", `SERVER=http://127.0.0.1:${SERVER}`);
  let a = await get("/"); check("the page", a.r.ok && a.data.includes(`content="${at}/assets/og-image.jpg`));
  a = await get("/mobile/assets/tour/t/pieces.json.br"); check("a packed piece", a.r.ok && typeof a.json() === "object");
  a = await get("/none"); check("nothing at an unknown address", a.r.status === 404, a.r.status);
  a = await get("/api/settings"); check("the server answers", a.r.ok && !!a.json().alerts, `${a.ms} ms`);
  a = await get("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json", Origin: at }, body: '{"alerts":{"max_price":230000}}' }); check("a change from our page", a.r.ok, a.r.status);
  a = await get("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json", Origin: "https://elsewhere.example" }, body: '{"alerts":{"max_price":1000}}' }); check("not from another page", a.r.status === 403, a.r.status);
  const news = await fetch(at + "/api/stream"), reader = news.body.getReader(); check("the line for news", /event: sweep/.test(Buffer.from((await reader.read()).value))); await reader.cancel();
  for (const w of await meet()) w.close();
} catch (e) { check("the trial went to its end", false, e); }
await done(shop, server);
