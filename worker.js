/**
 * Shramshakti Enterprises — Workers entry point.
 *
 * The site is a folder of static assets. This Worker only fixes the root path:
 * "html_handling: none" serves .html files at their own URLs without redirects,
 * which leaves "/" unmatched, so it maps the bare domain onto index.html.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/") {
      url.pathname = "/index.html";
      return env.ASSETS.fetch(new Request(url.toString(), request));
    }

    return env.ASSETS.fetch(request);
  },
};
