const portalPath = "/team/settings/email-templates/api/v1/templates/";

export function sharedTemplateClient(env = process.env, request = fetch) {
  return async function proxy(method, id, payload) {
    const secret = env.CLUB_TEMPLATE_API_TOKEN || "";
    let base;
    try {
      base = new URL(env.CLUB_PORTAL_URL);
    } catch { /* Missing configuration is reported to the editor. */ }
    if (!base || base.username || base.password || base.search || base.hash || base.pathname !== "/" ||
        (base.protocol !== "https:" && !(base.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname))) ||
        secret.length < 32) {
      return { status: 503, body: { error: "Connect a recruiting portal in the Mailbot server settings." } };
    }
    const url = new URL(portalPath + (id ? id + "/" : ""), base);
    try {
      const result = await request(url, {
        method, redirect: "error", signal: AbortSignal.timeout(7000),
        headers: { authorization: "Bearer " + secret, "content-type": "application/json" },
        ...(method === "GET" ? {} : { body: JSON.stringify(payload) }),
      });
      if ([401,403].includes(result.status)) {
        return { status: 503, body: { error: "Check the shared template credentials on both servers." } };
      }
      if (!result.headers.get("content-type")?.includes("application/json") || result.status >= 500) {
        throw new Error("Portal unavailable");
      }
      return { status: result.status, body: await result.json() };
    } catch {
      return { status: 503, body: { error: "The recruiting portal is unavailable. Your edits are still in this browser. Reopen or retry when connected." } };
    }
  };
}
