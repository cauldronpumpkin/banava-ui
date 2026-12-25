// Sends what publish/build.mjs made to the Cloud Storage bucket Banava reads:
//   STYLES_TOKEN="$(gcloud auth print-access-token)" node publish/upload.mjs publish/out
// It writes styles/files/<name>, each once, and styles/catalog.json, the list of everything ever sent.
// It deletes nothing. styles/index.json, the list of what users get, is for Banava's admin page alone:
// it is never read or written here.
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const BUCKET = "banava-41fa1.firebasestorage.app";
const CATALOG = "styles/catalog.json";
const FOR_GOOD = "public, max-age=31536000, immutable";
const token = (process.env.STYLES_TOKEN || "").trim();
const hide = (text) => (token ? String(text).replaceAll(token, "***") : String(text));
const stop = (why) => { console.error(hide(why)); process.exit(1); };

// Another address is for the test's fake storage only, so the token can't be sent anywhere else.
const API = process.env.STYLES_API || "https://storage.googleapis.com";
if (process.env.STYLES_API && !/^http:\/\/127\.0\.0\.1:\d+$/.test(API)) stop("STYLES_API is for the test only");
if (!process.argv[2]) stop("Give the folder publish/build.mjs wrote");
if (!/^[\x21-\x7e]+$/.test(token)) stop("Set STYLES_TOKEN to an access token, such as from: gcloud auth print-access-token");
const folder = process.argv[2];

const sha = (data) => createHash("sha256").update(data).digest("hex");
const call = async (url, options = {}) => fetch(API + url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(120000) });
const failed = async (what, answer) => new Error(`${what}: ${answer.status} ${(await answer.text()).slice(0, 500)}`);
const object = (name) => `/storage/v1/b/${BUCKET}/o/${encodeURIComponent(name)}`;

/** A stored file's bytes, of one generation when given, or null when there is none. */
const get = async (name, generation) => {
  const answer = await call(`${object(name)}?alt=media${generation ? `&generation=${generation}` : ""}`);
  if (answer.status === 404) return null;
  if (!answer.ok) throw await failed(`Reading ${name}`, answer);
  return Buffer.from(await answer.arrayBuffer());
};

/** Writes a file only if the stored one has this generation (0: there is none). False when it doesn't. */
const put = async (name, data, contentType, cacheControl, generation) => {
  const edge = randomUUID();
  const body = Buffer.concat([
    Buffer.from(`--${edge}\r\nContent-Type: application/json; charset=utf-8\r\n\r\n${JSON.stringify({ name, contentType, cacheControl })}\r\n--${edge}\r\nContent-Type: ${contentType}\r\n\r\n`),
    data,
    Buffer.from(`\r\n--${edge}--\r\n`),
  ]);
  const answer = await call(`/upload/storage/v1/b/${BUCKET}/o?uploadType=multipart&ifGenerationMatch=${generation}`, { method: "POST", headers: { "Content-Type": `multipart/related; boundary=${edge}` }, body });
  if (answer.status === 412) return false;
  // Storage may refuse an identity that can only add files before it looks at the condition.
  if (answer.status === 403 && generation === 0 && await get(name)) return false;
  if (!answer.ok) throw await failed(`Writing ${name}`, answer);
  await answer.arrayBuffer();
  console.log(`wrote ${name}`);
  return true;
};

const made = JSON.parse(readFileSync(join(folder, "new.json"), "utf8"));

/** A built file's bytes, checked against what new.json says. */
const local = (file) => {
  if (!/^[a-z0-9][a-z0-9.-]*$/.test(file.path)) throw new Error(`${file.path} is not a file name`);
  const data = readFileSync(join(folder, "files", file.path));
  if (sha(data) !== file.sha256 || data.length !== file.bytes) throw new Error(`${file.path} is not what new.json says; build again`);
  return data;
};
const type = (path) => (path.endsWith(".json") ? "application/json" : path.endsWith(".webp") ? "image/webp" : "text/plain; charset=utf-8");
const released = (path) => new Error(`${path} was released with other code; give it a new version`);

/** Sends a file that has to be the same every time it is made: a pack, a page or a guide. */
const exact = async (file) => {
  const name = `styles/files/${file.path}`;
  if (await put(name, local(file), type(file.path), FOR_GOOD, 0)) return;
  const stored = await get(name);
  if (!stored || sha(stored) !== file.sha256) throw released(file.path);
};

/** Sends a picture. Two pictures of one page differ a little, so one that is already there stays. */
const picture = async (file) => {
  const name = `styles/files/${file.path}`;
  if (await put(name, local(file), type(file.path), FOR_GOOD, 0)) return file;
  const stored = await get(name);
  if (!stored) throw new Error(`${name} is there and can't be read; run again`);
  return { path: file.path, sha256: sha(stored), bytes: stored.length };
};

/** The catalog as stored, with its generation; an empty one before the first upload. */
const read = async () => {
  const answer = await call(object(CATALOG));
  if (answer.status === 404) return { generation: 0, text: "", catalog: { format: 1, guides: [], styles: [] } };
  if (!answer.ok) throw await failed(`Reading ${CATALOG}`, answer);
  const { generation } = await answer.json();
  const data = await get(CATALOG, generation);
  if (!data) return null; // Replaced between the two reads.
  const text = data.toString("utf8"), catalog = JSON.parse(text);
  if (catalog.format !== 1) throw new Error(`${CATALOG} has a format this script doesn't know`);
  return { generation, text, catalog };
};

/** Versions as numbers, newest first. */
const newer = (a, b) => {
  const [one, two] = [a, b].map((version) => version.split(".").map(Number));
  return two[0] - one[0] || two[1] - one[1] || two[2] - one[2];
};

/** One try: true when the catalog holds everything, false when it changed meanwhile. */
const send = async () => {
  const now = await read();
  if (!now) return false;
  const { guides, styles } = now.catalog;
  const guideOf = (one) => guides.find((old) => old.version === one.version);
  const styleOf = (one) => styles.find((old) => old.name === one.name && old.version === one.version);
  // What the catalog already has is never sent again, and has to be what was built. All of it is looked at before anything is sent.
  for (const one of made.guides) if (guideOf(one) && guideOf(one).file.sha256 !== one.file.sha256) throw released(one.file.path);
  for (const one of made.styles) for (const kind of ["pack", "page"]) if (styleOf(one) && styleOf(one)[kind].sha256 !== one[kind].sha256) throw released(one[kind].path);

  const added = [];
  for (const one of made.guides) if (!guideOf(one)) {
    await exact(one.file);
    guides.push(one);
    added.push(`guide ${one.version}`);
  }
  for (const one of made.styles) if (!styleOf(one)) {
    await exact(one.pack);
    await exact(one.page);
    styles.push({ ...one, picture: await picture(one.picture), pictureDark: await picture(one.pictureDark) });
    added.push(`${one.name} ${one.version}`);
  }
  guides.sort((a, b) => newer(a.version, b.version));
  styles.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : newer(a.version, b.version)));
  const text = JSON.stringify(now.catalog, null, 1) + "\n";
  if (text === now.text) { console.log("Nothing new: the catalog already has every version"); return true; }
  // The catalog goes last, so everything it names is there.
  if (!await put(CATALOG, Buffer.from(text), "application/json", "no-cache", now.generation)) return false;
  console.log(`Added to the catalog: ${added.join(", ")}`);
  return true;
};

try {
  let done = false;
  for (let tries = 0; !done && tries < 5; tries++) {
    if (tries) console.log("The catalog changed meanwhile; reading it again");
    done = await send();
  }
  if (!done) stop("The catalog kept changing; run this again later");
} catch (error) {
  stop(error.cause ? `${error.message}: ${error.cause.message}` : error.message);
}
