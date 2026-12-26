// Lays out what Cloudflare sends by itself (made/public) and notes which version of the server and of the pages this is.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild"; // comes with wrangler

const HERE = dirname(fileURLToPath(import.meta.url)), REPO = join(HERE, ".."), MADE = join(HERE, "made"), PUBLIC = join(MADE, "public");
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(dir, f.name)) : [join(dir, f.name)]));

if (process.env.IMJANG_TRIAL) process.exit(0); // test/ uses what is there

rmSync(MADE, { recursive: true, force: true });
mkdirSync(PUBLIC, { recursive: true });
cpSync(join(REPO, "web_mobile/assets"), join(PUBLIC, "mobile/assets"), { recursive: true });
cpSync(join(REPO, "web/assets"), join(PUBLIC, "assets"), { recursive: true });
// Not as .html: Pages would send /index.html on to / by itself, and answer every unknown address with it
mkdirSync(join(PUBLIC, "pages"));
copyFileSync(join(REPO, "web_mobile/index.html"), join(PUBLIC, "pages/home.txt"));
copyFileSync(join(REPO, "web/index.html"), join(PUBLIC, "pages/desktop.txt"));

const files = walk(PUBLIC), large = files.filter((f) => statSync(f).size > 25 * 1024 * 1024);
if (large.length || files.length > 100_000) throw new Error(`too large for Cloudflare: ${large.join(", ") || files.length + " files"}`);

const tags = new Set();
for (const f of files) if (/\.(js|txt|css|json)$/.test(f)) {
  const text = readFileSync(f, "utf8");
  for (const [, tag] of text.matchAll(/[?&]v=([\w.-]+)/g)) tags.add(tag);
  for (const [, tag] of text.matchAll(/_VER\s*=\s*"([\w.-]+)"/g)) tags.add(tag);
}

// What the container is made of, line ends aside, so that Windows and Linux agree
const inside = [...walk(join(REPO, "server")), ...walk(join(REPO, "reports")), ...readdirSync(REPO).filter((f) => /^(requirements\.txt|complexes.*\.json|richgo_mapping\.json|market_history\.json)$/.test(f)).map((f) => join(REPO, f)), join(HERE, "Dockerfile")]
  .filter((f) => !f.includes("__pycache__")).map((f) => [relative(REPO, f).replaceAll("\\", "/"), f]).sort(([a], [b]) => (a < b ? -1 : 1));
const sum = createHash("sha256");
for (const [name, f] of inside) sum.update(name + "\0").update(readFileSync(f, "utf8").replaceAll("\r\n", "\n")).update("\0");
const code = sum.digest("hex").slice(0, 16);

writeFileSync(join(MADE, "build.js"), `export const CODE = ${JSON.stringify(code)};\nexport const TAGS = ${JSON.stringify([...tags].sort())};\n`);
// The front door as Pages wants it: one file beside the others. A plain Worker must not send it as a file
await build({ entryPoints: [join(HERE, "front.js")], outfile: join(PUBLIC, "_worker.js"), bundle: true, format: "esm", logLevel: "error" });
writeFileSync(join(PUBLIC, ".assetsignore"), "_worker.js\n");
console.log(`${files.length} files, ${tags.size} tags, server ${code}`);
