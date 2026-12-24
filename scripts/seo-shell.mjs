// Run AFTER `vite build` and BEFORE prerender.mjs, while dist/index.html is still the empty app shell.
// Writes dist/404.html      -> real 404s (its presence turns off Cloudflare's homepage fallback)
//        dist/app-shell.html -> served for app-only routes such as /cart and /admin
import { readFileSync, writeFileSync } from "node:fs";

const html = readFileSync("dist/index.html", "utf8");
if (!/<div id="root">\s*<\/div>/.test(html)) {
  console.error('seo-shell: dist/index.html has no empty <div id="root">. Run this straight after `vite build`, before prerendering.');
  process.exit(1);
}

const clean = html
  .replace(/<title>[\s\S]*?<\/title>/i, "")
  .replace(/<link\b[^>]*\brel=["'](?:canonical|alternate)["'][^>]*>/gi, "")
  .replace(/<meta\b[^>]*\b(?:name|property)=["'](?:robots|googlebot|description|og:[^"']*|twitter:[^"']*)["'][^>]*>/gi, "")
  .replace(/<script\b[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi, "");

const page = (title) =>
  clean.replace(/<\/head>/i, `  <title>${title}</title>\n    <meta name="robots" content="noindex">\n  </head>`);

writeFileSync("dist/404.html", page("Page Not Found | The Paper Story"));
writeFileSync("dist/app-shell.html", page("The Paper Story"));
console.log("seo-shell: wrote dist/404.html and dist/app-shell.html");
