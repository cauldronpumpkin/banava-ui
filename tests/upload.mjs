// Tries publish/upload.mjs against a small fake storage server on this computer. Nothing leaves it.
//   node tests/upload.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { root } from "../spec/parts.mjs";

const TOKEN = "secret-token-123", BUCKET = "banava-41fa1.firebasestorage.app";
const sha = (data) => createHash("sha256").update(data).digest("hex");
const FILES = `/storage/v1/b/${BUCKET}/o/`, UPLOAD = `/upload/storage/v1/b/${BUCKET}/o`;

/* The fake storage: what it holds, every name it was asked for, every write, and a hook to make trouble. */
const stored = new Map(), asked = [], writes = [];
let generation = 100, trouble = () => 0;
const keep = (name, data, meta = {}) => stored.set(name, { data, meta, generation: String(++generation) });

const server = createServer(async (request, answer) => {
  const parts = [];
  for await (const part of request) parts.push(part);
  const body = Buffer.concat(parts), url = new URL(request.url, "http://x");
  const reply = (status, data = "") => { answer.writeHead(status); answer.end(data); };
  if (request.headers.authorization !== `Bearer ${TOKEN}`) return reply(401, "no token");
  if (request.method === "GET" && url.pathname.startsWith(FILES)) {
    const name = decodeURIComponent(url.pathname.slice(FILES.length));
    asked.push(name);
    const has = stored.get(name), wanted = url.searchParams.get("generation");
    if (!has || (wanted && wanted !== has.generation)) return reply(404, "not found");
    return reply(200, url.searchParams.get("alt") === "media" ? has.data : JSON.stringify({ name, generation: has.generation }));
  }
  if (request.method === "POST" && url.pathname === UPLOAD) {
    const edge = /boundary=(.+)$/.exec(request.headers["content-type"])[1];
    const head = body.indexOf("\r\n\r\n") + 4, middle = body.indexOf(`\r\n--${edge}\r\n`, head);
    const meta = JSON.parse(body.subarray(head, middle));
    const data = body.subarray(body.indexOf("\r\n\r\n", middle + 4) + 4, body.lastIndexOf(`\r\n--${edge}--`));
    asked.push(meta.name);
    const status = trouble(meta.name);
    // It repeats the token back, to see that the script never prints it.
    if (status === 403) return reply(403, "may not overwrite");
    if (status) return reply(status, `broken, you sent ${request.headers.authorization}`);
    const match = url.searchParams.get("ifGenerationMatch");
    assert.ok(match !== null, "every write has a condition");
    if (match !== (stored.get(meta.name)?.generation ?? "0")) return reply(412, "precondition");
    keep(meta.name, Buffer.from(data), meta);
    writes.push(meta.name);
    return reply(200, "{}");
  }
  assert.fail(`unexpected ${request.method} ${request.url}`);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const work = mkdtempSync(join(tmpdir(), "upload-test-"));
let folders = 0;
/** A folder as publish/build.mjs makes it, for some [name, version]; `code` changes packs, `shot` changes pictures. */
const built = (styles, { code = "one", shot = "one", guide = "1.0.0" } = {}) => {
  const out = join(work, String(++folders));
  mkdirSync(join(out, "files"), { recursive: true });
  const put = (path, text) => { writeFileSync(join(out, "files", path), text); return { path, sha256: sha(text), bytes: Buffer.byteLength(text) }; };
  const made = {
    format: 1,
    guides: [{ version: guide, file: put(`guide-${guide}.json`, `{"guide":"${guide}"}`) }],
    styles: styles.map(([name, version]) => ({
      name, title: name, look: "Plain: a test", version, guide, palettes: [],
      pack: put(`${name}-${version}.json`, `{"pack":"${name} ${version} ${code}"}`),
      page: put(`${name}-${version}-page.txt`, `page of ${name} ${version}`),
      picture: put(`${name}-${version}-light.webp`, `light ${name} ${shot}`),
      pictureDark: put(`${name}-${version}-dark.webp`, `dark ${name} ${shot}`),
    })),
  };
  writeFileSync(join(out, "new.json"), JSON.stringify(made));
  return out;
};

let printed = "";
const upload = (folder, env = {}) => new Promise((done) => {
  const run = spawn(process.execPath, [join(root, "publish/upload.mjs"), folder], { env: { ...process.env, STYLES_API: `http://127.0.0.1:${server.address().port}`, STYLES_TOKEN: `${TOKEN}\n`, ...env } });
  let out = "";
  for (const stream of [run.stdout, run.stderr]) stream.on("data", (data) => { out += data; printed += data; });
  run.on("close", (status) => done({ status, out }));
});
const works = async (folder) => { const run = await upload(folder); assert.equal(run.status, 0, run.out); return run; };
const catalog = () => JSON.parse(stored.get("styles/catalog.json").data);
const style = (name, version) => catalog().styles.find((one) => one.name === name && one.version === version);
/** Everything the catalog names is stored, with the hash and size it says. */
const sound = () => {
  const all = catalog();
  for (const file of [...all.guides.map((one) => one.file), ...all.styles.flatMap((one) => [one.pack, one.page, one.picture, one.pictureDark])]) {
    const has = stored.get(`styles/files/${file.path}`);
    assert.ok(has, `${file.path} is stored`);
    assert.deepEqual([sha(has.data), has.data.length], [file.sha256, file.bytes], file.path);
  }
};
const step = (what) => console.log(`ok: ${what}`);

try {
  const list = Buffer.from('{"what":"users get"}');
  keep("styles/index.json", list);

  const first = built([["drift", "1.9.0"], ["fold", "1.0.0"]]);
  await works(first);
  sound();
  assert.deepEqual(writes.at(-1), "styles/catalog.json", "the catalog goes last");
  assert.equal(writes.length, 10);
  const meta = (name) => [stored.get(name).meta.contentType, stored.get(name).meta.cacheControl];
  const forGood = "public, max-age=31536000, immutable";
  assert.deepEqual(meta("styles/files/drift-1.9.0.json"), ["application/json", forGood]);
  assert.deepEqual(meta("styles/files/drift-1.9.0-page.txt"), ["text/plain; charset=utf-8", forGood]);
  assert.deepEqual(meta("styles/files/drift-1.9.0-dark.webp"), ["image/webp", forGood]);
  assert.deepEqual(meta("styles/catalog.json"), ["application/json", "no-cache"]);
  step("first upload");

  writes.length = 0;
  await works(built([["drift", "1.9.0"], ["fold", "1.0.0"]], { shot: "two" }));
  assert.deepEqual(writes, []);
  step("a second run changes nothing, though its pictures differ");

  const before = stored.get("styles/catalog.json").data;
  const changed = await upload(built([["drift", "1.9.0"], ["fold", "1.0.0"]], { code: "two" }));
  assert.equal(changed.status, 1);
  assert.match(changed.out, /drift-1\.9\.0\.json was released with other code; give it a new version/);
  assert.deepEqual(writes, []);
  assert.equal(stored.get("styles/catalog.json").data, before);
  step("changed code under an old version is refused");

  await works(built([["drift", "1.10.0"], ["fold", "1.0.0"]]));
  sound();
  assert.deepEqual(catalog().styles.map((one) => `${one.name} ${one.version}`), ["drift 1.10.0", "drift 1.9.0", "fold 1.0.0"]);
  step("a new version is added, newest first by number");

  // Somebody else adds a version just before this run writes the catalog.
  let once = true;
  trouble = (name) => {
    if (name === "styles/catalog.json" && once) {
      once = false;
      const other = catalog();
      other.styles.push({ ...style("fold", "1.0.0"), name: "other" });
      keep(name, Buffer.from(JSON.stringify(other)));
    }
    return 0;
  };
  const retried = await works(built([["etch", "1.0.0"]]));
  assert.match(retried.out, /changed meanwhile/);
  assert.ok(style("etch", "1.0.0") && style("other", "1.0.0"), "both runs' versions are there");
  sound();
  step("a catalog that changed meanwhile is read again");

  // A run that breaks off after one picture, and one that can't write the catalog.
  for (const at of ["styles/files/fan-1.0.0-dark.webp", "styles/catalog.json"]) {
    trouble = (name) => (name === at ? 500 : 0);
    const broken = await upload(built([["fan", "1.0.0"]], { shot: "first" }));
    assert.equal(broken.status, 1);
    assert.match(broken.out, /500 broken, you sent Bearer \*\*\*/);
    assert.equal(style("fan", "1.0.0"), undefined);
  }
  trouble = () => 0;
  writes.length = 0;
  await works(built([["fan", "1.0.0"]], { shot: "second" }));
  assert.deepEqual(writes, ["styles/catalog.json"], "the pictures that were left stay");
  sound();
  step("an interrupted run is finished by the next one");

  // An identity that may only add files is told 403, not 412, about one that is there.
  keep("styles/files/fold-2.0.0.json", Buffer.from('{"pack":"fold 2.0.0 one"}'));
  trouble = (name) => (name === "styles/files/fold-2.0.0.json" ? 403 : 0);
  await works(built([["fold", "2.0.0"]]));
  sound();
  trouble = () => 0;
  step("a file that is there is also found after a 403");

  // Left over without a catalog entry, and then built from other code.
  keep("styles/files/inlay-1.0.0.json", Buffer.from("something else"));
  const left = await upload(built([["inlay", "1.0.0"]]));
  assert.equal(left.status, 1);
  assert.match(left.out, /inlay-1\.0\.0\.json was released with other code/);
  step("a left-over file with other code is refused");

  const away = await upload(first, { STYLES_API: "https://example.com" });
  assert.match(away.out, /for the test only/);
  const bad = await upload(first, { STYLES_TOKEN: `${TOKEN}\nmore` });
  assert.equal(bad.status, 1);
  const wrong = await upload(first, { STYLES_TOKEN: "another-token" });
  assert.match(wrong.out, /401/);
  step("the token only goes to storage, and a wrong one stops the run");

  assert.ok(!asked.includes("styles/index.json"));
  assert.deepEqual(stored.get("styles/index.json").data, list);
  assert.ok(asked.every((name) => name === "styles/catalog.json" || name.startsWith("styles/files/")), "nothing outside its two places");
  step("index.json is never touched");

  assert.ok(!printed.includes(TOKEN));
  step("the token is never printed");
} finally {
  server.close();
  rmSync(work, { recursive: true, force: true });
}
console.log("No problems");
