import fs from "node:fs";
import path from "node:path";
import { compilePack, extractPack } from "@foundryvtt/foundryvtt-cli";

const mode = process.argv[2];
if (mode !== "pack" && mode !== "unpack") {
  console.error("Usage: node tools/packs.mjs <pack|unpack>");
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync("module.json", "utf8"));

/**
 * Strip volatile Foundry metadata and normalize item ownership to reduce Git churn.
 * @param {Record<string, any>} entry
 */
function cleanEntry(entry) {
  if (entry._stats) {
    delete entry._stats.createdTime;
    delete entry._stats.modifiedTime;
    delete entry._stats.lastModifiedBy;
  }
  delete entry.createdTime;
  delete entry.modifiedTime;

  if (!entry._key?.startsWith("!folders!")) {
    entry.ownership = { default: 0 };
  }
}

for (const pack of manifest.packs ?? []) {
  const src = path.join("src", "packs", pack.name);
  const dest = pack.path;

  if (mode === "pack") {
    fs.rmSync(dest, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await compilePack(src, dest, { recursive: true, log: true });
  } else {
    fs.mkdirSync(src, { recursive: true });
    await extractPack(dest, src, {
      clean: true,
      folders: true,
      log: true,
      transformEntry: cleanEntry,
    });
  }
}
