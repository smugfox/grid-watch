// Checks the design system docs in dsds/. Run: pnpm dsds
//
// 1. The reference DSDS validator (design-system-documentation-schema, the same
//    version as the docs), in --strict mode: the 0.25.1 schema plus every
//    semantic rule, DSDS-01 to DSDS-11, DSDS-24 and DSDS-25, with warnings as
//    errors. All files run together, so refs across files resolve.
// 2. Every document is also checked against the vendored schema in
//    schema/dsds.bundled.schema.json, so the docs can't drift from it.
// 3. What the reference validator skips on purpose, because it stays inside
//    dsds/: each component's source file (read from the system's
//    sourceRoot), and each token's DTCG path in tokens/grid-watch.tokens.json.
// 4. The token entries and the DTCG file are up to date with app/globals.css.
//
// The advisory linter runs last. Its findings are printed, never fatal.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DSDS = path.join(ROOT, "dsds");
const PKG = path.join(ROOT, "node_modules", "design-system-documentation-schema");
const files = globSync("**/*.dsds.json", { cwd: DSDS }).sort().map((f) => path.join(DSDS, f));
const rel = (f) => path.relative(ROOT, f);
let failures = 0;
const fail = (msg) => {
  failures++;
  console.error(`✗ ${msg}`);
};

// 1. Reference validator.
const ref = spawnSync(process.execPath, [path.join(PKG, "scripts/validate/validate.js"), "--strict", "--json", ...files], { encoding: "utf8" });
const report = JSON.parse(ref.stdout);
for (const file of report.files) {
  for (const f of file.findings) fail(`${file.file} ${f.rule ?? "schema"} ${f.pointer}: ${f.message}`);
}
console.log(`${report.ok ? "✓" : "✗"} reference validator ${JSON.parse(readFileSync(path.join(PKG, "package.json"), "utf8")).version}, strict: ${report.summary.files} files, ${report.summary.errors} errors, ${report.summary.warnings} warnings`);
if (!report.ok && failures === 0) fail("reference validator failed");

// 2. Vendored schema.
const schema = JSON.parse(readFileSync(path.join(ROOT, "schema", "dsds.bundled.schema.json"), "utf8"));
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const validateBase = ajv.compile(schema);
// A file with no schemaVersion is one entry (spec §2.3), checked against the schema that routes by kind.
const validateEntry = ajv.getSchema(`${schema.$defs["entries/entry"].$id}#/$defs/dispatch`);
const docs = files.map((f) => ({ file: f, doc: JSON.parse(readFileSync(f, "utf8")) }));
let schemaOk = 0;
for (const { file, doc } of docs) {
  const validate = doc.schemaVersion ? validateBase : validateEntry;
  if (validate(doc)) schemaOk++;
  else for (const e of validate.errors.slice(0, 5)) fail(`${rel(file)} ${e.instancePath || "/"} ${e.message}`);
  if (doc.schemaVersion && !schema.$id.includes(`/v${doc.schemaVersion}/`)) fail(`${rel(file)} is ${doc.schemaVersion} but the vendored schema is ${schema.$id}`);
}
console.log(`✓ vendored schema: ${schemaOk} of ${docs.length} documents`);

// 3. Paths outside dsds/.
const entriesOf = (doc) => (doc.schemaVersion ? doc.entries : [doc]);
const all = docs.flatMap(({ file, doc }) => entriesOf(doc).map((e) => ({ file, e })));
const system = all.find(({ e }) => e.kind === "system");
const sourceRoot = path.resolve(path.dirname(system.file), system.e.metadata.sourceRoot ?? ".");
const dtcgCache = new Map();
let sources = 0;
for (const { file, e } of all) {
  for (const s of e.kind === "component" ? [e.source].flat() : []) {
    const href = typeof s === "string" ? s : s.href;
    if (!existsSync(path.join(sourceRoot, href))) fail(`${rel(file)} ${e.id}: source ${href} not found`);
    else sources++;
  }
  if ((e.kind === "token" || e.kind === "theme") && e.source) {
    const [href, pointer] = e.source.split("#");
    const target = path.resolve(path.dirname(file), href);
    if (!existsSync(target)) {
      fail(`${rel(file)} ${e.id}: source ${href} not found`);
      continue;
    }
    if (!dtcgCache.has(target)) dtcgCache.set(target, JSON.parse(readFileSync(target, "utf8")));
    if (pointer) {
      let node = dtcgCache.get(target);
      for (const seg of pointer.split("/").filter(Boolean)) node = node?.[seg];
      if (node?.$value === undefined) fail(`${rel(file)} ${e.id}: no token at ${pointer} in ${href}`);
      else sources++;
    }
  }
  for (const r of e.refs ?? []) {
    if ((r.rel === "source" || r.rel === "file") && r.href && !/^[a-z]+:/.test(r.href)) {
      if (!existsSync(path.resolve(path.dirname(file), r.href.split("#")[0]))) fail(`${rel(file)} ${e.id}: ref ${r.href} not found`);
    }
  }
}
console.log(`✓ ${sources} component sources and token paths outside dsds/ resolve`);

// 4. Tokens up to date.
try {
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "build-tokens.mjs"), "--check"], { stdio: "inherit" });
} catch {
  failures++;
}

// Advisory lint, never fatal.
const lint = spawnSync(process.execPath, [path.join(PKG, "scripts/validate/lint-docs.js"), ...files], { encoding: "utf8" });
console.log(lint.stdout.trim().split("\n").at(-1).trim());

if (failures) {
  console.error(`\n${failures} problem(s)`);
  process.exit(1);
}
console.log("\nAll DSDS checks passed.");
