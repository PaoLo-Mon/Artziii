const contentUrl = import.meta.env.VITE_CMS_CONTENT_URL?.trim() || "";

export const cmsEnabled = Boolean(contentUrl);

async function request(method, bodyContent, token) {
  if (!cmsEnabled) return null;

  const headers = { Accept: "application/json" };
  const options = { method, headers, cache: "no-store" };
  if (bodyContent !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify({ content: bodyContent });
  }
  if (token && new URL(contentUrl, window.location.href).origin === window.location.origin) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(contentUrl, options);
  if (!response.ok) {
    throw new Error(`CMS request failed (${response.status} ${response.statusText}).`);
  }

  if (response.status === 204) return null;
  const payload = await response.json();
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("CMS response must be a JSON object.");
  }
  const content = payload.content ?? null;
  if (content !== null && (typeof content !== "object" || Array.isArray(content))) {
    throw new Error("CMS response 'content' must be a JSON object or null.");
  }
  return content;
}

export function loadCmsContent() {
  return request("GET");
}

export function publishCmsContent(content, token) {
  return request("PUT", content, token);
}
