#!/usr/bin/env node
// Tải sprite và chân dung từ PMDCollab/SpriteCollab cho mọi Pokémon trong src/config/pokemon.ts
// và mọi dạng tiến hóa trong src/config/evolution.ts (mảng FORMS).
// pokemon.ts là nguồn chung duy nhất: danh sách con, bảng biểu cảm và meadowAnims đều đọc từ đó.
// Dạng tiến hóa dùng bảng biểu cảm của loài gốc; thiếu biểu cảm thì game tự dùng Idle / Normal.
// Ghi public/assets/pmd/manifest.json (cỡ khung, thời lượng, số cột/hàng)
// và public/assets/pmd/credits.json (tên người vẽ đã tra từ mã Discord).
// Chạy: npm run assets   (Node 18+, không cần thư viện ngoài)

import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/';
const OUT = join(ROOT, 'public', 'assets', 'pmd');

/** Animation luôn tải, ngoài các animation trong bảng biểu cảm. */
const BASE_ANIMS = ['Idle', 'Walk', 'Sleep', 'Hurt', 'Hop', 'Rotate'];
/** Chân dung luôn tải. Happy: màn Làm quen hiện khi bắt được (Encounter.caught). */
const BASE_PORTRAITS = ['Normal', 'Happy'];

const missing = [];
/** Thiếu ở dạng tiến hóa nhưng game có dự phòng (Idle, Normal): chỉ cảnh báo. */
const softMissing = [];
/** Dạng tiến hóa bắt buộc phải có những thứ này. */
const FORM_REQUIRED_ANIMS = ['Idle', 'Walk'];
const FORM_REQUIRED_PORTRAITS = ['Normal'];

// ---------------------------------------------------------------------------
// 1. Đọc danh sách Pokémon và bảng biểu cảm từ src/config/pokemon.ts
// ---------------------------------------------------------------------------
async function readPokemonConfig() {
  const src = await readFile(join(ROOT, 'src', 'config', 'pokemon.ts'), 'utf8');
  const start = src.indexOf('export const POKEMON:');
  const end = src.indexOf('\n];', start);
  if (start < 0 || end < 0) throw new Error('Không tìm thấy mảng POKEMON trong pokemon.ts');
  const body = src.slice(start, end);

  const heads = [...body.matchAll(/id:\s*'([a-z0-9_]+)',\s*name:\s*'([^']+)',\s*dex:\s*'(\d{4})'/g)];
  if (heads.length === 0) throw new Error('Không đọc được Pokémon nào trong pokemon.ts');

  return heads.map((m, i) => {
    const block = body.slice(m.index, i + 1 < heads.length ? heads[i + 1].index : body.length);
    const pairs = [...block.matchAll(/\[\s*'([\w-]+)'\s*,\s*'([\w-]+)'\s*\]/g)].map((p) => [p[1], p[2]]);
    const extra = block.match(/meadowAnims:\s*\[([^\]]*)\]/)?.[1] ?? '';
    const meadowAnims = [...extra.matchAll(/'([\w-]+)'/g)].map((x) => x[1]);
    return {
      id: m[1],
      name: m[2],
      dex: m[3],
      portraits: unique([...BASE_PORTRAITS, ...pairs.map((p) => p[0])]),
      anims: unique([...BASE_ANIMS, ...pairs.map((p) => p[1]), ...meadowAnims]),
    };
  });
}

/** Mảng FORMS trong src/config/evolution.ts: mỗi dạng lấy bảng biểu cảm của loài gốc. */
async function readFormsConfig(list) {
  const src = await readFile(join(ROOT, 'src', 'config', 'evolution.ts'), 'utf8');
  const start = src.indexOf('export const FORMS:');
  const end = src.indexOf('\n];', start);
  if (start < 0 || end < 0) throw new Error('Không tìm thấy mảng FORMS trong evolution.ts');
  const body = src.slice(start, end);
  const rows = [...body.matchAll(/id:\s*'([a-z0-9_]+)',\s*name:\s*'([^']+)',\s*dex:\s*'(\d{4})',\s*base:\s*'([a-z0-9_]+)'/g)];
  return rows.map((m) => {
    const base = list.find((p) => p.id === m[4]);
    if (!base) throw new Error(`Dạng ${m[1]} có base '${m[4]}' không có trong pokemon.ts`);
    return { id: m[1], name: m[2], dex: m[3], base: base.id, soft: true, portraits: base.portraits, anims: base.anims };
  });
}

// ---------------------------------------------------------------------------
// 2. Tải file
// ---------------------------------------------------------------------------
async function download(path, { binary = false, optional = false } = {}) {
  const url = REPO + path;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url);
      if (res.status === 404) {
        (optional ? softMissing : missing).push(path);
        return null;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return binary ? Buffer.from(await res.arrayBuffer()) : await res.text();
    } catch (err) {
      if (attempt === 3) throw new Error(`Không tải được ${url}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  return null;
}

/** Chạy các hàm async với số luồng giới hạn. */
async function pool(tasks, limit = 8) {
  const results = new Array(tasks.length);
  let next = 0;
  async function worker() {
    while (next < tasks.length) {
      const i = next++;
      results[i] = await tasks[i]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

// ---------------------------------------------------------------------------
// 3. Đọc AnimData.xml, PNG, credits
// ---------------------------------------------------------------------------
function parseAnimData(xml) {
  const anims = {};
  for (const block of xml.matchAll(/<Anim>([\s\S]*?)<\/Anim>/g)) {
    const text = block[1];
    const tag = (name) => text.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1]?.trim();
    const name = tag('Name');
    if (!name) continue;
    anims[name] = {
      copyOf: tag('CopyOf') ?? null,
      frameWidth: Number(tag('FrameWidth') ?? 0),
      frameHeight: Number(tag('FrameHeight') ?? 0),
      durations: [...text.matchAll(/<Duration>(\d+)<\/Duration>/g)].map((d) => Number(d[1])),
    };
  }
  return anims;
}

/** Thẻ CopyOf: animation dùng lại ảnh và dữ liệu của animation khác. */
function resolveCopy(animData, name) {
  const seen = new Set();
  let cur = name;
  while (animData[cur]?.copyOf) {
    if (seen.has(cur)) throw new Error(`CopyOf vòng lặp ở ${name}`);
    seen.add(cur);
    cur = animData[cur].copyOf;
  }
  return animData[cur] ? cur : null;
}

function pngSize(buf) {
  const sig = '89504e470d0a1a0a';
  if (buf.subarray(0, 8).toString('hex') !== sig) throw new Error('Không phải file PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/** credit_names.txt: Name \t Discord \t Contact */
function parseCreditNames(text) {
  const byKey = new Map();
  for (const line of text.split(/\r?\n/).slice(1)) {
    const [name, discord, contact] = line.split('\t');
    if (!name) continue;
    const entry = { name: name.trim(), contact: /^https?:\/\//.test(contact ?? '') ? contact.trim() : null };
    if (discord) byKey.set(normalizeAuthor(discord), entry);
    byKey.set(normalizeAuthor(name), entry);
  }
  return byKey;
}

function normalizeAuthor(s) {
  const id = s.match(/^<@!?(\d+)>$/)?.[1];
  return id ? `discord:${id}` : `name:${s.trim().toLowerCase()}`;
}

/**
 * credits.txt: ngày \t người vẽ \t CUR/OLD \t giấy phép \t các file đã vẽ.
 * Chỉ ghi công người có đóng góp đang dùng (CUR) cho các file game này tải về.
 */
function parseCredits(text, usedItems, names) {
  const byAuthor = new Map();
  for (const line of text.split(/\r?\n/)) {
    const [, author, status, license, items] = line.split('\t');
    if (!author || status !== 'CUR') continue;
    const list = (items ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const used = list.filter((it) => usedItems.includes(it));
    if (list.length > 0 && used.length === 0) continue;
    const who = names.get(normalizeAuthor(author)) ?? { name: author, contact: null };
    const prev = byAuthor.get(who.name) ?? { name: who.name, contact: who.contact, items: [], licenses: [] };
    prev.items = unique([...prev.items, ...used]);
    if (license && !prev.licenses.includes(license)) prev.licenses.push(license);
    byAuthor.set(who.name, prev);
  }
  return [...byAuthor.values()];
}

function unique(arr) {
  return [...new Set(arr)];
}

// ---------------------------------------------------------------------------
// 4. Chạy
// ---------------------------------------------------------------------------
async function main() {
  const list = await readPokemonConfig();
  console.log(`Đọc được ${list.length} Pokémon: ${list.map((p) => p.name).join(', ')}`);
  const forms = await readFormsConfig(list);
  console.log(`Và ${forms.length} dạng tiến hóa: ${forms.map((p) => p.name).join(', ')}`);

  const creditNamesText = await download('credit_names.txt');
  if (!creditNamesText) fail();
  const names = parseCreditNames(creditNamesText);

  const files = new Map(); // đường dẫn trong kho -> Buffer
  const manifest = {
    source: 'https://github.com/PMDCollab/SpriteCollab',
    note: 'Sinh tự động bởi scripts/fetch-assets.mjs. Đường dẫn tính từ public/assets/pmd/. Duration tính theo 1/60 giây.',
    pokemon: {},
  };
  const credits = {
    site: 'https://sprites.pmdcollab.org/',
    repo: 'https://github.com/PMDCollab/SpriteCollab',
    license: 'CC BY-NC 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0/',
    pokemon: [],
  };

  for (const p of [...list, ...forms]) {
    /** Với dạng tiến hóa, chỉ Idle, Walk, Normal là bắt buộc. */
    const optAnim = (a) => Boolean(p.soft) && !FORM_REQUIRED_ANIMS.includes(a);
    const optPortrait = (e) => Boolean(p.soft) && !FORM_REQUIRED_PORTRAITS.includes(e);
    process.stdout.write(`  ${p.dex} ${p.name.padEnd(11)} `);
    const xml = await download(`sprite/${p.dex}/AnimData.xml`);
    if (!xml) {
      console.log('thiếu AnimData.xml');
      continue;
    }
    const animData = parseAnimData(xml);

    // Animation: xử lý CopyOf, mỗi ảnh gốc chỉ tải một lần
    const animEntries = {};
    const sheetNames = new Set();
    for (const anim of p.anims) {
      const src = resolveCopy(animData, anim);
      if (!src) {
        (optAnim(anim) ? softMissing : missing).push(`sprite/${p.dex}/AnimData.xml: không có animation "${anim}"`);
        continue;
      }
      sheetNames.add(src);
      animEntries[anim] = { src };
    }
    const sheetList = [...sheetNames];
    const sheetBufs = await pool(sheetList.map((s) => () => download(`sprite/${p.dex}/${s}-Anim.png`, { binary: true })));
    const sheets = new Map();
    sheetList.forEach((s, i) => {
      if (!sheetBufs[i]) return;
      const path = `sprite/${p.dex}/${s}-Anim.png`;
      files.set(path, sheetBufs[i]);
      sheets.set(s, { path, ...pngSize(sheetBufs[i]) });
    });

    const anims = {};
    for (const [anim, { src }] of Object.entries(animEntries)) {
      const sheet = sheets.get(src);
      if (!sheet) continue;
      const d = animData[src];
      const cols = sheet.width / d.frameWidth;
      const rows = sheet.height / d.frameHeight;
      if (!Number.isInteger(cols) || !Number.isInteger(rows)) {
        missing.push(`${sheet.path}: ảnh ${sheet.width}x${sheet.height} không chia hết cho khung ${d.frameWidth}x${d.frameHeight}`);
        continue;
      }
      if (d.durations.length !== cols) {
        console.warn(`\n    Cảnh báo: ${p.name} ${anim} có ${d.durations.length} duration nhưng ${cols} cột`);
      }
      anims[anim] = {
        file: sheet.path,
        frameWidth: d.frameWidth,
        frameHeight: d.frameHeight,
        durations: d.durations,
        cols,
        rows,
        ...(src !== anim ? { copyOf: src } : {}),
      };
    }

    // Chân dung
    const portraitBufs = await pool(p.portraits.map((e) => () => download(`portrait/${p.dex}/${e}.png`, { binary: true, optional: optPortrait(e) })));
    const portraits = {};
    p.portraits.forEach((e, i) => {
      if (!portraitBufs[i]) return;
      const path = `portrait/${p.dex}/${e}.png`;
      files.set(path, portraitBufs[i]);
      portraits[e] = path;
    });

    // Ghi công
    const [spriteCredits, portraitCredits] = await Promise.all([
      download(`sprite/${p.dex}/credits.txt`),
      download(`portrait/${p.dex}/credits.txt`),
    ]);
    credits.pokemon.push({
      id: p.id,
      ...(p.base ? { base: p.base } : {}),
      name: p.name,
      dex: p.dex,
      sprite: spriteCredits ? parseCredits(spriteCredits, sheetList, names) : [],
      portrait: portraitCredits ? parseCredits(portraitCredits, p.portraits, names) : [],
    });

    manifest.pokemon[p.id] = { dex: p.dex, name: p.name, ...(p.base ? { base: p.base } : {}), anims, portraits };
    console.log(`${Object.keys(anims).length} animation, ${Object.keys(portraits).length} chân dung`);
  }

  if (softMissing.length) {
    console.warn('\nDạng tiến hóa thiếu biểu cảm (game dùng Idle / Normal thay):');
    for (const m of softMissing) console.warn(`  - ${m}`);
  }
  if (missing.length) fail();

  // Ghi ra đĩa: xóa ảnh cũ để không sót file thừa khi đổi bảng biểu cảm
  await rm(join(OUT, 'sprite'), { recursive: true, force: true });
  await rm(join(OUT, 'portrait'), { recursive: true, force: true });
  for (const [path, buf] of files) {
    const dest = join(OUT, ...path.split('/'));
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, buf);
  }
  await writeFile(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  await writeFile(join(OUT, 'credits.json'), JSON.stringify(credits, null, 2) + '\n');

  const kb = [...files.values()].reduce((s, b) => s + b.length, 0) / 1024;
  console.log(`\nXong: ${files.size} ảnh (${kb.toFixed(0)} KB) trong public/assets/pmd/`);
  console.log('Đã ghi manifest.json và credits.json');
}

function fail() {
  console.error('\nThiếu file trên PMDCollab:');
  for (const m of missing) console.error(`  - ${m}`);
  console.error('\nSửa bảng biểu cảm trong src/config/pokemon.ts (và docs/SPEC.md) rồi chạy lại.');
  process.exit(1);
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
