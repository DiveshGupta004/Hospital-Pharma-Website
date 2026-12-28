// Run from backend with Node 24. Does not print credentials or response bodies.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { once } from "node:events";
import { createRequire } from "node:module";
const file = name => pathToFileURL(resolve(name));
const express = createRequire(file('app.js'))('express');
const message = 'Expected a MongoDB ID.';
const trace = process.argv.includes('--trace');
const known = new Set('api auth me staff dashboard suppliers inventory movements batches alerts purchases medicines sales revenue enquiries content categories health'.split(' '));
function safePath(value) {
  return value.split('?')[0].split('/').map(p => !p || known.has(p) ? p : '[value]').join('/');
}
const json = express.response.json;
express.response.json = function (body) {
  const req = this.req;
  if (body?.issues?.some(i => i.message === message)) {
    console.log('[ID error]',req.method,safePath(req.originalUrl),'route',req.route?.path || 'middleware');
  }
  return json.call(this,body);
};
try {
  const {objectId} = await import(file('validation.js'));
  const parse = objectId.parse;
  objectId.parse = function (...args) {
    try { return parse.apply(this,args); }
    catch(error) {
      const lines = new Error().stack.split('\n').map(line =>
        line.match(/\/(routes|controllers|middleware|models)\/[^/()]+\.js:\d+:\d+/)?.[0]
      ).filter(Boolean);
      console.log('[ID source]',lines.slice(0,3).join(' <- ') || 'see route below');
      throw error;
    }
  };
} catch { console.log('Source tracing unavailable. Checking HTTP routes.'); }
if (trace) {
  console.log('Tracing local ID errors. Reproduce the problem in the browser.');
  await import(file('server.js'));
} else {
  const {createApp} = await import(file('app.js'));
  const server = createApp().listen(0,'127.0.0.1');
  await once(server,'listening');
  const urls = ['http://127.0.0.1:'+server.address().port,'http://127.0.0.1:5000','http://localhost:5173'];
  async function check(base,path) {
    try {
      const r = await fetch(base+'/api/'+path,{redirect:'manual',signal:AbortSignal.timeout(4000)});
      const data = await r.json().catch(()=>null);
      return String(r.status)+(data?.issues?.some(i=>i.message===message)?' ID error':data?'':' non-JSON');
    } catch {return 'unreachable';}
  }
  try {
    console.log('No token sent. Expected 401 on each protected endpoint.');
    const results = {};
    for (const path of ['staff?limit=100&page=1','dashboard','suppliers','sales/revenue','inventory/alerts']) {
      const [files,backend,frontend] = await Promise.all(urls.map(base=>check(base,path)));
      results[path]={files,backend,frontend};
    }
    console.table(results);
  } finally {server.close();}
}
