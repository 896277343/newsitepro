import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import ts from "typescript";

const root = process.cwd();
const messagesPath = path.join(root, "messages", "en.json");
const existing = fs.existsSync(messagesPath) ? JSON.parse(fs.readFileSync(messagesPath, "utf8")) : {};
const catalog = { ...existing };

function hashKey(text) {
  return `txt_${crypto.createHash("sha256").update(text).digest("hex").slice(0, 12)}`;
}

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "blog") continue; // blog already uses dynamic t[...]
      walk(fp, files);
    } else if (entry.name.endsWith(".tsx") && entry.name !== "layout.tsx") {
      files.push(fp);
    }
  }
  return files;
}

function shouldExtract(text) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length < 2) return false;
  if (!/[A-Za-z]/.test(clean)) return false;
  if (/^https?:\/\//.test(clean)) return false;
  if (/^[0-9.,+%×x°\-–—/\s]+$/.test(clean)) return false;
  return true;
}

function isInsideScriptOrStyle(node) {
  let cur = node.parent;
  while (cur) {
    if (ts.isJsxElement(cur)) {
      const tag = cur.openingElement.tagName.getText();
      if (/^(script|Script|style|code|pre)$/i.test(tag)) return true;
    }
    cur = cur.parent;
  }
  return false;
}

const files = walk(path.join(root, "app", "[locale]"));
let modifiedFiles = 0;
let extractedCount = 0;

for (const file of files) {
  const code = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = [];

  function visit(node) {
    if (ts.isJsxText(node) && !node.containsOnlyTriviaWhiteSpaces && !isInsideScriptOrStyle(node)) {
      const raw = node.getText(sf);
      const clean = raw.replace(/\s+/g, " ").trim();
      if (shouldExtract(clean)) {
        const key = hashKey(clean);
        catalog[key] = clean;
        const leadSpace = /^\s/.test(raw) ? " " : "";
        const trailSpace = /\s$/.test(raw) ? " " : "";
        edits.push({
          start: node.getStart(sf),
          end: node.getEnd(),
          replacement: `${leadSpace}<T id="${key}" />${trailSpace}`,
        });
        extractedCount++;
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  if (edits.length === 0) continue;

  edits.sort((a, b) => b.start - a.start);
  let nextCode = code;
  for (const e of edits) {
    nextCode = nextCode.slice(0, e.start) + e.replacement + nextCode.slice(e.end);
  }

  if (!/from\s+["']@\/components\/i18n\/text["']/.test(nextCode)) {
    const useClientMatch = nextCode.match(/^(\s*["']use client["'];?\s*\r?\n)/);
    if (useClientMatch) {
      nextCode =
        useClientMatch[1] +
        'import { T } from "@/components/i18n/text";\n' +
        nextCode.slice(useClientMatch[1].length);
    } else {
      nextCode = 'import { T } from "@/components/i18n/text";\n' + nextCode;
    }
  }

  fs.writeFileSync(file, nextCode, "utf8");
  modifiedFiles++;
}

fs.writeFileSync(messagesPath, `${JSON.stringify(catalog, null, 2)}\n`, "utf8");
console.log(`Extracted ${extractedCount} JSX text occurrences across ${modifiedFiles} files. Total keys in messages/en.json: ${Object.keys(catalog).length}`);
