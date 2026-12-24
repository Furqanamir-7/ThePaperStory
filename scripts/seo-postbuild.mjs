// Run AFTER prerender.mjs. Fixes dist/sitemap.xml and the hreflang tags in every prerendered page.
// Safe to run more than once.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ORIGIN = "https://www.thepaperstory.store";
const EU = ["IE", "DE", "FR", "NL", "BE", "AT", "IT", "ES"]; // countries served by /en-eu
const DROP = /hreflang=["']en-(?:eu|IE|DE|FR|NL|BE|AT|IT|ES)["']/i;

function addEurope(text, tag) {
  const tags = text.match(new RegExp(`<${tag}\\b[^>]*>`, "gi")) || [];
  const gb = tags.find((t) => /hreflang=["']en-gb["']/i.test(t));
  const rest = gb?.match(/href=["'][^"']*\/en-gb([^"']*)["']/i)?.[1];
  if (rest === undefined) return text;
  for (const t of tags) if (DROP.test(t)) text = text.replace(t, "");
  const links = EU.map((c) => `<${tag} rel="alternate" hreflang="en-${c}" href="${ORIGIN}/en-eu${rest}"/>`).join("");
  return text.replace(gb, () => gb + links);
}

const SITEMAP = "dist/sitemap.xml";
if (!existsSync(SITEMAP)) throw new Error("seo-postbuild: dist/sitemap.xml not found");
const xml = readFileSync(SITEMAP, "utf8")
  .replace(/\s*<(lastmod|changefreq|priority)>[^<]*<\/\1>/g, "")
  .replace(/\s*<image:(title|caption)>[\s\S]*?<\/image:\1>/g, "")
  .replace(/<url>[\s\S]*?<\/url>/g, (b) => addEurope(b, "xhtml:link"));
writeFileSync(SITEMAP, xml);

let changed = 0;
for (const f of readdirSync("dist", { recursive: true })) {
  if (!String(f).endsWith(".html")) continue;
  const p = join("dist", String(f));
  const before = readFileSync(p, "utf8");
  const after = addEurope(before, "link");
  if (after !== before) { writeFileSync(p, after); changed++; }
}

// Every sitemap URL must have its own prerendered file, or it will now be a 404.
const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decodeURI(new URL(m[1]).pathname).replace(/\/$/, ""));
const missing = paths.filter((p) => ![`dist${p}.html`, `dist${p}/index.html`].some((f) => existsSync(f)));
console.log(`seo-postbuild: ${paths.length} sitemap URLs, hreflang updated in ${changed} pages`);
if (missing.length) {
  console.error("seo-postbuild: in the sitemap but NOT prerendered:\n  " + missing.join("\n  "));
  process.exit(1);
}
