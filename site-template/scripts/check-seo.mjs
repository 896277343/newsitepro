import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
let issues = 0;

function warn(msg) {
  console.warn(`⚠️  ${msg}`);
  issues++;
}

// 1. Check .env / .env.local
const envPath = fs.existsSync(path.join(root, ".env.local"))
  ? path.join(root, ".env.local")
  : path.join(root, ".env");
if (!fs.existsSync(envPath)) {
  warn("No .env or .env.local found. Copy .env.example and set NEXT_PUBLIC_SITE_URL & CMS_API_KEY.");
} else {
  const envText = fs.readFileSync(envPath, "utf8");
  if (envText.includes("change-me-to-a-32-char")) warn("CMS_API_KEY still uses the example placeholder!");
  if (envText.includes("example.com")) warn("NEXT_PUBLIC_SITE_URL still uses example.com!");
}

// 2. Check no nested <main> in app/[locale]
const localeDir = path.join(root, "app", "[locale]");
function walk(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fp = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(fp, list);
    else if (fp.endsWith(".tsx")) list.push(fp);
  }
  return list;
}

for (const file of walk(localeDir)) {
  if (file.endsWith("layout.tsx")) continue;
  const content = fs.readFileSync(file, "utf8");
  if (/<main\b/.test(content)) {
    warn(`Nested <main> detected in ${path.relative(root, file)}`);
  }
}

if (issues === 0) {
  console.log("✅ SEO & template sanity check passed with 0 issues.");
} else {
  console.log(`\nFound ${issues} warning(s).`);
}
