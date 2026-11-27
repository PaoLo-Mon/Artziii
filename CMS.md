# CMS integration

The app can use a vendor-neutral JSON endpoint for published portfolio content. Set `VITE_CMS_CONTENT_URL` to the full content resource URL, then restart the Vite server or rebuild the site.

The endpoint contract is:

- `GET <URL>` returns JSON in the form `{ "content": { ...portfolio state... } }`.
- `PUT <URL>` accepts the same JSON shape and persists the content.
- A `204 No Content` response is accepted for successful writes.
- Public content can be read without authentication. The app forwards its existing admin server key only to a same-origin CMS endpoint.

Use a server-side proxy to authenticate with a hosted CMS. Vite environment variables prefixed with `VITE_` are included in browser code and must never contain private CMS tokens. The existing SQLite/browser storage remains the local fallback and media-file store; this JSON adapter synchronizes the portfolio state, not binary files.

Run the app with `npm run dev`, and create a production build with `npm run build`.
