import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, mkdtemp, open, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const MAX_VIDEO = 200 * 1024 * 1024;
const UUID = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const ROLES = new Set(['strider', 'rider', 'voyager', 'pacer', 'q1s']);
const TYPE = {
  '.mp4':'video/mp4', '.webm':'video/webm',
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
};
const ISO_MIMES = new Set(['video/mp4', 'video/quicktime', 'video/x-m4v', 'video/mov', 'video/x-quicktime']);
const ALLOWED_MIMES = new Set(['', 'application/octet-stream', 'video/webm', ...ISO_MIMES]);
const inFolder = (folder, value) => {
  const rel = relative(folder, value);
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
};

function options(argv) {
  let port = 45127;
  let dataDir = join(tmpdir(), 'merach-routine-three-clips-preview');
  for (let i = 0; i < argv.length; i++) {
    const name = argv[i];
    const value = argv[++i];
    if (!value || value.startsWith('--')) throw new Error('Missing option value');
    if (name === '--port' && /^\d+$/.test(value) && Number(value) <= 65535) port = Number(value);
    else if (name === '--data-dir') dataDir = resolve(value);
    else throw new Error('Usage: node serve-three-clips.mjs [--port 45127] [--data-dir folder]');
  }
  return { port, dataDir };
}

function json(res, code, body, close = false) {
  if (res.destroyed) return;
  const data = JSON.stringify(body);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(data),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...(close ? { Connection: 'close' } : {}),
  });
  res.end(data);
}

function reject(req, res, code, error, close = false) {
  json(res, code, { error }, close);
  req.resume();
}

class UploadError extends Error {
  constructor(code, reason) {
    super(reason);
    this.code = code;
  }
}

// ISO base media (MP4/MOV) declares the video handler in moov/trak/mdia/hdlr.
// Read box headers directly from disk instead of loading the posted clip into RAM.
async function isoVideo(file, total) {
  let budget = 4096;
  const buffer = Buffer.alloc(24);
  async function scan(start, end, visit) {
    while (end - start >= 8 && budget-- > 0) {
      if ((await file.read(buffer, 0, 8, start)).bytesRead !== 8) return false;
      const kind = buffer.toString('latin1', 4, 8);
      let bytes = buffer.readUInt32BE(0);
      let size = 8;
      if (bytes === 1) {
        if ((await file.read(buffer, 0, 8, start + 8)).bytesRead !== 8) return false;
        const wide = buffer.readBigUInt64BE(0);
        if (wide > BigInt(end - start)) return false;
        bytes = Number(wide);
        size = 16;
      } else if (bytes === 0) bytes = end - start;
      if (bytes < size || start + bytes > end) return false;
      if (await visit(kind, start + size, start + bytes)) return true;
      start += bytes;
    }
    return false;
  }
  let track = false;
  let media = false;
  await scan(0, total, async (kind, begin, end) => {
    if (kind === 'mdat' && end > begin) media = true;
    if (kind === 'moov' && !track) track = await scan(begin, end, async (child, a, b) => child === 'trak' && await scan(a, b, async (part, c, d) => part === 'mdia' && await scan(c, d, async (field, e, f) => {
      if (field !== 'hdlr' || f - e < 12) return false;
      return (await file.read(buffer, 0, 4, e + 8)).bytesRead === 4 && buffer.toString('latin1', 0, 4) === 'vide';
    })));
    return media && track;
  });
  return media && track;
}

function ebmlNumber(buf, at, id = false) {
  const first = buf[at];
  if (!first) return null;
  let mask = 0x80;
  let width = 1;
  while ((first & mask) === 0) { mask >>= 1; width++; }
  if (at + width > buf.length || (id && width > 4)) return null;
  let number = BigInt(id ? first : first & (mask - 1));
  for (let i = 1; i < width; i++) number = (number << 8n) | BigInt(buf[at + i]);
  const unknown = !id && number === (1n << BigInt(7 * width)) - 1n;
  return number <= BigInt(Number.MAX_SAFE_INTEGER) || unknown
    ? { n: Number(number), width, unknown }
    : null;
}

function webmVideo(buf, total) {
  function children(from, to, visit) {
    let nodes = 4096;
    while (from < to && nodes-- > 0) {
      const id = ebmlNumber(buf, from, true);
      if (!id) return false;
      const size = ebmlNumber(buf, from + id.width);
      if (!size) return false;
      const start = from + id.width + size.width;
      const realEnd = size.unknown ? total : start + size.n;
      if (realEnd > total || start > realEnd) return false;
      if (visit(id.n, start, Math.min(realEnd, to), realEnd)) return true;
      from = realEnd;
    }
    return false;
  }
  let docType = false;
  return children(0, buf.length, (kind, start, end) => {
    if (kind === 0x1a45dfa3) docType = children(start, end, (field, a, b) => field === 0x4282 && buf.toString('ascii', a, b) === 'webm');
    if (kind !== 0x18538067 || !docType) return false;
    let track = false;
    let cluster = false;
    return children(start, end, (part, a, b, realEnd) => {
      if (part === 0x1654ae6b) track = children(a, b, (item, c, d) => item === 0xae && children(c, d, (field, e, f) => field === 0x83 && f === e + 1 && buf[e] === 1));
      if (part === 0x1f43b675 && realEnd > a) cluster = true;
      return track && cluster;
    });
  });
}

async function storeClip(req, path, mime) {
  const file = await open(path, 'wx+', 0o600);
  try {
    let total = 0;
    for await (const piece of req.iterator({ destroyOnReturn: false })) {
      total += piece.length;
      if (total > MAX_VIDEO) throw new UploadError(413, 'file_too_large');
      await file.writeFile(piece);
    }
    if (!total) throw new UploadError(422, 'empty_video');
    const head = Buffer.alloc(Math.min(total, 256 * 1024));
    await file.read(head, 0, head.length, 0);
    const isWebm = head.length >= 4 && head.readUInt32BE(0) === 0x1a45dfa3;
    const isIso = head.length >= 8 && ['ftyp', 'wide', 'free', 'mdat', 'moov', 'skip'].includes(head.toString('ascii', 4, 8));
    const valid = isWebm ? !ISO_MIMES.has(mime) && webmVideo(head, total)
      : isIso && mime !== 'video/webm' && await isoVideo(file, total);
    if (!valid) throw new UploadError(422, 'invalid_video');
    await file.sync();
    if (isWebm) return 'webm';
    const brand = head.toString('ascii', 8, 12);
    return mime === 'video/quicktime' || mime === 'video/mov' || mime === 'video/x-quicktime' || brand === 'qt  ' ? 'mov' : 'mp4';
  } finally {
    await file.close();
  }
}

async function snapshot(folder) {
  const state = { role: null, receipts: [] };
  for (let step = 1; step <= 3; step++) {
    let raw;
    try {
      raw = await readFile(join(folder, String(step), 'receipt.json'), 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') break;
      throw err;
    }
    const { role, ...receipt } = JSON.parse(raw);
    if (!ROLES.has(role) || (state.role && state.role !== role) || receipt.step !== step || !UUID.test(receipt.id) || !Number.isFinite(Date.parse(receipt.date))) {
      throw new Error('Invalid stored receipt');
    }
    if(receipt.entry)state.entrySaved=true;
    state.role = role;
    state.receipts.push({ step, id: receipt.id, date: receipt.date });
  }
  return state;
}

async function main() {
  const { port, dataDir } = options(process.argv.slice(2));
  const publicRoot = await realpath(ROOT);
  if (dataDir === publicRoot || inFolder(publicRoot, dataDir)) throw new Error('Video data directory must be outside the web root');
  await mkdir(dataDir, { recursive: true, mode: 0o700 });
  const clipsRoot = await realpath(dataDir);
  if (clipsRoot === publicRoot || inFolder(publicRoot, clipsRoot)) throw new Error('Video data directory must be outside the web root');
  const inFlight = new Set();

  async function serve(req, res, path) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return reject(req, res, 405, 'method_not_allowed');
    if (path === '/north-america') {
      res.writeHead(302, { Location: '/north-america/' });
      return res.end();
    }
    const name = path === '/' || path === '/north-america/' ? path.slice(1) + 'index.html' : path.slice(1);
    const resource = /^(?:north-america\/)?(?:[a-z\d_-]+\.(?:html|css|js)|assets\/(?:[a-z\d_-]+\/)*[a-z\d_.-]+)$/i.test(name);
    const media = TYPE[extname(name).toLowerCase()];
    if (!resource || !media) return reject(req, res, 404, 'not_found');
    let file;
    let size;
    try {
      file = await realpath(join(publicRoot, name));
      if (!inFolder(publicRoot, file)) return reject(req, res, 404, 'not_found');
      const info = await stat(file);
      if (!info.isFile()) return reject(req, res, 404, 'not_found');
      size = info.size;
    } catch (err) {
      if (err.code !== 'ENOENT' && err.code !== 'ENOTDIR') throw err;
      return reject(req, res, 404, 'not_found');
    }
    res.writeHead(200, { 'Content-Type': media, 'Content-Length': size, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') return res.end();
    const stream = createReadStream(file);
    res.on('close', () => stream.destroy());
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  }

  async function api(req, res, path) {
    const route = /^\/__routine\/participants\/([^/]+)(?:\/clips\/([^/]+))?$/.exec(path);
    if (!route) return reject(req, res, 404, 'not_found');
    const [, participant, index] = route;
    if (!UUID.test(participant)) return reject(req, res, 400, 'invalid_participant');
    const id = participant.toLowerCase();
    const folder = join(clipsRoot, id);
    if (!index && req.method === 'GET') return json(res, 200, await snapshot(folder));
    if (!index || req.method !== 'POST') return reject(req, res, 405, 'method_not_allowed');
    if (!/^[1-3]$/.test(index)) return reject(req, res, 400, 'invalid_step');
    const step = Number(index);
    const role = req.headers['x-quest-role'];
    if (!ROLES.has(role)) return reject(req, res, 400, 'invalid_role');
    if (inFlight.has(id)) return reject(req, res, 409, 'upload_in_progress', true);
    inFlight.add(id);
    let pending;
    try {
      const state = await snapshot(folder);
      if (state.role && state.role !== role) return reject(req, res, 409, 'role_mismatch', true);
      if (step <= state.receipts.length) {
        json(res, 200, state, true);
        req.resume();
        return;
      }
      if (step !== state.receipts.length + 1) return reject(req, res, 409, 'step_out_of_order', true);
      let entry;
      if (!state.entrySaved) {
        try {
          const body = JSON.parse(decodeURIComponent(req.headers['x-quest-entry'] || ''));
          entry = Object.fromEntries(['handle','email','order','country'].map(k=>[k,body[k].trim()]));
        } catch { return reject(req,res,400,'invalid_entry',true); }
        if (!/^@?[A-Za-z0-9_.]{1,30}$/.test(entry.handle) || !/^[^\s@]+@[^\s@]+$/.test(entry.email) ||
            entry.email.length>254 || !entry.order || entry.order.length>100 || !['US','CA','AU'].includes(entry.country))
          return reject(req,res,400,'invalid_entry',true);
      }
      const length = req.headers['content-length'];
      if (length && Number(length) > MAX_VIDEO) return reject(req, res, 413, 'file_too_large', true);
      if (length === '0') return reject(req, res, 422, 'empty_video');
      const mime = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_MIMES.has(mime)) return reject(req, res, 422, 'invalid_video', true);
      await mkdir(folder, { recursive: true, mode: 0o700 });
      pending = await mkdtemp(join(folder, '.pending-'));
      const kind = await storeClip(req, join(pending, 'video'), mime);
      await rename(join(pending, 'video'), join(pending, `video.${kind}`));
      const receipt = { step, id: randomUUID(), date: new Date().toISOString() };
      await writeFile(join(pending, 'receipt.json'), JSON.stringify({ ...receipt, role, entry }), { mode: 0o600, flag: 'wx', flush: true });
      try {
        await rename(pending, join(folder, index));
        pending = null;
      } catch (err) {
        if (err.code !== 'ENOTEMPTY' && err.code !== 'EEXIST') throw err;
        const existing = await snapshot(folder);
        if (existing.role !== role) return reject(req, res, 409, 'role_mismatch');
        if (existing.receipts.length >= step) return json(res, 200, existing);
        throw err;
      }
      json(res, 201, { role, entrySaved:true, receipts: [...state.receipts, receipt] });
    } catch (err) {
      if (err instanceof UploadError) return reject(req, res, err.code, err.message, true);
      throw err;
    } finally {
      inFlight.delete(id);
      if (pending) {
        try { await rm(pending, { recursive: true, force: true }); } catch { /* No partial receipt is exposed. */ }
      }
    }
  }

  async function singleEntry(req,res) {
    if(req.method!=='POST')return reject(req,res,405,'method_not_allowed');
    const client=req.headers['x-entry-id'];
    if(!UUID.test(client||''))return reject(req,res,400,'invalid_entry',true);
    let entry;
    try {
      const fields=JSON.parse(decodeURIComponent(req.headers['x-entry-details']||''));
      entry=Object.fromEntries(['email','order','country'].map(k=>[k,fields[k].trim()]));
      entry.collaboration=fields.collaboration===true;
    } catch {return reject(req,res,400,'invalid_entry',true);}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.email)||entry.email.length>254||!entry.order||entry.order.length>100||!['US','CA','AU'].includes(entry.country))return reject(req,res,400,'invalid_entry',true);
    const mime=(req.headers['content-type']||'').split(';')[0];
    if(!ALLOWED_MIMES.has(mime))return reject(req,res,422,'invalid_video',true);
    if(Number(req.headers['content-length'])>MAX_VIDEO)return reject(req,res,413,'file_too_large',true);
    const root=join(clipsRoot,'single-entry');
    await mkdir(root,{recursive:true,mode:0o700});
    const orderKey=createHash('sha256').update(entry.country+'|'+entry.order.toUpperCase()).digest('hex');
    const target=join(root,orderKey);
    if(inFlight.has(orderKey))return reject(req,res,409,'upload_in_progress',true);
    inFlight.add(orderKey);
    let pending;
    try {
      try {
        const previous=JSON.parse(await readFile(join(target,'entry.json'),'utf8'));
        req.resume();
        return previous.client===client?json(res,200,{receipt:previous.receipt}):json(res,409,{error:'order_already_entered'});
      } catch(e){if(e.code!=='ENOENT')throw e;}
      pending=await mkdtemp(join(root,'.pending-'));
      const type=await storeClip(req,join(pending,'video'),mime);
      await rename(join(pending,'video'),join(pending,'video.'+type));
      const receipt=randomUUID();
      await writeFile(join(pending,'entry.json'),JSON.stringify({entry,client,receipt,date:new Date().toISOString()}),{mode:0o600,flush:true});
      await rename(pending,target);pending=null;
      json(res,201,{receipt});
    } catch(e){
      if(e instanceof UploadError)return reject(req,res,e.code,e.message,true);
      throw e;
    } finally {
      inFlight.delete(orderKey);
      if(pending)await rm(pending,{recursive:true,force:true});
    }
  }

  const server = createServer(async (req, res) => {
    try {
      const address = server.address();
      const hosts = [`127.0.0.1:${address.port}`, `localhost:${address.port}`];
      if (!hosts.includes(req.headers.host)) return reject(req, res, 403, 'invalid_host', true);
      if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) return reject(req, res, 403, 'forbidden_origin', true);
      if (!req.url?.startsWith('/') || req.url.startsWith('//')) return reject(req, res, 400, 'bad_request');
      let path;
      try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
      catch { return reject(req, res, 400, 'bad_request'); }
      if (path==='/__routine/single-entry')return await singleEntry(req,res);
      if (path.startsWith('/__routine/')) return await api(req, res, path);
      await serve(req, res, path);
    } catch (err) {
      if (!req.aborted) console.error(`Local clip preview request failed (${err.code || err.name})`);
      if (res.headersSent) res.destroy();
      else reject(req, res, 500, 'upload_failed', true);
    }
  });
  server.requestTimeout = 5 * 60 * 1000;
  server.on('error', err => {
    console.error(`Unable to start local clip preview (${err.code || err.name})`);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => console.log(`Local clip preview: http://127.0.0.1:${server.address().port}/`));
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });
