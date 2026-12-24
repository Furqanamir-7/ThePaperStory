// Real routes that are deliberately not prerendered. They return 200 but stay out of Google.
// Remove "/shop/boxes" or "/shop/stationary-items/ramadan-calendar" once they have products and are in the prerender list.
const APP_ONLY = [
  "/cart",
  "/admin",
  "/invoice",
  "/thank-you",
  "/shop/boxes",
  "/shop/stationary-items/ramadan-calendar",
];
const LOCALIZED_APP_ONLY = [
  "/cart",
  "/invoice",
  "/thank-you",
  "/shop/boxes",
  "/shop/stationary-items/ramadan-calendar",
];
const LOCALE = /^\/en-(?:pk|us|gb|ae|ca|au|eu)(?=\/)/;

function matchesPrefix(pathname, prefixes) {
  return prefixes.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export async function seoMiddleware(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const res = await next();
  if (res.status !== 404 || !["GET", "HEAD"].includes(request.method) || url.pathname.startsWith("/api/")) return res;

  const asset = (path) => env.ASSETS.fetch(new Request(new URL(path, url), { method: request.method }));
  const barePath = url.pathname.replace(LOCALE, "") || "/";

  const isAppOnly =
    matchesPrefix(url.pathname, APP_ONLY) ||
    (LOCALE.test(url.pathname) && matchesPrefix(barePath, LOCALIZED_APP_ONLY));

  if (isAppOnly) {
    const shell = await asset("/app-shell");
    if (!shell.ok) return res;
    const out = new Response(shell.body, shell);
    out.headers.set("X-Robots-Tag", "noindex");
    return out;
  }

  // /en-gb/about -> /about, but only when the target really exists
  if (LOCALE.test(url.pathname)) {
    const target = barePath;
    if (target !== "/" && !target.startsWith("//") && (await asset(target)).ok) {
      return Response.redirect(new URL(target + url.search, url).href, 301);
    }
  }
  return res;
}
