import { cmsEnabled, sanityEnabled, loadCmsContent, publishCmsContent } from "../cms/client.js";
import { createThreeViewer } from "../three/viewer.js";

/* ARTZIII Portfolio Home Page
   Data lives in ONE SQLite database (artziii.sqlite):
   - Static hosting: Save stores it in your browser; "Download artziii.sqlite" and put it beside index.html to publish.
   - With the optional server.js: Save writes straight to the server, so a live site saves automatically. */
const REQUIRE_PASSWORD = false;
const STORAGE_KEY = "artziii-home-v1", PW_KEY = "artziii-admin-pw", MODE_KEY = "artziii-mode", KEY_KEY = "artziii-server-key", SQLITE_B64_KEY = "artziii-sqlite-db", FEATURED_LIKES_KEY = "artziii-featured-likes";
const API = "/api";
const SANITY_STUDIO_URL = import.meta.env.VITE_SANITY_STUDIO_URL?.trim() || (import.meta.env.DEV ? "http://localhost:3333" : "");
const PREVIEW = new URLSearchParams(location.search).has("preview");
if (PREVIEW) document.documentElement.classList.add("is-preview");

const THEMES = {
  pink: { label: "Pink", color: "#d6456f" },
  purple: { label: "Purple", color: "#8a4bbf" },
  green: { label: "Green", color: "#2f9a64" },
  maroon: { label: "Maroon", color: "#722f37" },
};
const MODEL_TYPES = ["glb", "gltf", "stl", "3mf"];
const BASE_FONTS = ["Bodoni Moda", "Cormorant Garamond", "Marcellus", "Italiana", "Forum", "Playfair Display", "Cinzel", "Fraunces", "DM Serif Display", "Abril Fatface",
  "Great Vibes", "Parisienne", "Pinyon Script", "Allura", "Dancing Script", "Pacifico", "Jost"];
const SHAPES = {
  image: [["arch", "Arch"], ["window", "Arch window"], ["oval", "Oval"], ["pill", "Pill"], ["rounded", "Rounded"], ["squircle", "Squircle"], ["frame", "Frame"], ["shield", "Shield"],
    ["hexagon", "Hexagon"], ["octagon", "Octagon"], ["diamond", "Diamond"], ["cathedral", "Cathedral"], ["heart", "Heart"], ["star", "Star"], ["blob", "Blob"], ["leaf", "Leaf"]],
  model: [["circle", "Circle"], ["squircle", "Squircle"], ["rounded", "Rounded"], ["arch", "Arch"], ["window", "Arch window"], ["shield", "Shield"],
    ["hexagon", "Hexagon"], ["octagon", "Octagon"], ["diamond", "Diamond"], ["heart", "Heart"], ["star", "Star"], ["blob", "Blob"], ["leaf", "Leaf"]],
};
const POLY_SHAPES = new Set(["hexagon", "octagon", "diamond", "cathedral", "heart", "star"]);   // shapes cut with clip-path polygons
const LAYOUT_DEFAULTS = { archX: 0, archY: 0, archW: 100, archH: 100, modelX: 0, modelY: 0, modelS: 100, nameX: 0, nameY: 0, descX: 0, descY: 0, expX: 0, expY: 0 };
const BRAND_DEFAULTS = { brandFont: "Bodoni Moda", brandSize: 1.7, brandSpacing: 0.5, brandWeight: 500, brandItalic: false, brandUpper: false, brandX: 0, brandY: 0 };

/* Social platforms: line icons in the same style as the rest of the site. "website" must stay last (it is the fallback). */
const PLATFORMS = [
  { id: "instagram", label: "Instagram", base: "https://instagram.com/", icon: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none"/>' },
  { id: "facebook", label: "Facebook", base: "https://facebook.com/", icon: '<path d="M14.5 21v-8h2.7l.5-3.3h-3.2V7.6c0-1 .5-1.7 1.8-1.7h1.6V3.1C17.6 3 16.7 3 15.8 3c-2.5 0-4.2 1.5-4.2 4.2v2.5H9V13h2.6v8z"/>' },
  { id: "x", label: "X (Twitter)", base: "https://x.com/", icon: '<path d="M4.5 4.5l15 15M19.5 4.5l-15 15"/>' },
  { id: "tiktok", label: "TikTok", base: "https://tiktok.com/@", icon: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.3 2.4 1.9 4 4.5 4.2"/>' },
  { id: "youtube", label: "YouTube", base: "https://youtube.com/@", icon: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z"/>' },
  { id: "behance", label: "Behance", base: "https://behance.net/", icon: '<text x="12" y="16.2" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor" stroke="none" font-family="Jost,sans-serif">Bē</text>' },
  { id: "dribbble", label: "Dribbble", base: "https://dribbble.com/", icon: '<circle cx="12" cy="12" r="9"/><path d="M5.5 7.5c4.5 1 9 1 13 0M3.5 12.8c5-.5 9 1 11.5 7.6M9 3.3c3 3 5 7 5.7 12"/>' },
  { id: "artstation", label: "ArtStation", base: "https://artstation.com/", icon: '<path d="M3 16.5l7-12 3 5.2M13.5 16.5l7-1.5-3.5-6M3 16.5h10.5"/>' },
  { id: "pinterest", label: "Pinterest", base: "https://pinterest.com/", icon: '<circle cx="12" cy="12" r="9"/><text x="12" y="16.4" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor" stroke="none" font-family="Jost,sans-serif">P</text>' },
  { id: "linkedin", label: "LinkedIn", base: "https://linkedin.com/in/", icon: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 7.6v.1M11.5 16v-5.5M11.5 13c0-1.6 1-2.6 2.4-2.6 1.4 0 2.1 1 2.1 2.6v3"/>' },
  { id: "github", label: "GitHub", base: "https://github.com/", icon: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>' },
  { id: "discord", label: "Discord", base: "https://discord.gg/", icon: '<path d="M8 8.5c2.6-1 5.4-1 8 0M7 17c1.5 1 3 1.5 5 1.5s3.5-.5 5-1.5M7.5 8c-1.7 2.6-2.5 5.4-2.5 8.5M16.5 8c1.7 2.6 2.5 5.4 2.5 8.5"/><circle cx="9.5" cy="12.5" r="1"/><circle cx="14.5" cy="12.5" r="1"/>' },
  { id: "telegram", label: "Telegram", base: "https://t.me/", icon: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>' },
  { id: "twitch", label: "Twitch", base: "https://twitch.tv/", icon: '<path d="M4 3l-1 4v13h4v2h3l2-2h3l5-5V3z"/><path d="M13 8v4M17 8v4"/>' },
  { id: "spotify", label: "Spotify", base: "https://open.spotify.com/user/", icon: '<circle cx="12" cy="12" r="9"/><path d="M7 9.5c3.3-1 7-.7 10 1M7.5 12.5c2.8-.8 5.8-.5 8.5.9M8 15.4c2.3-.6 4.5-.4 6.5.7"/>' },
  { id: "kofi", label: "Ko-fi", base: "https://ko-fi.com/", icon: '<path d="M4 8h13v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M17 9h2a2 2 0 0 1 0 5h-2"/>' },
  { id: "email", label: "Email", base: "mailto:", icon: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>' },
  { id: "website", label: "Website / other link", base: "https://", icon: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>' },
];
const platformOf = s => PLATFORMS.find(p => p.id === s.platform) || PLATFORMS[PLATFORMS.length - 1];
function socialHref(s) {
  const p = platformOf(s), v = String(s.value || "").trim();
  if (!v) return "";
  if (p.id === "email") return v.startsWith("mailto:") ? v : "mailto:" + v;
  if (/^https?:\/\//i.test(v)) return v;
  if (p.id === "website") return "https://" + v;
  return p.base + v.replace(/^@/, "");
}
const socialHint = id => id === "email" ? "you@example.com" : id === "website" ? "https://yoursite.com" : "@username or the full link";

const uid = () => Math.random().toString(36).slice(2, 9);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); kids.forEach(k => n.append(k)); return n; };
const toggle = (sel, hide) => { const n = $(sel); n.hidden = hide ?? !n.hidden; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const isEditing = () => document.body.classList.contains("editing");

const DEFAULTS = () => ({
  theme: "maroon", customColor: "#b8654a",
  brand: "ARTZIII", ...BRAND_DEFAULTS,
  name: "Name Here", role: "Graphics Artist", tip: "Return Home",
  modelLabel: "3D ME",
  logo: "", image: "", imageRev: 0, imageFit: "cover", imagePop: false, imageBg: "arch", imageZoom: 100, imageX: 0, imageY: 0,
  imageShape: "arch", modelShape: "circle", ...LAYOUT_DEFAULTS,
  model: "", modelExt: "", modelName: "", modelRev: 0,
  spotify: "", spotifyTitle: "Playlist", spotifyList: [], spotifyProfile: "", musicSplash: true,
  infoItems: [], socials: [], showInfo: true, infoToggle: true, infoOpen: true, showSocials: true,
  combinedLabel: "Commission & Collaboration", commOpen: true, collabOpen: true,
  chatEmail: "", chatGreeting: "Let's work together on something memorable.", chatTypes: "Logo design, Illustration, 3D model, Collaboration, Other", chatLinks: [],
  ctaTitle: "Let's create something memorable.", ctaText: "Have a project in mind? Tell me about your idea.", ctaButton: "Commission or collaborate",
  boardTitle: "Featured Works", boardHint: "View my works", boardBg: "#2a0f16", boardOpacity: 94, boardDim: 70, boardW: 960, boardH: 600, boardItems: [],
  featuredGalleries: [{
    id: "featured-main", title: "Featured Art", width: 100, height: 380, x: 0, y: 0,
    items: [{ id: "featured-placeholder", src: "featured-artwork-placeholder.svg", mediaType: "image", fileName: "featured-artwork-placeholder.svg", title: "Petals in Wine", caption: "Temporary artwork — replace it with your own in Admin." }]
  }],
  aboutTitle: "About Me", aboutBio: "", aboutLayout: "editorial",
  personalInfo: { fullName: "", title: "", email: "", phone: "", location: "", website: "", summary: "" },
  education: [], achievements: [], resumeDraft: "", cvUrl: "", cvFile: null,
  skillsLayout: "cards",
  skills: [
    { id: "skill-photoshop", name: "Adobe Photoshop", category: "Image editing", symbol: "Ps", style: "photoshop" },
    { id: "skill-illustrator", name: "Adobe Illustrator", category: "Vector design", symbol: "Ai", style: "illustrator" },
    { id: "skill-corel", name: "CorelDRAW", category: "Vector design", symbol: "CD", style: "corel" },
    { id: "skill-canva", name: "Canva", category: "Visual communication", symbol: "Ca", style: "canva" },
    { id: "skill-figma", name: "Figma", category: "Interface design", symbol: "Fg", style: "figma" },
  ],
  projectsLayout: "editorial", projects: [],
  fonts: [], customCss: "",
  lines: [1, 2, 3].map(() => ({ id: uid(), text: "Write your Short Description here." })),
  ticker: ["insert text here", "Insert text here", "insert text here"].map(text => ({ id: uid(), text })),
});
function withStateDefaults(saved) {
  const defaults = DEFAULTS(), incoming = saved || {}, merged = { ...defaults, ...incoming };
  for (const key of ["spotifyList", "infoItems", "socials", "chatLinks", "boardItems", "fonts", "lines", "ticker"]) {
    if (!Array.isArray(incoming[key])) merged[key] = defaults[key];
  }
  merged.chatTypes = typeof incoming.chatTypes === "string" ? incoming.chatTypes : defaults.chatTypes;
  if (!Array.isArray(incoming.featuredGalleries)) {
    const gallery = defaults.featuredGalleries[0], oldItems = incoming.featuredItems;
    gallery.items = Array.isArray(oldItems) ? oldItems.map(item => ({
      ...item,
      mediaType: item.mediaType || "image",
      fileName: item.fileName || "",
      blobKey: item.blobKey || (item.src === "idb" ? "fa:" + item.id : ""),
    })) : gallery.items;
    merged.featuredGalleries = [gallery];
  } else {
    merged.featuredGalleries = incoming.featuredGalleries.map((gallery, index) => ({
      ...defaults.featuredGalleries[0], ...gallery,
      id: gallery.id || uid(),
      title: gallery.title || `Featured Art ${index + 1}`,
      items: (Array.isArray(gallery.items) ? gallery.items : []).map(item => ({
        ...item,
        mediaType: item.mediaType || "image",
        fileName: item.fileName || "",
        blobKey: item.blobKey || (item.src === "idb" ? "fa:" + item.id : ""),
      })),
    }));
  }
  merged.aboutTitle = incoming.aboutTitle ?? defaults.aboutTitle;
  merged.aboutBio = incoming.aboutBio ?? defaults.aboutBio;
  merged.aboutLayout = ["editorial", "profile", "minimal"].includes(merged.aboutLayout) ? merged.aboutLayout : defaults.aboutLayout;
  merged.personalInfo = { ...defaults.personalInfo, ...(incoming.personalInfo || {}) };
  merged.education = (Array.isArray(incoming.education) ? incoming.education : defaults.education).map(item => ({ id: item.id || uid(), degree: item.degree || "", school: item.school || "", years: item.years || "", detail: item.detail || "" }));
  merged.achievements = (Array.isArray(incoming.achievements) ? incoming.achievements : defaults.achievements).map(item => ({ id: item.id || uid(), title: item.title || "", issuer: item.issuer || "", year: item.year || "", detail: item.detail || "" }));
  merged.resumeDraft = incoming.resumeDraft || "";
  merged.cvUrl = incoming.cvUrl || "";
  merged.cvFile = incoming.cvFile && typeof incoming.cvFile === "object" ? incoming.cvFile : null;
  merged.skillsLayout = ["cards", "orbit", "compact"].includes(merged.skillsLayout) ? merged.skillsLayout : defaults.skillsLayout;
  merged.skills = (Array.isArray(incoming.skills) ? incoming.skills : defaults.skills).map(skill => ({
    id: skill.id || uid(), name: skill.name || "New toolkit", category: skill.category || "",
    symbol: skill.symbol || "TK", style: ["photoshop", "illustrator", "corel", "canva", "figma", "custom"].includes(skill.style) ? skill.style : "custom",
  }));
  merged.projectsLayout = ["editorial", "grid", "minimal"].includes(merged.projectsLayout) ? merged.projectsLayout : defaults.projectsLayout;
  merged.projects = (Array.isArray(incoming.projects) ? incoming.projects : defaults.projects).map(project => ({
    id: project.id || uid(), title: project.title || "", overview: project.overview || "", description: project.description || "",
    process: project.process || "", finalOutput: project.finalOutput || "",
    mockups: (Array.isArray(project.mockups) ? project.mockups : []).map(file => ({ ...file, id: file.id || uid() })),
    photos: (Array.isArray(project.photos) ? project.photos : []).map(file => ({ ...file, id: file.id || uid() })),
  }));
  delete merged.featuredItems;
  return merged;
}

let state = DEFAULTS();
let hasUnsavedChanges = false;
const accent = () => state.theme === "custom" ? state.customColor : THEMES[state.theme]?.color || THEMES.maroon.color;
const featuredIndexes = new Map(), featuredViewers = new Map(), featuredModelTokens = new Map();
let featuredTimer = null;
const readFeaturedLikes = () => {
  try { return new Set(JSON.parse(localStorage.getItem(FEATURED_LIKES_KEY) || "[]")); } catch { return new Set(); }
};
const likedFeatured = readFeaturedLikes();

/* ================= Smart Color & Contrast Engine ================= */
const hexToRgb = hex => {
  let c = String(hex || "#722f37").replace("#", "").trim();
  if (c.length === 3) c = c.split("").map(x => x + x).join("");
  const n = parseInt(c, 16);
  return Number.isNaN(n) ? { r: 114, g: 47, b: 55 } : { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};
const mixHex = (c1, c2, w) => {
  const a = hexToRgb(c1), b = hexToRgb(c2), t = clamp(w, 0, 1);
  const h = v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
  return `#${h(a.r * (1 - t) + b.r * t)}${h(a.g * (1 - t) + b.g * t)}${h(a.b * (1 - t) + b.b * t)}`;
};
const luminance = hex => {
  const { r, g, b } = hexToRgb(hex);
  const [R, G, B] = [r, g, b].map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
};
const MODE_PRESETS = {
  light: { bg: ["#ffffff", "#f4f1ee", "#e7e0da"], w: [0.04, 0.09, 0.14], fgBase: "#161113", fgW: 0.28, goldDark: "#1a1012", goldW: [0.48, 0.18], onGold: "#ffffff" },
  warm:  { bg: ["#fffaf1", "#f5e3cc", "#e6ccb0"], w: [0.05, 0.09, 0.14], fgBase: "#23130b", fgW: 0.25, goldDark: "#3d1e08", goldW: [0.55, 0.35], onGold: "#ffffff" },
  cool:  { bg: ["#f6fbff", "#dfecf6", "#c5d9e8"], w: [0.05, 0.09, 0.14], fgBase: "#102336", fgW: 0.24, goldDark: "#0c243b", goldW: [0.55, 0.35], onGold: "#ffffff" },
};
function updateSmartTheme() {
  const r = document.documentElement.style;
  const mode = document.documentElement.dataset.mode || "dark";
  const acc = accent(), bright = luminance(acc) > 0.34;
  r.setProperty("--accent", acc);
  if (mode === "dark") {
    const c = bright
      ? [mixHex(acc, "#0c0709", 0.58), mixHex(acc, "#080406", 0.76), mixHex(acc, "#040203", 0.88)]
      : [mixHex(acc, "#ffffff", 0.05), mixHex(acc, "#000000", 0.48), mixHex(acc, "#000000", 0.72)];
    r.setProperty("--stage-bg", `radial-gradient(62% 58% at 50% 54%, ${c[0]} 0%, ${c[1]} 60%, ${c[2]} 100%)`);
    r.setProperty("--fg", "#f7f1ec");
    r.setProperty("--gold", bright ? mixHex(acc, "#ffffff", 0.45) : "#e2c278");
    r.setProperty("--on-gold", "#190c0e");
    r.setProperty("--dust", "#ecd9ab");
  } else {
    const p = MODE_PRESETS[mode] || MODE_PRESETS.light;
    const c = p.bg.map((base, i) => mixHex(base, acc, p.w[i]));
    const gold = mixHex(acc, p.goldDark, bright ? p.goldW[0] : p.goldW[1]);
    r.setProperty("--stage-bg", `radial-gradient(62% 58% at 50% 54%, ${c[0]} 0%, ${c[1]} 62%, ${c[2]} 100%)`);
    r.setProperty("--fg", mixHex(p.fgBase, acc, p.fgW));
    r.setProperty("--gold", gold);
    r.setProperty("--on-gold", p.onGold);
    r.setProperty("--dust", gold);
  }
  if (typeof particles !== "undefined") particles.color = getComputedStyle(document.documentElement).getPropertyValue("--dust").trim() || "#ecd9ab";
}

/* ================= SQLite (sql.js) ================= */
let SQL = null, sqldb = null, serverMode = false, serverPending = false;
const previewBlobs = {}, blobVer = {}, urlCache = new Map();

const b64ToU8 = b64 => { const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; };
const readLocalFallback = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { return {}; } };

const idbDb = () => new Promise(ok => {
  try {
    const r = indexedDB.open("artziii-sqlite-store", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("db");
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  } catch { ok(null); }
});
async function idbGet(k) {
  const d = await idbDb(); if (!d) return null;
  return new Promise(ok => { const q = d.transaction("db").objectStore("db").get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); });
}
async function idbPut(k, v) {
  const d = await idbDb(); if (!d) return;
  return new Promise(ok => { const t = d.transaction("db", "readwrite"); t.objectStore("db").put(v, k); t.oncomplete = ok; t.onerror = ok; });
}

const initSqliteSchema = () => sqldb?.run(`
  CREATE TABLE IF NOT EXISTS artziii_state (id INTEGER PRIMARY KEY CHECK (id = 1), json TEXT NOT NULL, updated_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS artziii_files (k TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL);
`);
function readStateRow() {
  const res = sqldb?.exec("SELECT json FROM artziii_state WHERE id = 1");
  try { return res?.length && res[0].values.length ? JSON.parse(res[0].values[0][0]) : null; } catch { return null; }
}
function writeStateRow() {
  if (!sqldb) return;
  const stmt = sqldb.prepare("INSERT OR REPLACE INTO artziii_state (id, json, updated_at) VALUES (1, ?, ?)");
  stmt.run([JSON.stringify(state), Date.now()]); stmt.free();
}
function sqlitePutFile(k, mime, u8) {
  if (!sqldb) return;
  const stmt = sqldb.prepare("INSERT OR REPLACE INTO artziii_files (k, mime, data) VALUES (?, ?, ?)");
  stmt.run([k, mime || "application/octet-stream", u8]); stmt.free();
  blobVer[k] = (blobVer[k] || 0) + 1; urlCache.delete(k);
}
function sqliteDelFile(k) {
  if (!sqldb) return;
  const stmt = sqldb.prepare("DELETE FROM artziii_files WHERE k = ?");
  stmt.run([k]); stmt.free();
  blobVer[k] = (blobVer[k] || 0) + 1; urlCache.delete(k);
}
function getBlobSync(k) {
  if (PREVIEW) return previewBlobs[k] || null;
  if (!sqldb) return null;
  const stmt = sqldb.prepare("SELECT mime, data FROM artziii_files WHERE k = ?");
  stmt.bind([k]);
  let blob = null;
  if (stmt.step()) { const row = stmt.get(); blob = new Blob([row[1]], { type: row[0] }); }
  stmt.free();
  return blob;
}
const sqliteKeys = () => { const res = sqldb?.exec("SELECT k FROM artziii_files"); return res?.length ? res[0].values.map(r => r[0]) : []; };

async function putBlob(k, blob) { sqlitePutFile(k, blob.type, new Uint8Array(await blob.arrayBuffer())); }
async function delBlob(k) { sqliteDelFile(k); }
function blobUrlSync(k) {
  if (urlCache.has(k)) return urlCache.get(k);
  const b = getBlobSync(k); if (!b) return "";
  const u = URL.createObjectURL(b); urlCache.set(k, u); return u;
}

/* ---- saving ---- */
const setStatus = t => { const st = $("#dbStatus"); if (st) st.textContent = t; };
function setDirty(dirty) {
  hasUnsavedChanges = dirty;
  const btn = $("#saveAdminBtn");
  if (dirty) setStatus("Unsaved changes");
  if (btn) { btn.disabled = !dirty; btn.textContent = dirty ? "Save *" : "Save"; }
}
function markChanged() {
  if (isEditing()) setDirty(true); else commitSave();
  syncPreview();
}
async function persistSqlite() {
  if (!sqldb || PREVIEW) return;
  const bytes = sqldb.export();
  await idbPut("main", bytes);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* the database holds everything anyway */ }
  if (serverMode) {
    try {
      const r = await fetch(API + "/db", { method: "PUT", headers: { Authorization: "Bearer " + (localStorage.getItem(KEY_KEY) || ""), "Content-Type": "application/octet-stream" }, body: bytes });
      if (r.ok) { serverPending = false; setStatus("Saved to the server"); }
      else setStatus(r.status === 401 ? "Saved here. Server key needed (More tab)" : "Saved here. Server error " + r.status);
    } catch { setStatus("Saved here. Server unreachable"); }
  } else setStatus("Saved in SQLite (this browser)");
  updateDbNotes();
}
async function commitSave() {
  if (PREVIEW) return;
  if (sqldb) { writeStateRow(); await persistSqlite(); }
  else { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ } setStatus("Saved in this browser"); }
  if (cmsEnabled) {
    try {
      await publishCmsContent(state, localStorage.getItem(KEY_KEY) || "");
      setStatus("Saved locally and published to CMS");
    } catch (err) {
      console.error("Could not publish portfolio content to the CMS:", err);
      setStatus(`Saved locally; CMS publish failed: ${err.message}`);
    }
  }
  setDirty(false);
  syncPreview();
}
$("#saveAdminBtn").onclick = async () => { if (hasUnsavedChanges) await commitSave(); };
addEventListener("beforeunload", e => { if (hasUnsavedChanges) { e.preventDefault(); e.returnValue = ""; } });

function updateDbNotes() {
  const n = $("#dbNote"), s = $("#serverNote"), k = $("#serverKey");
  if (n) n.textContent = serverMode
    ? "A live server is connected. Save writes straight to the server's artziii.sqlite, so there is nothing to download."
    : "Save keeps your changes in this browser. To publish, download artziii.sqlite and put it next to index.html.";
  if (s) s.textContent = serverMode
    ? (serverPending ? "The server has no data yet. Enter your key, then press Save to upload everything." : "Live server detected. Paste the key from data/admin-key.txt so Save is allowed to write.")
    : "You are on static hosting, so no server is needed. This box only matters if you run server.js.";
  if (k && document.activeElement !== k) k.value = localStorage.getItem(KEY_KEY) || "";
}
$("#saveServerKey").onclick = () => { localStorage.setItem(KEY_KEY, $("#serverKey").value.trim()); setStatus("Key saved. Press Save to sync."); };

async function loadDbBytes(bytes) {
  sqldb = new SQL.Database(bytes); initSqliteSchema();
  const loaded = readStateRow();
  state = withStateDefaults(loaded);
  urlCache.clear(); refreshImage(); render(); renderAdmin();
  await commitSave();
}
$("#downloadSqliteBtn").onclick = async () => {
  if (!sqldb) return alert("The SQLite database is still starting. Try again in a moment.");
  await commitSave();
  const a = el("a", { href: URL.createObjectURL(new Blob([sqldb.export()], { type: "application/x-sqlite3" })), download: "artziii.sqlite" });
  a.click(); URL.revokeObjectURL(a.href);
};
$("#importSqliteFile").onchange = async e => {
  const f = e.target.files[0]; if (!f || !SQL) return;
  try { await loadDbBytes(new Uint8Array(await f.arrayBuffer())); alert("Database loaded."); } catch { alert("That isn't a valid SQLite file."); }
  e.target.value = "";
};
$("#reloadPublished").onclick = async () => {
  if (!SQL || !confirm("Replace the data in this browser with the published artziii.sqlite?")) return;
  try {
    const r = await fetch(serverMode ? API + "/db" : "artziii.sqlite", { cache: "no-store" });
    if (!r.ok) throw 0;
    await loadDbBytes(new Uint8Array(await r.arrayBuffer()));
  } catch { alert("No published artziii.sqlite was found."); }
};
$("#resetBtn").onclick = () => {
  if (!confirm("Reset all content and colors to the defaults? Your admin password stays the same.")) return;
  state = DEFAULTS(); sqldb?.run("DELETE FROM artziii_files;"); urlCache.clear(); refreshImage(); render(); renderAdmin(); commitSave();
};

const readFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
async function processImage(file, max) {
  const objUrl = URL.createObjectURL(file);
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = objUrl; });
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * s)), h = Math.max(1, Math.round(img.height * s));
  const c = el("canvas", { width: w, height: h }), ctx = c.getContext("2d", { alpha: true });
  ctx.drawImage(img, 0, 0, w, h);
  URL.revokeObjectURL(objUrl);
  const data = ctx.getImageData(0, 0, w, h).data;
  let alpha = false;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 254) { alpha = true; break; }
  const keepPng = alpha || /png|webp|gif|svg/i.test(file.type || file.name);
  const blob = await new Promise(ok => c.toBlob(ok, keepPng ? "image/png" : "image/jpeg", 0.92));
  return { blob, alpha };
}

/* ================= Fonts ================= */
const loadedFonts = new Set();
const allFonts = () => [...new Set([...BASE_FONTS, ...state.fonts.map(f => f.name)])];
const googleHref = n => `https://fonts.googleapis.com/css2?family=${n.trim().replace(/ /g, "+")}&display=swap`;
async function loadFonts() {
  for (const f of state.fonts) {
    const key = f.kind === "google" ? "g:" + f.name : "f:" + f.id;
    if (loadedFonts.has(key)) continue;
    if (f.kind === "google") { loadedFonts.add(key); document.head.append(el("link", { rel: "stylesheet", href: googleHref(f.name) })); continue; }
    try {
      const b = f.data ? await (await fetch(f.data)).blob() : getBlobSync("f:" + f.id);
      if (!b) continue;
      const ff = new FontFace(f.name, await b.arrayBuffer()); await ff.load(); document.fonts.add(ff); loadedFonts.add(key);
    } catch { /* ignore a broken font file */ }
  }
}
function fillFontSelects() {
  const names = allFonts();
  $$("select[data-fonts]").forEach(s => s.replaceChildren(...names.map(n => el("option", { value: n, textContent: n, style: `font-family:"${n}"` }))));
}
function renderFontList() {
  $("#fontList").replaceChildren(...state.fonts.map(f => el("div", { className: "item" },
    el("span", { className: "fname", textContent: f.name, style: `font-family:"${f.name}"` }),
    el("button", { className: "btn small danger", type: "button", textContent: "Remove", onclick: async () => {
      state.fonts = state.fonts.filter(x => x.id !== f.id);
      if (f.kind === "file") await delBlob("f:" + f.id);
      if (state.brandFont === f.name) state.brandFont = BRAND_DEFAULTS.brandFont;
      markChanged(); fillFontSelects(); renderFontList(); renderAdmin(); applyVisuals();
    } })
  )));
}
const fontMsg = t => { $("#fontMsg").textContent = t; };
$("#gfAdd").onclick = () => {
  const n = $("#gfName").value.trim(); if (!n) return;
  if (allFonts().some(x => x.toLowerCase() === n.toLowerCase())) return fontMsg("That font is already in the list.");
  const l = el("link", { rel: "stylesheet", href: googleHref(n) });
  l.onload = () => { state.fonts.push({ id: uid(), name: n, kind: "google" }); loadedFonts.add("g:" + n); markChanged(); fillFontSelects(); renderFontList(); renderAdmin(); fontMsg(`Added ${n}.`); $("#gfName").value = ""; };
  l.onerror = () => { l.remove(); fontMsg("Google Fonts doesn't have a font with that name. Check the spelling."); };
  document.head.append(l);
};
$("#fontFile").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  const name = f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim(), id = uid();
  try { const ff = new FontFace(name, await f.arrayBuffer()); await ff.load(); document.fonts.add(ff); } catch { e.target.value = ""; return fontMsg("Couldn't read that font file."); }
  await putBlob("f:" + id, f);
  state.fonts.push({ id, name, kind: "file" }); loadedFonts.add("f:" + id);
  markChanged(); fillFontSelects(); renderFontList(); renderAdmin(); fontMsg(`Added ${name}.`); e.target.value = "";
};

/* ================= Navigation & Render ================= */
function goHome() {
  if (!$("#board").hidden) closeBoard();
  if (!$("#chatBackdrop").hidden) closeChat();
  toggle("#drawer", true);
  musicPop.classList.remove("show");
  $("#btnMusic").classList.remove("playing");
  closeSearch();
  scrollTo({ top: 0, behavior: "smooth" });
}
$("#logoWrap").onclick = goHome;
$("#logoWrap").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goHome(); } };
$("#drawerHome").onclick = e => { e.preventDefault(); goHome(); };

function render() {
  updateSmartTheme();
  $("#brand").textContent = state.brand;
  $("#modelLabel").textContent = state.modelLabel || "3D ME";
  $("#name").textContent = state.name || "Name Here";
  $("#role").textContent = state.role;
  $("#userCss").textContent = new URLSearchParams(location.search).has("nocss") ? "" : state.customCss;

  $("#logo").replaceChildren(state.logo ? el("img", { src: state.logo, alt: "Logo" }) : document.createTextNode("Insert Logo Here"));
  $("#logo").classList.toggle("has-img", !!state.logo);
  $("#logoTip").textContent = state.tip || "Return Home";
  $("#drawerLogo").replaceChildren(state.logo ? el("img", { src: state.logo, alt: "" }) : document.createTextNode((state.brand || "A").trim().charAt(0)));
  $("#drawerBrand").textContent = state.brand;

  $("#lines").replaceChildren(...state.lines.map(l => el("p", { className: "line", textContent: l.text })));
  $("#ticker").replaceChildren(...state.ticker.map(item => el("li", {}, el("span", { className: "t", textContent: item.text }))));

  renderAvail(); renderInfo(); renderChat(); renderMusic(); renderSwatches($("#adminSwatches"));
  renderFeatured(); renderPortfolioSections();
  applyVisuals(); mountModel(); runSearch(); loadFonts();
  if (!$("#board").hidden) renderBoard();
}

function featuredBlobKey(gallery, item) { return item.blobKey || (gallery.id === "featured-main" ? "fa:" + item.id : `fa:${gallery.id}:${item.id}`); }
function featuredSrc(gallery, item) { return item.src === "idb" ? blobUrlSync(featuredBlobKey(gallery, item)) : item.src; }
function featuredMediaType(item) {
  const ext = extOf(item.fileName || item.src);
  if (["stl", "3mf", "glb", "gltf"].includes(ext)) return "model";
  if (String(item.mediaType || "").startsWith("video/") || ["mp4", "webm", "mov", "m4v"].includes(ext)) return "video";
  if (String(item.mediaType || "").startsWith("image/") || ["jpg", "jpeg", "png", "gif", "webp", "svg", "avif", "bmp"].includes(ext)) return "image";
  return item.mediaType === "image" || item.mediaType === "video" || item.mediaType === "model" ? item.mediaType : "file";
}
function disposeFeaturedModel(galleryId) {
  featuredModelTokens.set(galleryId, Symbol());
  featuredViewers.get(galleryId)?.dispose();
  featuredViewers.delete(galleryId);
}
function renderFeatured() {
  const host = $("#featuredGalleries");
  [...featuredViewers.keys()].forEach(disposeFeaturedModel);
  host.replaceChildren(...(state.featuredGalleries || []).map(gallery => {
    const items = gallery.items || [];
    const index = items.length ? Math.max(0, Math.min(featuredIndexes.get(gallery.id) || 0, items.length - 1)) : 0;
    featuredIndexes.set(gallery.id, index);
    return createFeaturedGallery(gallery, index);
  }));
  (state.featuredGalleries || []).forEach(gallery => {
    const item = (gallery.items || [])[featuredIndexes.get(gallery.id) || 0];
    if (item && featuredMediaType(item) === "model") {
      const card = [...host.children].find(node => node.dataset.galleryId === gallery.id);
      const box = card && $(".featured-model", card);
      if (box) mountFeaturedModel(gallery, item, box);
    }
  });
  updateFeaturedAutoplay();
}
function createFeaturedGallery(gallery, index) {
  const items = gallery.items || [], item = items[index], card = el("article", { className: "featured-card", style: `--featured-height:${clamp(+gallery.height || 380, 260, 760)}px;--featured-x:${clamp(+gallery.x || 0, -180, 180)}px;--featured-y:${clamp(+gallery.y || 0, -120, 120)}px;--featured-width:${clamp(+gallery.width || 100, 50, 100)}%` });
  card.dataset.galleryId = gallery.id;
  card.setAttribute("aria-live", "polite");
  const media = el("div", { className: "featured-visual" });
  if (!item) {
    media.append(el("div", { className: "featured-empty", textContent: "Add artwork to this carousel in Admin." }));
  } else {
    const src = featuredSrc(gallery, item), type = featuredMediaType(item);
    if (type === "image") media.append(el("img", { src, alt: item.title || item.fileName || "Featured artwork" }));
    else if (type === "video") media.append(el("video", { className: "featured-video", src, controls: true, playsInline: true, preload: "metadata", ariaLabel: item.title || item.fileName || "Featured video" }));
    else if (type === "model") media.append(el("div", { className: "featured-model" }, el("span", { className: "featured-loading", textContent: "Loading 3D artwork…" })));
    else {
      const ext = extOf(item.fileName || item.src).toUpperCase() || "FILE";
      media.append(el("div", { className: "featured-download" },
        el("span", { className: "featured-file-type", textContent: ext }),
        el("p", { textContent: item.title || item.fileName || "Download artwork" }),
        el("a", { className: "featured-file-link", href: src, download: item.fileName || item.title || "artwork", textContent: "Download file" })
      ));
    }
    media.append(el("span", { className: "featured-index", textContent: `${String(index + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}` }));
  }
  const details = el("div", { className: "featured-details" });
  details.append(
    el("p", { className: "featured-overline", textContent: `${gallery.title || "Featured Art"} · CURRENTLY ON VIEW` }),
    el("h3", { textContent: item?.title || (items.length ? "Untitled" : "No artwork yet") }),
    el("p", { className: "featured-caption", textContent: item?.caption || "" })
  );
  const isLiked = !!item && likedFeatured.has(item.id);
  const like = el("button", { className: "featured-like" + (isLiked ? " liked" : ""), type: "button", disabled: !item });
  like.setAttribute("aria-pressed", String(isLiked));
  like.setAttribute("aria-label", item ? `${isLiked ? "Unlike" : "Like"} ${item.title || "this artwork"}` : "No artwork to like");
  like.append(el("span", { className: "featured-heart", textContent: isLiked ? "♥" : "♡" }), document.createTextNode(` ${isLiked ? "Liked" : "Like"} · ${isLiked ? 1 : 0}`));
  like.onclick = () => {
    if (likedFeatured.has(item.id)) likedFeatured.delete(item.id); else likedFeatured.add(item.id);
    try { localStorage.setItem(FEATURED_LIKES_KEY, JSON.stringify([...likedFeatured])); } catch (err) { console.error("Could not save artwork reaction:", err); }
    renderFeaturedGallery(gallery);
  };
  const controls = el("div", { className: "featured-controls" });
  const prev = el("button", { className: "featured-nav", type: "button", textContent: "←", disabled: items.length < 2, onclick: () => showFeatured(gallery.id, index - 1) });
  prev.setAttribute("aria-label", "Previous artwork");
  const dots = el("div", { className: "featured-dots" });
  dots.setAttribute("aria-label", "Choose artwork");
  dots.replaceChildren(...items.map((entry, itemIndex) => {
    const dot = el("button", { className: "featured-dot" + (itemIndex === index ? " active" : ""), type: "button", title: entry.title || `Artwork ${itemIndex + 1}`, onclick: () => showFeatured(gallery.id, itemIndex) });
    dot.setAttribute("aria-label", `Show artwork ${itemIndex + 1}`);
    dot.setAttribute("aria-current", String(itemIndex === index));
    return dot;
  }));
  const next = el("button", { className: "featured-nav", type: "button", textContent: "→", disabled: items.length < 2, onclick: () => showFeatured(gallery.id, index + 1) });
  next.setAttribute("aria-label", "Next artwork");
  controls.append(prev, dots, next);
  details.append(like, controls);
  card.append(media, details);
  return card;
}
function renderFeaturedGallery(gallery) {
  const host = $("#featuredGalleries"), old = [...host.children].find(node => node.dataset.galleryId === gallery.id);
  disposeFeaturedModel(gallery.id);
  const index = featuredIndexes.get(gallery.id) || 0, card = createFeaturedGallery(gallery, index);
  if (old) old.replaceWith(card); else host.append(card);
  const item = (gallery.items || [])[index];
  const box = item && $(".featured-model", card);
  if (box) mountFeaturedModel(gallery, item, box);
  updateFeaturedAutoplay();
}
function showFeatured(galleryId, index) {
  const gallery = (state.featuredGalleries || []).find(entry => entry.id === galleryId), items = gallery?.items || [];
  if (!gallery || !items.length) return;
  featuredIndexes.set(galleryId, (index + items.length) % items.length);
  renderFeaturedGallery(gallery);
}
function portfolioAssetSrc(asset) {
  return asset?.src === "idb" ? blobUrlSync(asset.blobKey) : asset?.src || "";
}
function safePortfolioUrl(value) {
  const url = String(value || "").trim();
  return /^https?:\/\//i.test(url) ? url : "";
}
function renderPortfolioSections() {
  renderAboutSection(); renderSkillsSection(); renderProjectsSection();
}
function renderAboutSection() {
  const info = state.personalInfo || {}, host = $("#aboutContent");
  $("#aboutHeading").textContent = state.aboutTitle || "About Me";
  $("#aboutLead").textContent = "";
  $("#aboutLead").hidden = true;
  $("#aboutSection").dataset.layout = state.aboutLayout || "editorial";

  const story = el("article", { className: "about-story" },
    el("p", { className: "portfolio-kicker", textContent: "A little about my journey" }),
    el("h3", { textContent: info.fullName || state.name || "The creative behind the work" }),
    el("p", { className: "about-role", textContent: info.title || state.role || "" }),
    el("p", { className: "about-copy", textContent: state.aboutBio || info.summary || "Add a personal introduction in Admin to share your story." })
  );
  const details = [];
  if (info.location) details.push(el("div", { className: "about-detail" }, el("span", { textContent: "Based in" }), el("b", { textContent: info.location })));
  if (info.email) details.push(el("div", { className: "about-detail" }, el("span", { textContent: "Email" }), el("a", { href: "mailto:" + info.email, textContent: info.email })));
  if (info.phone) details.push(el("div", { className: "about-detail" }, el("span", { textContent: "Phone" }), el("a", { href: "tel:" + String(info.phone).replace(/[^\d+*#,;]/g, ""), textContent: info.phone })));
  const website = safePortfolioUrl(info.website);
  if (website) details.push(el("div", { className: "about-detail" }, el("span", { textContent: "Portfolio" }), el("a", { href: website, target: "_blank", rel: "noopener", textContent: info.website })));
  const profile = el("aside", { className: "about-profile" },
    el("p", { className: "portfolio-kicker", textContent: "Personal info" }),
    ...details
  );
  if (!details.length) profile.append(el("p", { className: "about-muted", textContent: "Add your contact details in Admin when you are ready." }));

  const education = (state.education || []).filter(item => item.degree || item.school);
  const achievements = (state.achievements || []).filter(item => item.title || item.issuer);
  const records = el("div", { className: "about-records" });
  if (education.length) records.append(el("section", { className: "about-record-group" },
    el("h3", { textContent: "Education" }),
    ...education.map(item => el("article", { className: "about-record" },
      el("h4", { textContent: item.degree || item.school }),
      el("p", { textContent: [item.school, item.years].filter(Boolean).join(" · ") }),
      item.detail ? el("p", { className: "about-record-detail", textContent: item.detail }) : document.createTextNode("")
    ))
  ));
  if (achievements.length) records.append(el("section", { className: "about-record-group" },
    el("h3", { textContent: "Accomplishments & achievements" }),
    ...achievements.map(item => el("article", { className: "about-record" },
      el("h4", { textContent: item.title || item.issuer }),
      el("p", { textContent: [item.issuer, item.year].filter(Boolean).join(" · ") }),
      item.detail ? el("p", { className: "about-record-detail", textContent: item.detail }) : document.createTextNode("")
    ))
  ));
  if (records.childElementCount) story.append(records);

  const resume = el("article", { className: "resume-card" },
    el("div", { className: "resume-card-head" },
      el("div", {}, el("p", { className: "portfolio-kicker", textContent: "Resume" }), el("h3", { textContent: "Experience at a glance" }))
    )
  );
  if (state.resumeDraft) resume.append(el("pre", { className: "resume-preview", textContent: state.resumeDraft }));
  else resume.append(el("p", { className: "about-muted", textContent: "Your editable resume draft will appear here after you generate it in Admin." }));

  const cvFile = state.cvFile, cvUrl = safePortfolioUrl(state.cvUrl);
  if (cvFile?.src === "idb") {
    const src = portfolioAssetSrc(cvFile);
    if (src) profile.append(el("a", { className: "portfolio-link", href: src, download: cvFile.fileName || "CV.pdf", textContent: "Download CV" }));
  } else if (cvUrl) profile.append(el("a", { className: "portfolio-link", href: cvUrl, target: "_blank", rel: "noopener", textContent: "View CV" }));

  host.replaceChildren(story, profile, resume);
}
function renderSkillsSection() {
  const host = $("#skillsGrid");
  host.dataset.layout = state.skillsLayout || "cards";
  host.replaceChildren(...(state.skills || []).map(skill => {
    const style = ["photoshop", "illustrator", "corel", "canva", "figma", "custom"].includes(skill.style) ? skill.style : "custom";
    return el("article", { className: "skill-card", "data-style": style },
      el("div", { className: "skill-icon", "aria-hidden": "true", textContent: skill.symbol || "TK" }),
      el("div", { className: "skill-copy" },
        el("h3", { textContent: skill.name || "Toolkit" }),
        el("p", { textContent: skill.category || "Creative toolkit" })
      ),
      el("span", { className: "skill-spark", "aria-hidden": "true", textContent: "✦" })
    );
  }));
  if (!host.childElementCount) host.append(el("p", { className: "portfolio-empty", textContent: "Add your creative tools in Admin." }));
}
function renderProjectMedia(project, key, label) {
  const files = project[key] || [];
  if (!files.length) return document.createTextNode("");
  return el("section", { className: "project-media-group" },
    el("h4", { textContent: label }),
    el("div", { className: "project-media-grid" }, ...files.map(file => {
      const src = portfolioAssetSrc(file);
      return src ? el("figure", { className: "project-media" },
        el("img", { src, alt: `${project.title || "Project"} — ${label}`, loading: "lazy" }),
        file.caption ? el("figcaption", { textContent: file.caption }) : document.createTextNode("")
      ) : document.createTextNode("");
    }))
  );
}
function renderProjectsSection() {
  const host = $("#projectsGrid");
  host.dataset.layout = state.projectsLayout || "editorial";
  host.replaceChildren(...(state.projects || []).map(project => {
    const card = el("article", { className: "project-card" },
      el("div", { className: "project-copy" },
        el("p", { className: "portfolio-kicker", textContent: "Selected project" }),
        el("h3", { textContent: project.title || "Untitled project" }),
        project.overview ? el("p", { className: "project-overview", textContent: project.overview }) : document.createTextNode(""),
        project.description ? el("p", { className: "project-description", textContent: project.description }) : document.createTextNode("")
      ),
      el("div", { className: "project-gallery" },
        renderProjectMedia(project, "mockups", "Mockups"),
        renderProjectMedia(project, "photos", "Real project photos")
      )
    );
    const support = [];
    if (project.process) support.push(el("details", { className: "project-support" }, el("summary", { textContent: "Creative process" }), el("p", { textContent: project.process })));
    if (project.finalOutput) support.push(el("details", { className: "project-support" }, el("summary", { textContent: "Final output" }), el("p", { textContent: project.finalOutput })));
    if (support.length) card.append(el("div", { className: "project-support-row" }, ...support));
    return card;
  }));
  if (!host.childElementCount) host.append(el("p", { className: "portfolio-empty", textContent: "Your projects will appear here when you add them in Admin." }));
  const cta = $("#projectCta");
  cta.hidden = !(state.ctaTitle || state.ctaText || state.ctaButton);
  $("#projectCtaTitle").textContent = state.ctaTitle || "Let's create something memorable.";
  $("#projectCtaText").textContent = state.ctaText || "";
  $("#projectCtaButton").textContent = state.ctaButton || "Commission or collaborate";
}
function downloadResume() {
  if (!state.resumeDraft) return;
  const blob = new Blob([state.resumeDraft], { type: "text/plain;charset=utf-8" }), href = URL.createObjectURL(blob);
  const name = (state.personalInfo?.fullName || state.name || "resume").trim().replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "resume";
  const link = el("a", { href, download: `${name}-resume.txt` });
  document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(href), 1000);
}
function updateFeaturedAutoplay() {
  const galleries = state.featuredGalleries || [];
  const hasCarousel = galleries.some(gallery => (gallery.items || []).length > 1);
  if (featuredTimer && !hasCarousel) { clearInterval(featuredTimer); featuredTimer = null; }
  if (!featuredTimer && hasCarousel && !$("#featured").hidden) {
    featuredTimer = setInterval(() => {
      if (document.hidden || $("#featured").hidden) return;
      (state.featuredGalleries || []).forEach(gallery => {
        const items = gallery.items || [];
        if (items.length > 1) showFeatured(gallery.id, (featuredIndexes.get(gallery.id) || 0) + 1);
      });
    }, 10000);
  }
}
async function mountFeaturedModel(gallery, item, box) {
  const token = Symbol();
  featuredModelTokens.set(gallery.id, token);
  try {
    const file = item.src === "idb" ? getBlobSync(featuredBlobKey(gallery, item)) : null;
    const buffer = file ? await file.arrayBuffer() : await (await fetch(item.src)).arrayBuffer();
    const ext = extOf(item.fileName || item.src);
    if (!box.isConnected || featuredModelTokens.get(gallery.id) !== token) return;
    const viewer = await createThreeViewer(
      box,
      buffer,
      ext,
      accent(),
      () => box.isConnected && featuredModelTokens.get(gallery.id) === token,
    );
    if (!viewer) return;
    if (!box.isConnected || featuredModelTokens.get(gallery.id) !== token) {
      viewer.dispose();
      return;
    }
    featuredViewers.set(gallery.id, viewer);
  } catch (err) {
    if (!box.isConnected || featuredModelTokens.get(gallery.id) !== token) return;
    console.error("Featured 3D artwork:", err);
    const link = el("a", { className: "featured-file-link", href: featuredSrc(gallery, item), download: item.fileName || "artwork-model", textContent: "Couldn't preview model · Download file" });
    box.replaceChildren(link);
  }
}
$("#explore").onclick = e => {
  e.preventDefault();
  const section = $("#featured");
  ["featured", "aboutSection", "skillsSection", "projectsSection"].forEach(id => { $("#" + id).hidden = false; });
  $("#explore").setAttribute("aria-expanded", "true");
  updateFeaturedAutoplay();
  const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  requestAnimationFrame(() => section.scrollIntoView({ behavior, block: "start" }));
};

function renderAvail() {
  const anyOpen = state.commOpen || state.collabOpen;
  const status = state.commOpen && state.collabOpen ? "Open" : state.commOpen ? "Commissions Open" : state.collabOpen ? "Collabs Open" : "Closed";
  $("#avail").replaceChildren(...(state.combinedLabel ? [el("button", {
    type: "button", className: "pill " + (anyOpen ? "open" : "closed"),
    onclick: () => openChat(state.commOpen ? "commission" : "collab")
  }, el("i"), document.createTextNode(state.combinedLabel), el("small", { textContent: status }))] : []));
}

/* Personal info rows + social icons under the description (the owner decides what visitors see) */
let infoVisitorOpen = null;                      // set when a visitor clicks the toggle
function renderInfo() {
  const rows = (state.infoItems || []).filter(i => i.show !== false && (i.label || i.value));
  const wrap = $("#infoWrap"), collapsible = state.infoToggle !== false;
  wrap.hidden = state.showInfo === false || !rows.length;
  $("#infoList").replaceChildren(...rows.map(i => el("div", { className: "info-row" }, el("span", { textContent: i.label }), el("b", { textContent: i.value }))));
  const open = !collapsible || (infoVisitorOpen ?? state.infoOpen !== false);
  wrap.classList.toggle("collapsed", !open);
  $("#infoToggle").hidden = !collapsible;
  $("#infoToggle").setAttribute("aria-expanded", String(open));

  const links = (state.socials || []).filter(s => s.show !== false).map(s => ({ href: socialHref(s), p: platformOf(s) })).filter(x => x.href);
  const box = $("#socials");
  box.dataset.off = state.showSocials === false ? "1" : "0";     // hidden from visitors, but you still see it faded while editing
  box.replaceChildren(
    ...links.map(({ href, p }) => el("a", { className: "soc", href, target: href.startsWith("mailto:") ? "_self" : "_blank", rel: "noopener", title: p.label, innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true">${p.icon}</svg>` })),
    el("button", { className: "soc-add", type: "button", title: "Add a social account", textContent: "+", onclick: () => { showTab("info"); addSocial(); } })
  );
}
$("#infoToggle").onclick = () => { infoVisitorOpen = $("#infoWrap").classList.contains("collapsed"); renderInfo(); };

function applyVisuals() {
  const h = $(".home").style, r = document.documentElement.style, b = $("#board").style;
  [["--arch-x", "archX"], ["--arch-y", "archY"], ["--arch-w", "archW"], ["--arch-h", "archH"], ["--model-x", "modelX"], ["--model-y", "modelY"],
   ["--model-s", "modelS"], ["--name-x", "nameX"], ["--name-y", "nameY"], ["--desc-x", "descX"], ["--desc-y", "descY"], ["--exp-x", "expX"], ["--exp-y", "expY"]]
    .forEach(([v, k]) => h.setProperty(v, state[k] ?? 0));
  $("#orbit").dataset.shape = state.modelShape; $("#orbit").dataset.poly = POLY_SHAPES.has(state.modelShape) ? "1" : "0";
  $("#archBox").dataset.hint = state.boardHint || "";
  r.setProperty("--brand-font", `"${state.brandFont}", Georgia, serif`);
  r.setProperty("--brand-weight", state.brandWeight);
  r.setProperty("--brand-size", state.brandSize + "rem");
  r.setProperty("--brand-ls", state.brandSpacing + "em");
  r.setProperty("--brand-style", state.brandItalic ? "italic" : "normal");
  r.setProperty("--brand-tt", state.brandUpper ? "uppercase" : "none");
  r.setProperty("--brand-x", state.brandX);
  r.setProperty("--brand-y", state.brandY);
  b.setProperty("--board-bg", state.boardBg);
  b.setProperty("--board-op", state.boardOpacity);
  b.setProperty("--board-dim", state.boardDim);
  b.setProperty("--board-w", (state.boardW || 960) + "px");
  b.setProperty("--board-h", (state.boardH || 600) + "px");
  paintAllImages();
}

function renderSwatches(box) {
  box.replaceChildren(...Object.entries(THEMES).map(([key, t]) => el("button", {
    className: "swatch" + (state.theme === key ? " active" : ""), type: "button", title: t.label,
    style: `background:${t.color}`, onclick: () => { state.theme = key; markChanged(); render(); }
  })));
  const picker = el("input", {
    type: "color", value: state.customColor,
    oninput: () => { state.theme = "custom"; state.customColor = picker.value; updateSmartTheme(); syncPreview(); },
    onchange: () => { markChanged(); render(); }
  });
  box.append(el("button", { className: "swatch custom" + (state.theme === "custom" ? " active" : ""), type: "button", title: "Custom color" }, picker));
}

const systemColorScheme = window.matchMedia("(prefers-color-scheme: dark)");
let selectedMode = "system";
function applyMode(m, quiet) {
  if (!["system", "light", "dark", "warm", "cool"].includes(m)) m = "system";
  selectedMode = m;
  const resolvedMode = m === "system" ? (systemColorScheme.matches ? "dark" : "light") : m;
  document.documentElement.dataset.mode = resolvedMode;
  document.documentElement.style.colorScheme = resolvedMode === "dark" ? "dark" : "light";
  updateSmartTheme();
  if (!quiet) { try { localStorage.setItem(MODE_KEY, m); } catch { /* ignore */ } syncPreview(); }
  $$("#modes button").forEach(b => b.classList.toggle("on", b.dataset.m === m));
}
$$("#modes button").forEach(b => b.onclick = () => applyMode(b.dataset.m));
systemColorScheme.addEventListener("change", () => {
  if (selectedMode !== "system") return;
  applyMode("system", true);
  syncPreview();
});

/* ================= Search ================= */
const S = $("#search"), SB = $("#searchBox");
const openSearch = () => { S.classList.add("open"); SB.focus({ preventScroll: true }); };
const closeSearch = () => { S.classList.remove("open"); SB.value = ""; SB.blur(); runSearch(); };
S.onmouseenter = openSearch;
S.onmouseleave = () => { if (!SB.value) closeSearch(); };
$("#btnSearch").onclick = openSearch;
SB.oninput = runSearch;
document.addEventListener("pointerdown", e => { if (!S.contains(e.target)) closeSearch(); });
function runSearch() {
  const q = SB.value.trim().toLowerCase();
  $$(".line, .ticker .t, #name, #role").forEach(n => {
    const text = n.textContent, i = text.toLowerCase().indexOf(q);
    if (!q || i < 0) { if (n.children.length) n.textContent = text; return; }
    n.replaceChildren(text.slice(0, i), el("mark", { textContent: text.slice(i, i + q.length) }), text.slice(i + q.length));
  });
}

/* ================= Music (Spotify playlists) ================= */
function spotifyEmbed(url) {
  const m = String(url || "").trim().match(/(?:open\.spotify\.com\/(?:intl-[a-z]+\/)?|spotify:)(track|album|playlist|artist|episode|show)[\/:]([A-Za-z0-9]+)/);
  return m ? { uri: `spotify:${m[1]}:${m[2]}`, h: /track|episode/.test(m[1]) ? 152 : 352 } : null;
}
function getAllTracks() {
  const list = [];
  if (spotifyEmbed(state.spotify)) list.push({ id: "main", title: state.spotifyTitle || "Playlist", url: state.spotify });
  (state.spotifyList || []).forEach((t, idx) => {
    if (spotifyEmbed(t.url)) list.push({ id: t.id, title: t.title || `Playlist ${idx + 2}`, url: t.url });
  });
  return list;
}
let activeTrackIdx = 0, spApi = null, spCtl = null, spUri = "", spWantPlay = false;
window.onSpotifyIframeApiReady = api => { spApi = api; renderMusic(); };
if (!PREVIEW) document.head.append(el("script", { src: "https://open.spotify.com/embed/iframe-api/v1", async: true }));

function renderMusic() {
  const tracks = getAllTracks();
  if (activeTrackIdx >= tracks.length) activeTrackIdx = 0;
  const e = tracks[activeTrackIdx] ? spotifyEmbed(tracks[activeTrackIdx].url) : null;
  $("#musicPop").classList.toggle("empty", !e);
  const nav = $("#musicNav"), sel = $("#spTrackSelect");
  nav.hidden = !tracks.length;
  $("#musicPop").classList.toggle("single", tracks.length < 2);
  if (tracks.length) sel.replaceChildren(...tracks.map((t, idx) => el("option", { value: String(idx), textContent: t.title, selected: idx === activeTrackIdx })));
  const prof = $("#spProfile");
  prof.hidden = !/^https?:\/\//.test(state.spotifyProfile || "");
  prof.href = state.spotifyProfile || "#";
  if (PREVIEW || !spApi) return;
  if (!e) { $("#musicPop iframe")?.replaceWith(el("div", { id: "spHost" })); spCtl = null; spUri = ""; return; }
  if (spCtl) {
    if (spUri !== e.uri) { spCtl.loadUri(e.uri); spUri = e.uri; }
    const f = $("#musicPop iframe"); if (f) f.height = e.h;
    return;
  }
  if (!$("#spHost")) return;
  spUri = e.uri;
  spApi.createController($("#spHost"), { uri: e.uri, width: "100%", height: e.h }, ctl => {
    spCtl = ctl; ctl.addListener("ready", () => { if (spWantPlay) { spWantPlay = false; ctl.play(); } });
  });
}
function switchTrack(idx, autoPlay = true) {
  const tracks = getAllTracks(); if (!tracks.length) return;
  activeTrackIdx = (idx + tracks.length) % tracks.length;
  spWantPlay = autoPlay; renderMusic();
  if (autoPlay && spCtl) spCtl.play();
}
$("#spTrackSelect").onchange = e => switchTrack(Number(e.target.value));
$("#spPrev").onclick = () => switchTrack(activeTrackIdx - 1);
$("#spNext").onclick = () => switchTrack(activeTrackIdx + 1);
$("#spShuffle").onclick = () => {
  const len = getAllTracks().length;
  if (len <= 1) return switchTrack(0);
  let next = activeTrackIdx;
  while (next === activeTrackIdx) next = Math.floor(Math.random() * len);
  switchTrack(next);
};
const musicPop = $("#musicPop");
$("#btnMusic").onclick = e => { e.stopPropagation(); $("#btnMusic").classList.toggle("playing", musicPop.classList.toggle("show")); };
document.addEventListener("click", e => { if (!musicPop.contains(e.target)) { musicPop.classList.remove("show"); $("#btnMusic").classList.remove("playing"); } });

function showSplash() { const s = $("#splash"); $("#splashBrand").textContent = state.brand; s.classList.remove("leaving"); s.hidden = false; }
function hideSplash() { const s = $("#splash"); s.classList.add("leaving"); setTimeout(() => { s.hidden = true; }, 600); }
$("#enterMusic").onclick = () => { if (spCtl) spCtl.play(); else spWantPlay = true; hideSplash(); };
$("#enterSilent").onclick = hideSplash;

/* ================= Contact modal & drawer ================= */
function renderChat() {
  const kind = $("#cKind")?.value || "commission";
  $("#chatTitle").textContent = kind === "collab" ? "Let's collaborate" : "Let's work together";
  $("#chatGreet").textContent = state.chatGreeting;
  const types = state.chatTypes.split(",").map(s => s.trim()).filter(Boolean), cur = $("#cType").value;
  $("#cType").replaceChildren(...types.map(t => el("option", { value: t, textContent: t })));
  if (types.includes(cur)) $("#cType").value = cur;
  const socials = (state.showSocials === false ? [] : state.socials || []).filter(s => s.show !== false).map(s => ({ url: socialHref(s), label: platformOf(s).label + (s.value && !/^https?:|^mailto:/i.test(s.value) ? " · " + s.value : "") })).filter(l => l.url);
  const extras = state.chatLinks.filter(l => /^https?:\/\//.test(l.url)).map(l => ({ url: l.url, label: l.label || l.url }));
  const links = [...socials, ...extras];
  $("#chatLinks").replaceChildren(...(links.length
    ? links.map(l => el("a", { className: "chat-link", href: l.url, target: l.url.startsWith("mailto:") ? "_self" : "_blank", rel: "noopener", textContent: l.label }))
    : [el("p", { className: "chat-note", textContent: "No direct links added yet." })]));
  $("#cNote").textContent = state.chatEmail ? "" : "No email configured yet. Use Copy message or the Direct Links tab.";
}
const chatTab = t => {
  $$("[data-ct]").forEach(b => b.classList.toggle("on", b.dataset.ct === t));
  $$("[data-cp]").forEach(p => p.hidden = p.dataset.cp !== t);
};
function openChat(kind = "commission", tab = "commission") { if ($("#cKind")) $("#cKind").value = kind; renderChat(); chatTab(tab); toggle("#chatBackdrop", false); }
const closeChat = () => toggle("#chatBackdrop", true);
$("#cKind").onchange = renderChat;
$("#chatClose").onclick = closeChat;
$("#chatBackdrop").onpointerdown = e => { if (e.target.id === "chatBackdrop") closeChat(); };
$$("[data-ct]").forEach(b => b.onclick = () => chatTab(b.dataset.ct));
function composeMsg() {
  const kind = $("#cKind").value === "collab" ? "Collaboration" : "Commission", type = $("#cType").value;
  return { subject: `${kind} request: ${type}`, body: `Hi ${state.name || ""},\n\nInquiry: ${kind}\nName: ${$("#cName").value}\nEmail: ${$("#cEmail").value}\nCategory: ${type}\nBudget: ${$("#cBudget").value || "Not specified"}\n\n${$("#cMsg").value}\n` };
}
$("#cSend").onclick = () => {
  if (!state.chatEmail) return $("#cNote").textContent = "No email added yet. Use Copy message instead.";
  const m = composeMsg(); location.href = `mailto:${state.chatEmail}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`;
};
$("#cCopy").onclick = async () => {
  const m = composeMsg();
  try { await navigator.clipboard.writeText(m.subject + "\n\n" + m.body); $("#cNote").textContent = "Copied! Paste it into any message or email."; }
  catch { $("#cNote").textContent = "Couldn't copy automatically. Select the text and copy it."; }
};

$("#btnMenu").onclick = () => toggle("#drawer", false);
$$("[data-close]").forEach(b => b.onclick = () => toggle("#" + b.dataset.close, true));
$("#openContact").onclick = e => { e.preventDefault(); toggle("#drawer", true); openChat("commission"); };
$("#projectCtaButton").onclick = () => openChat("commission");
$("#drawerLogout").onclick = () => { logout(); toggle("#drawer", true); showSplash(); };
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!$("#chatBackdrop").hidden) return closeChat();
  if (!$("#board").hidden) return closeBoard();
  if (!$("#admin").hidden) return attemptCloseAdmin();
  ["#drawer", "#gate"].forEach(s => toggle(s, true)); musicPop.classList.remove("show"); closeSearch();
});

/* ================= Admin auth & lifecycle ================= */
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
async function hashPw(pw, salt) {
  if (window.crypto?.subtle) {
    const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 150000 }, key, 256));
  }
  let h = 5381; for (const c of salt + pw) h = (h * 33) ^ c.charCodeAt(0);
  return "x" + (h >>> 0).toString(16);
}
const getPw = () => { try { return JSON.parse(localStorage.getItem(PW_KEY)); } catch { return null; } };
async function setPw(pw) { const salt = uid() + uid(); localStorage.setItem(PW_KEY, JSON.stringify({ salt, hash: await hashPw(pw, salt) })); }

let unlocked = false, idleTimer, currentTab = "content";
function requestAdmin() {
  if (sanityEnabled) {
    if (!SANITY_STUDIO_URL) {
      alert("Set VITE_SANITY_STUDIO_URL to open the Sanity Studio.");
      return;
    }
    window.open(SANITY_STUDIO_URL, "_blank", "noopener,noreferrer");
    return;
  }
  toggle("#drawer", true);
  if (unlocked || !REQUIRE_PASSWORD) return openAdmin();
  const has = !!getPw();
  $("#gateTitle").textContent = has ? "Admin login" : "Create admin password";
  $("#gateHint").textContent = has ? "Enter your password to edit this site." : "Choose a password (6+ characters).";
  $("#gatePw2").hidden = has; $("#gatePw").value = $("#gatePw2").value = $("#gateErr").textContent = "";
  toggle("#gate", false); $("#gatePw").focus();
}
$("#gateForm").onsubmit = async e => {
  e.preventDefault();
  const pw = $("#gatePw").value, stored = getPw(), err = $("#gateErr");
  if (!stored) {
    if (pw.length < 6) return err.textContent = "Use at least 6 characters.";
    if (pw !== $("#gatePw2").value) return err.textContent = "The passwords don't match.";
    await setPw(pw);
  } else if (await hashPw(pw, stored.salt) !== stored.hash) {
    err.textContent = "Wrong password. Try again.";
    const c = $(".gate-card"); c.classList.remove("shake"); void c.offsetWidth; c.classList.add("shake"); return;
  }
  $("#gatePw").value = ""; toggle("#gate", true); openAdmin();
};
$$("[data-close=gate]").forEach(b => b.onclick = () => { $("#gatePw").value = $("#gatePw2").value = ""; });
const adminLink = $("#openAdmin");
adminLink.onclick = e => {
  e.preventDefault();
  if (sanityEnabled) {
    if (SANITY_STUDIO_URL) window.open(SANITY_STUDIO_URL, "_blank", "noopener,noreferrer");
    else alert("Set VITE_SANITY_STUDIO_URL to open the Sanity Studio.");
    return;
  }
  requestAdmin();
};
$("#savePw").onclick = async () => {
  const a = $("#newPw").value, b = $("#newPw2").value, msg = $("#pwMsg");
  if (a.length < 6) return msg.textContent = "Use at least 6 characters.";
  if (a !== b) return msg.textContent = "The passwords don't match.";
  await setPw(a); $("#newPw").value = $("#newPw2").value = ""; msg.textContent = "Password changed.";
};
if (sanityEnabled) {
  if (SANITY_STUDIO_URL) {
    adminLink.href = SANITY_STUDIO_URL;
    adminLink.target = "_blank";
    adminLink.rel = "noopener noreferrer";
    adminLink.textContent = "Open Sanity Studio";
    adminLink.hidden = false;
  } else {
    adminLink.hidden = true;
  }
} else if (!REQUIRE_PASSWORD) {
  adminLink.hidden = false;
}

const logo = $("#logo"); let hold;
logo.onpointerdown = e => { if (!PREVIEW && e.button <= 0) { clearTimeout(hold); hold = setTimeout(requestAdmin, 5000); } };
["pointerup", "pointerleave", "pointercancel"].forEach(t => logo.addEventListener(t, () => clearTimeout(hold)));
logo.oncontextmenu = e => e.preventDefault();

function openAdmin() {
  unlocked = true; $("#admin").hidden = false; document.body.classList.add("editing");
  $("#board").classList.toggle("editing", !$("#board").hidden);
  setDirty(hasUnsavedChanges); if (!hasUnsavedChanges) setStatus(serverMode ? "Saved to the server" : "Saved");
  const f = $("#pvFrame");                                            // start the preview first, whatever happens below
  if (!f.getAttribute("src")) f.src = location.href.split("#")[0].split("?")[0] + "?preview=1"; else syncPreview();
  try { renderAdmin(); } catch (err) { console.error("Admin panel:", err); }
  showTab(currentTab); bumpIdle();
}
function revertUnsaved() {
  if (!hasUnsavedChanges) return;
  state = withStateDefaults((sqldb && readStateRow()) || readLocalFallback());
  setDirty(false); refreshImage(); render();
}
function attemptCloseAdmin() {
  if (hasUnsavedChanges && !confirm("You have unsaved changes. Close Admin and discard them?")) return;
  revertUnsaved(); hideAdmin();
}
function hideAdmin() { $("#admin").hidden = true; document.body.classList.remove("editing"); $("#board").classList.remove("editing"); }
function logout() {
  clearTimeout(idleTimer); revertUnsaved(); unlocked = false; hideAdmin(); closeBoard();
  $$("#admin input[type=password]").forEach(i => i.value = ""); $("#pwMsg").textContent = "";
}
$("#hideAdmin").onclick = attemptCloseAdmin;
const bumpIdle = () => { clearTimeout(idleTimer); if (unlocked) idleTimer = setTimeout(logout, 5 * 60 * 1000); };
$("#admin").oninput = $("#admin").onclick = bumpIdle;

function showTab(t) {
  currentTab = t;
  $$("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.t === t));
  $$("#admin fieldset").forEach(f => f.hidden = f.dataset.tab !== t);
  if (t === "board" && isEditing()) openBoard(true);
  syncPreview();                                     // the live preview shows the board while this tab is open
}
$$("#tabs button").forEach(b => b.onclick = () => showTab(b.dataset.t));

/* ================= Admin controls ================= */
const extOf = u => String(u).split(/[?#]/)[0].split(".").pop().toLowerCase();

function renderAdmin() {
  const safe = (name, fn) => { try { fn(); } catch (err) { console.error("Admin:", name, err); } };   // a problem in one part never blocks the rest
  fillFontSelects();
  $$("[data-key]").forEach(inp => {
    const k = inp.dataset.key, v = String(state[k] ?? ""), up = v.startsWith("data:") || v === "idb";
    inp.value = up ? "" : v;
    inp.placeholder = up ? "(uploaded file in SQLite)" : inp.getAttribute("placeholder") || "";
    inp.oninput = () => { state[k] = inp.value; markChanged(); if (k === "image") refreshImage(); render(); };
  });
  const mu = $("#modelUrl");
  mu.value = state.model && state.model !== "idb" ? state.model : "";
  $("#modelNote").textContent = state.model === "idb" ? `Using SQLite file: ${state.modelName}` : "STL and 3MF files use your accent color; GLB and GLTF keep their own materials.";
  mu.onchange = () => { state.model = mu.value.trim(); state.modelExt = extOf(mu.value); state.modelRev++; markChanged(); render(); renderAdmin(); };

  renderList("lines", "#listLines", "Description line");
  renderList("ticker", "#listTicker", "Bottom text");
  safe("featured artwork", renderFeaturedAdmin);
  safe("about", renderAboutAdmin); safe("skills", renderSkillsAdmin); safe("projects", renderProjectsAdmin);
  safe("links", renderLinks); safe("playlists", renderTracks); safe("info", renderInfoAdmin); safe("socials", renderSocialsAdmin);
  safe("fonts", renderFontList); safe("inspector", syncInspector); safe("notes", updateDbNotes);

  $$("[data-set]").forEach(c => {
    const k = c.dataset.set;
    if (c.type === "checkbox") c.checked = !!state[k]; else c.value = state[k] ?? 0;
    c.oninput = () => { state[k] = c.type === "checkbox" ? c.checked : c.type === "range" ? +c.value : c.value; if (k === "infoOpen" || k === "infoToggle") infoVisitorOpen = null;
    markChanged(); applyVisuals(); renderAvail(); renderInfo(); renderChat();
    if (["aboutLayout", "skillsLayout", "projectsLayout"].includes(k)) renderPortfolioSections(); };
  });
  $("#imgReset").onclick = () => { Object.assign(state, { imageZoom: 100, imageX: 0, imageY: 0 }); markChanged(); applyVisuals(); renderAdmin(); };
  $("#layReset").onclick = () => { Object.assign(state, LAYOUT_DEFAULTS); markChanged(); applyVisuals(); renderAdmin(); };
  $("#modelReset").onclick = () => { Object.assign(state, { modelX: 0, modelY: 0, modelS: 100 }); markChanged(); applyVisuals(); renderAdmin(); };
  $("#brandReset").onclick = () => { Object.assign(state, BRAND_DEFAULTS); markChanged(); applyVisuals(); renderAdmin(); };
  $("#resetBoardSize").onclick = () => { Object.assign(state, { boardW: 960, boardH: 600 }); markChanged(); applyVisuals(); renderAdmin(); };
  $("#addFeaturedCarousel").onclick = () => {
    const gallery = { id: uid(), title: `Featured Art ${(state.featuredGalleries || []).length + 1}`, width: 100, height: 380, x: 0, y: 0, items: [] };
    (state.featuredGalleries ||= []).push(gallery);
    featuredIndexes.set(gallery.id, 0);
    markChanged(); renderFeatured(); renderFeaturedAdmin();
  };
  $("#addEducation").onclick = () => { (state.education ||= []).push({ id: uid(), degree: "", school: "", years: "", detail: "" }); markChanged(); renderAboutAdmin(); renderPortfolioSections(); };
  $("#addAchievement").onclick = () => { (state.achievements ||= []).push({ id: uid(), title: "", issuer: "", year: "", detail: "" }); markChanged(); renderAboutAdmin(); renderPortfolioSections(); };
  $("#addSkill").onclick = () => { (state.skills ||= []).push({ id: uid(), name: "", category: "", symbol: "TK", style: "custom" }); markChanged(); renderSkillsAdmin(); renderSkillsSection(); };
  $("#addProject").onclick = () => { (state.projects ||= []).push({ id: uid(), title: "", overview: "", description: "", process: "", finalOutput: "", mockups: [], photos: [] }); markChanged(); renderProjectsAdmin(); renderProjectsSection(); };
  $("#generateResume").onclick = generateResumeDraft;
  safe("shapes", () => $$("[data-shapes]").forEach(box => {
    const key = box.dataset.shapes, list = SHAPES[key === "imageShape" ? "image" : "model"];
    box.replaceChildren(...list.map(([id, label]) => {
      const swatch = el("i"); swatch.dataset.shape = id;          // (dataset can't be assigned through Object.assign)
      return el("button", {
        type: "button", title: label, className: "chip" + (state[key] === id ? " on" : ""),
        onclick: e => { state[key] = id; markChanged(); applyVisuals(); $$(".chip", box).forEach(c => c.classList.toggle("on", c === e.currentTarget)); }
      }, swatch);
    }));
  }));
}

function renderFeaturedAdmin() {
  const box = $("#featuredCarouselList");
  box.replaceChildren(...(state.featuredGalleries || []).map(gallery => {
    const title = el("input", { value: gallery.title || "", placeholder: "Carousel title", oninput: e => { gallery.title = e.target.value; markChanged(); renderFeaturedGallery(gallery); } });
    const controls = el("div", { className: "featured-layout-controls" });
    const range = (key, label, min, max, unit) => {
      const input = el("input", { type: "range", min, max, value: gallery[key] ?? 0 });
      const value = el("output", { textContent: `${gallery[key] ?? 0}${unit}` });
      input.oninput = () => {
        gallery[key] = +input.value;
        value.textContent = `${input.value}${unit}`;
        markChanged(); renderFeaturedGallery(gallery);
      };
      return el("label", { className: "featured-admin-range" },
        el("span", { className: "featured-admin-range-head" }, document.createTextNode(label), value),
        input
      );
    };
    controls.append(
      range("width", "Carousel width", "50", "100", "%"),
      range("height", "Artwork frame height", "260", "760", "px"),
      range("x", "Move left / right", "-180", "180", "px"),
      range("y", "Move up / down", "-120", "120", "px")
    );
    const fileInput = el("input", { type: "file", accept: "*/*", multiple: true });
    fileInput.onchange = async e => {
      const files = [...e.target.files];
      e.target.value = "";
      for (const file of files) await addFeaturedFile(gallery, file);
    };
    const items = el("div", { className: "featured-admin-items" });
    items.replaceChildren(...(gallery.items || []).map(item => {
      const type = featuredMediaType(item), source = featuredSrc(gallery, item);
      const preview = type === "image"
        ? el("img", { className: "featured-admin-thumb", src: source, alt: "" })
        : el("span", { className: "featured-admin-thumb featured-admin-type", textContent: (item.fileName && extOf(item.fileName).toUpperCase()) || type.toUpperCase() });
      const name = el("input", { value: item.title || "", placeholder: "Artwork title", oninput: e => { item.title = e.target.value; markChanged(); renderFeaturedGallery(gallery); } });
      const caption = el("textarea", { value: item.caption || "", placeholder: "Short caption", rows: 2, oninput: e => { item.caption = e.target.value; markChanged(); renderFeaturedGallery(gallery); } });
      const replace = el("input", { type: "file", accept: "*/*", "aria-label": `Replace file for ${item.title || item.fileName || "artwork"}` });
      replace.onchange = async e => {
        const file = e.target.files[0];
        e.target.value = "";
        if (file) await replaceFeaturedFile(gallery, item, file);
      };
      const remove = el("button", { className: "btn small danger", type: "button", textContent: "Remove", onclick: async () => {
        if (item.src === "idb") await delBlob(featuredBlobKey(gallery, item));
        gallery.items = gallery.items.filter(entry => entry.id !== item.id);
        const index = featuredIndexes.get(gallery.id) || 0;
        featuredIndexes.set(gallery.id, Math.min(index, Math.max(0, gallery.items.length - 1)));
        markChanged(); renderFeaturedGallery(gallery); renderFeaturedAdmin();
      } });
      return el("div", { className: "featured-admin-item" },
        preview,
        el("div", { className: "featured-admin-fields" },
          el("label", {}, document.createTextNode("Title"), name),
          el("label", {}, document.createTextNode("Caption"), caption),
          el("label", {}, document.createTextNode("Replace file"), replace),
          remove
        )
      );
    }));
    if (!items.childElementCount) items.append(el("p", { className: "note", textContent: "No artwork yet. Add files to start this carousel." }));
    const status = el("p", { className: "note featured-upload-status", textContent: "Images, MP4, STL, 3MF, GLB, GLTF, and other files are supported." });
    const deleteGallery = el("button", { className: "btn small danger", type: "button", textContent: "Delete carousel", onclick: async () => {
      for (const item of gallery.items || []) if (item.src === "idb") await delBlob(featuredBlobKey(gallery, item));
      disposeFeaturedModel(gallery.id);
      state.featuredGalleries = state.featuredGalleries.filter(entry => entry.id !== gallery.id);
      featuredIndexes.delete(gallery.id);
      markChanged(); renderFeatured(); renderFeaturedAdmin();
    } });
    const carousel = el("section", { className: "featured-admin-carousel" },
      el("div", { className: "featured-admin-carousel-head" },
        el("label", {}, document.createTextNode("Carousel title"), title),
        deleteGallery
      ),
      controls,
      el("label", { className: "featured-admin-upload" }, document.createTextNode("Add artwork files"), fileInput),
      status,
      items
    );
    carousel.dataset.featuredGalleryId = gallery.id;
    return carousel;
  }));
  if (!box.childElementCount) box.append(el("p", { className: "note", textContent: "No carousels yet. Add one to create a featured artwork gallery." }));
}
function renderAboutAdmin() {
  const title = $("[data-about-title]"), bio = $("[data-about-bio]"), draft = $("[data-resume-draft]");
  title.value = state.aboutTitle || "";
  title.oninput = () => { state.aboutTitle = title.value; markChanged(); renderAboutSection(); };
  bio.value = state.aboutBio || "";
  bio.oninput = () => { state.aboutBio = bio.value; markChanged(); renderAboutSection(); };
  draft.value = state.resumeDraft || "";
  draft.oninput = () => { state.resumeDraft = draft.value; markChanged(); renderAboutSection(); };
  const downloadResumeBtn = $("#downloadResumeBtn");
  downloadResumeBtn.disabled = !state.resumeDraft;
  downloadResumeBtn.onclick = downloadResume;
  $$("[data-personal]").forEach(input => {
    const key = input.dataset.personal;
    input.value = state.personalInfo?.[key] || "";
    input.oninput = () => { state.personalInfo[key] = input.value; markChanged(); renderAboutSection(); };
  });
  $("#educationList").replaceChildren(...(state.education || []).map(item => {
    const field = (key, label, placeholder) => {
      const input = el("input", { value: item[key] || "", placeholder, oninput: e => { item[key] = e.target.value; markChanged(); renderAboutSection(); } });
      return el("label", {}, document.createTextNode(label), input);
    };
    const detail = el("textarea", { value: item.detail || "", rows: 2, placeholder: "Optional details", oninput: e => { item.detail = e.target.value; markChanged(); renderAboutSection(); } });
    return el("div", { className: "item stack" },
      field("degree", "Qualification", "Degree or certificate"),
      field("school", "School / institution", "Institution"),
      field("years", "Years", "2022–2025"),
      el("label", {}, document.createTextNode("Details"), detail),
      el("button", { className: "btn small danger", type: "button", textContent: "Remove education", onclick: () => { state.education = state.education.filter(entry => entry.id !== item.id); markChanged(); renderAboutAdmin(); renderAboutSection(); } })
    );
  }));
  $("#achievementList").replaceChildren(...(state.achievements || []).map(item => {
    const field = (key, label, placeholder) => {
      const input = el("input", { value: item[key] || "", placeholder, oninput: e => { item[key] = e.target.value; markChanged(); renderAboutSection(); } });
      return el("label", {}, document.createTextNode(label), input);
    };
    const detail = el("textarea", { value: item.detail || "", rows: 2, placeholder: "Optional details", oninput: e => { item.detail = e.target.value; markChanged(); renderAboutSection(); } });
    return el("div", { className: "item stack" },
      field("title", "Achievement", "Award or accomplishment"),
      field("issuer", "Organization", "Awarding organization"),
      field("year", "Year", "2025"),
      el("label", {}, document.createTextNode("Details"), detail),
      el("button", { className: "btn small danger", type: "button", textContent: "Remove achievement", onclick: () => { state.achievements = state.achievements.filter(entry => entry.id !== item.id); markChanged(); renderAboutAdmin(); renderAboutSection(); } })
    );
  }));
  const cvStatus = $("#cvStatus");
  cvStatus.textContent = state.cvFile?.fileName ? `Current file: ${state.cvFile.fileName}` : state.cvUrl ? "A CV link is saved." : "No CV file added.";
  $("#cvUpload").onchange = async event => {
    const file = event.target.files[0]; event.target.value = "";
    if (!file) return;
    try {
      if (!sqldb) throw new Error("The site database is still starting. Try again in a moment.");
      const blobKey = `cv:${uid()}`;
      await putBlob(blobKey, file);
      if (state.cvFile?.src === "idb") await delBlob(state.cvFile.blobKey);
      state.cvFile = { id: uid(), src: "idb", fileName: file.name, blobKey };
      markChanged(); renderAboutSection(); renderAboutAdmin();
    } catch (err) {
      console.error("CV upload:", err);
      cvStatus.textContent = err.message || `Couldn't upload ${file.name}.`;
    }
  };
  $("#clearCv").onclick = async () => {
    if (state.cvFile?.src === "idb") await delBlob(state.cvFile.blobKey);
    state.cvFile = null; state.cvUrl = "";
    const urlInput = $("[data-key='cvUrl']"); if (urlInput) urlInput.value = "";
    markChanged(); renderAboutSection(); renderAboutAdmin();
  };
}
function generateResumeDraft() {
  const person = state.personalInfo || {}, contact = [person.email, person.phone, person.location, person.website].filter(Boolean).join(" · ");
  const lines = [person.fullName || state.name || "Your Name", person.title || state.role || "", contact, ""];
  if (person.summary || state.aboutBio) lines.push("PROFESSIONAL SUMMARY", person.summary || state.aboutBio, "");
  const education = (state.education || []).filter(item => item.degree || item.school);
  if (education.length) {
    lines.push("EDUCATION");
    education.forEach(item => lines.push([item.degree, item.school, item.years].filter(Boolean).join(" | "), item.detail || ""));
    lines.push("");
  }
  const achievements = (state.achievements || []).filter(item => item.title || item.issuer);
  if (achievements.length) {
    lines.push("ACCOMPLISHMENTS & ACHIEVEMENTS");
    achievements.forEach(item => lines.push([item.title, item.issuer, item.year].filter(Boolean).join(" | "), item.detail || ""));
  }
  state.resumeDraft = lines.join("\n").trim();
  markChanged(); renderAboutAdmin(); renderAboutSection();
}
function renderSkillsAdmin() {
  const styles = [["custom", "Custom"], ["photoshop", "Photoshop"], ["illustrator", "Illustrator"], ["corel", "CorelDRAW"], ["canva", "Canva"], ["figma", "Figma"]];
  $("#skillList").replaceChildren(...(state.skills || []).map(skill => {
    const field = (key, label, placeholder) => {
      const props = { value: skill[key] || "", placeholder, oninput: e => { skill[key] = e.target.value; markChanged(); renderSkillsSection(); } };
      if (key === "symbol") props.maxLength = 8;
      const input = el("input", props);
      return el("label", {}, document.createTextNode(label), input);
    };
    const style = el("select", { onchange: e => { skill.style = e.target.value; markChanged(); renderSkillsSection(); } },
      ...styles.map(([value, label]) => el("option", { value, textContent: label }))
    );
    style.value = skill.style || "custom";
    return el("div", { className: "item stack skill-admin-item" },
      field("name", "Toolkit name", "Toolkit"),
      field("category", "Specialty", "What you use it for"),
      field("symbol", "Icon / monogram", "e.g. Ps, Ai, ✦"),
      el("label", {}, document.createTextNode("Icon style"), style),
      el("button", { className: "btn small danger", type: "button", textContent: "Remove toolkit", onclick: () => { state.skills = state.skills.filter(entry => entry.id !== skill.id); markChanged(); renderSkillsAdmin(); renderSkillsSection(); } })
    );
  }));
}
function renderProjectMediaAdmin(project, key, label) {
  const files = project[key] || [];
  const group = el("div", { className: "project-admin-media" },
    el("b", { textContent: label }),
    el("label", { className: "featured-admin-upload" },
      document.createTextNode(`Add ${label.toLowerCase()}`),
      el("input", { type: "file", accept: "image/*", multiple: true, onchange: async e => {
        const selected = [...e.target.files]; e.target.value = "";
        for (const file of selected) await addProjectMedia(project, key, file);
      } })
    ),
    el("div", { className: "project-admin-thumbs" },
      ...files.map(file => {
        const src = portfolioAssetSrc(file);
        const remove = el("button", { className: "btn small danger", type: "button", textContent: "Remove", onclick: async () => {
          if (file.src === "idb") await delBlob(file.blobKey);
          project[key] = project[key].filter(entry => entry.id !== file.id);
          markChanged(); renderProjectsAdmin(); renderProjectsSection();
        } });
        return el("div", { className: "project-admin-thumb" },
          src ? el("img", { src, alt: file.fileName || label }) : el("span", { textContent: file.fileName || "Image" }),
          remove
        );
      })
    ),
    el("p", { className: "note project-media-status", textContent: files.length ? `${files.length} image${files.length === 1 ? "" : "s"} added.` : "No images added yet." })
  );
  return group;
}
async function addProjectMedia(project, key, file) {
  try {
    if (!sqldb) throw new Error("The site database is still starting. Try again in a moment.");
    const id = uid(), blobKey = `project:${project.id}:${key}:${id}`;
    await putBlob(blobKey, file);
    (project[key] ||= []).push({ id, src: "idb", fileName: file.name, blobKey });
    markChanged(); renderProjectsAdmin(); renderProjectsSection();
  } catch (err) {
    console.error("Project image upload:", err);
    renderProjectsAdmin();
    const section = [...$("#projectList").children].find(node => node.dataset.projectId === project.id);
    const status = section && $(".project-media-status", section);
    if (status) status.textContent = err.message || `Couldn't add ${file.name}.`;
  }
}
function renderProjectsAdmin() {
  const list = $("#projectList");
  list.replaceChildren(...(state.projects || []).map(project => {
    const textarea = (key, label, placeholder, rows = 3) => {
      const input = el("textarea", { value: project[key] || "", placeholder, rows, oninput: e => { project[key] = e.target.value; markChanged(); renderProjectsSection(); } });
      return el("label", {}, document.createTextNode(label), input);
    };
    const card = el("section", { className: "portfolio-admin-project" },
      el("label", {}, document.createTextNode("Project title"), el("input", { value: project.title || "", placeholder: "Project name", oninput: e => { project.title = e.target.value; markChanged(); renderProjectsSection(); } })),
      textarea("overview", "Project overview", "The goal, audience, and central idea.", 3),
      textarea("description", "Description", "Tell visitors about the project.", 4),
      el("div", { className: "project-admin-media-grid" },
        renderProjectMediaAdmin(project, "mockups", "Mockups"),
        renderProjectMediaAdmin(project, "photos", "Real project photos")
      ),
      el("div", { className: "portfolio-admin-grid" },
        textarea("process", "Creative process (supporting detail)", "A short note about your process.", 2),
        textarea("finalOutput", "Final output (supporting detail)", "A short note about the final output.", 2)
      ),
      el("button", { className: "btn small danger", type: "button", textContent: "Delete project", onclick: async () => {
        for (const file of [...(project.mockups || []), ...(project.photos || [])]) if (file.src === "idb") await delBlob(file.blobKey);
        state.projects = state.projects.filter(entry => entry.id !== project.id);
        markChanged(); renderProjectsAdmin(); renderProjectsSection();
      } })
    );
    card.dataset.projectId = project.id;
    return card;
  }));
  if (!list.childElementCount) list.append(el("p", { className: "note", textContent: "No projects yet. Add one to start building your portfolio." }));
}
function setFeaturedUploadStatus(gallery, text) {
  const group = [...$("#featuredCarouselList").children].find(node => node.dataset.featuredGalleryId === gallery.id);
  const status = group && $(".featured-upload-status", group);
  if (status) status.textContent = text;
}
async function addFeaturedFile(gallery, file) {
  try {
    if (!sqldb) throw new Error("The site database is still starting. Try again in a moment.");
    const item = { id: uid(), src: "idb", fileName: file.name, mediaType: featuredMediaType({ fileName: file.name, mediaType: file.type }), title: file.name.replace(/\.[^.]+$/, ""), caption: "" };
    item.blobKey = `fa:${gallery.id}:${item.id}`;
    await putBlob(item.blobKey, file);
    (gallery.items ||= []).push(item);
    markChanged(); renderFeatured(); renderFeaturedAdmin();
    setFeaturedUploadStatus(gallery, `Added ${file.name}. Save your changes to keep it.`);
  } catch (err) {
    console.error("Featured artwork upload:", err);
    setFeaturedUploadStatus(gallery, err.message || `Couldn't add ${file.name}.`);
  }
}
async function replaceFeaturedFile(gallery, item, file) {
  try {
    if (!sqldb) throw new Error("The site database is still starting. Try again in a moment.");
    const key = featuredBlobKey(gallery, item);
    await putBlob(key, file);
    Object.assign(item, { src: "idb", fileName: file.name, mediaType: featuredMediaType({ fileName: file.name, mediaType: file.type }), blobKey: key });
    markChanged(); renderFeatured(); renderFeaturedAdmin();
    setFeaturedUploadStatus(gallery, `Replaced artwork with ${file.name}.`);
  } catch (err) {
    console.error("Featured artwork replacement:", err);
    setFeaturedUploadStatus(gallery, err.message || `Couldn't replace ${file.name}.`);
  }
}

function renderList(key, sel, placeholder) {
  $(sel).replaceChildren(...state[key].map(item => el("div", { className: "item" },
    el("input", { value: item.text, placeholder, oninput: e => { item.text = e.target.value; markChanged(); render(); } }),
    el("button", { className: "btn small danger", type: "button", textContent: "Delete", onclick: () => {
      state[key] = state[key].filter(x => x.id !== item.id); markChanged(); render(); renderList(key, sel, placeholder);
    } })
  )));
}
$$("[data-add]").forEach(b => b.onclick = () => {
  const key = b.dataset.add, isLines = key === "lines";
  state[key].push({ id: uid(), text: isLines ? "Write your Short Description here." : "insert text here" });
  markChanged(); render(); renderList(key, isLines ? "#listLines" : "#listTicker", isLines ? "Description line" : "Bottom text");
});
function renderLinks() {
  $("#listLinks").replaceChildren(...state.chatLinks.map(l => el("div", { className: "item stack" },
    el("input", { value: l.label, placeholder: "Label (e.g. Price list)", oninput: e => { l.label = e.target.value; markChanged(); renderChat(); } }),
    el("input", { value: l.url, placeholder: "https://…", oninput: e => { l.url = e.target.value; markChanged(); renderChat(); } }),
    el("button", { className: "btn small danger", type: "button", textContent: "Delete", onclick: () => { state.chatLinks = state.chatLinks.filter(x => x.id !== l.id); markChanged(); renderChat(); renderLinks(); } })
  )));
}
$("#addLink").onclick = () => { state.chatLinks.push({ id: uid(), label: "", url: "" }); markChanged(); renderLinks(); };

function renderTracks() {
  $("#listTracks").replaceChildren(...(state.spotifyList || []).map(t => el("div", { className: "item stack" },
    el("input", { value: t.title || "", placeholder: "Playlist name", oninput: e => { t.title = e.target.value; markChanged(); renderMusic(); } }),
    el("input", { value: t.url || "", placeholder: "https://open.spotify.com/playlist/…", oninput: e => { t.url = e.target.value; markChanged(); renderMusic(); } }),
    el("button", { className: "btn small danger", type: "button", textContent: "Delete", onclick: () => { state.spotifyList = state.spotifyList.filter(x => x.id !== t.id); markChanged(); renderMusic(); renderTracks(); } })
  )));
}
$("#addTrack").onclick = () => { (state.spotifyList ||= []).push({ id: uid(), title: "", url: "" }); markChanged(); renderTracks(); };

/* ---- Personal info + social accounts ---- */
const showSwitch = (item, after) => el("label", { className: "check" },
  el("input", { type: "checkbox", checked: item.show !== false, onchange: e => { item.show = e.target.checked; after(); } }), document.createTextNode(" Show to visitors"));
function renderInfoAdmin() {
  $("#listInfo").replaceChildren(...(state.infoItems ||= []).map(it => {
    const a = el("input", { value: it.label, placeholder: "Label (e.g. Based in)", oninput: e => { it.label = e.target.value; markChanged(); renderInfo(); } });
    a.setAttribute("list", "infoLabels");
    return el("div", { className: "item stack" }, a,
      el("input", { value: it.value, placeholder: "Value", oninput: e => { it.value = e.target.value; markChanged(); renderInfo(); } }),
      showSwitch(it, () => { markChanged(); renderInfo(); }),
      el("button", { className: "btn small danger", type: "button", textContent: "Delete", onclick: () => { state.infoItems = state.infoItems.filter(x => x.id !== it.id); markChanged(); renderInfo(); renderInfoAdmin(); } }));
  }));
}
$("#addInfo").onclick = () => { (state.infoItems ||= []).push({ id: uid(), label: "", value: "", show: true }); markChanged(); renderInfoAdmin(); const i = $$("#listInfo input"); i[i.length - 2]?.focus(); };

function renderSocialsAdmin() {
  $("#listSocials").replaceChildren(...(state.socials ||= []).map(s => {
    const sel = el("select", {}, ...PLATFORMS.map(p => el("option", { value: p.id, textContent: p.label, selected: p.id === s.platform })));
    const inp = el("input", { value: s.value || "", placeholder: socialHint(s.platform), oninput: e => { s.value = e.target.value; markChanged(); renderInfo(); renderChat(); } });
    sel.onchange = () => { s.platform = sel.value; inp.placeholder = socialHint(s.platform); markChanged(); renderInfo(); renderChat(); };
    return el("div", { className: "item stack" }, sel, inp,
      showSwitch(s, () => { markChanged(); renderInfo(); renderChat(); }),
      el("button", { className: "btn small danger", type: "button", textContent: "Delete", onclick: () => { state.socials = state.socials.filter(x => x.id !== s.id); markChanged(); renderInfo(); renderChat(); renderSocialsAdmin(); } }));
  }));
}
function addSocial() {
  (state.socials ||= []).push({ id: uid(), platform: "instagram", value: "", show: true });
  markChanged(); renderSocialsAdmin(); renderInfo();
  const i = $$("#listSocials input"); i[i.length - 1]?.focus();
}
$("#addSocial").onclick = addSocial;

/* ================= Image & media uploads ================= */
let imageSrc = "";
const refreshImage = () => { imageSrc = state.image === "idb" ? blobUrlSync("image") : state.image; };
function paintImage(root) {
  if (!root) return;
  const fig = $(".arch", root);
  root.dataset.bg = state.imageBg; root.dataset.shape = state.imageShape; root.dataset.poly = POLY_SHAPES.has(state.imageShape) ? "1" : "0";
  root.style.setProperty("--zoom", state.imageZoom / 100); root.style.setProperty("--ix", state.imageX); root.style.setProperty("--iy", state.imageY);
  fig.dataset.fit = state.imageFit; fig.classList.toggle("pop", !!state.imagePop);
  if (!imageSrc) return fig.replaceChildren(document.createTextNode("Insert Image here"));
  let img = $("img", fig);
  if (!img) { img = el("img", { alt: state.name, draggable: false }); fig.replaceChildren(img); }
  if (img.getAttribute("src") !== imageSrc) img.src = imageSrc;
}
const paintAllImages = () => { paintImage($("#archBox")); paintImage($("#imgPreview")); };

$$("[data-upload]").forEach(inp => inp.onchange = async () => {
  const file = inp.files[0]; if (!file) return;
  const key = inp.dataset.upload;
  try {
    if (key === "model") {
      const ext = extOf(file.name);
      if (!MODEL_TYPES.includes(ext)) { inp.value = ""; return alert("Please choose a .glb, .gltf, .stl or .3mf file."); }
      await putBlob("model", file);
      Object.assign(state, { model: "idb", modelExt: ext, modelName: file.name, modelRev: state.modelRev + 1 });
    } else if (key === "image") {
      const { blob, alpha } = await processImage(file, 1600);
      await putBlob("image", blob);
      Object.assign(state, { image: "idb", imageRev: state.imageRev + 1 });
      if (alpha) Object.assign(state, { imageFit: "contain", imagePop: true, imageZoom: 100, imageX: 0, imageY: 0 });
      refreshImage();
    } else {
      const { blob } = await processImage(file, 512);
      state[key] = await readFile(blob);
    }
  } catch { inp.value = ""; return alert("Couldn't read that file."); }
  markChanged(); render(); renderAdmin(); inp.value = "";
});
$$("[data-clear]").forEach(b => b.onclick = () => {
  const k = b.dataset.clear; state[k] = "";
  if (k === "model") Object.assign(state, { modelExt: "", modelName: "", modelRev: state.modelRev + 1 });
  if (k === "image") { state.imageRev++; refreshImage(); }
  markChanged(); render(); renderAdmin();
});
$("#clearCss").onclick = () => { if (confirm("Remove all custom CSS?")) { state.customCss = ""; markChanged(); render(); renderAdmin(); } };
$("#customCss").onkeydown = e => {
  if (e.key !== "Tab") return; e.preventDefault();
  const t = e.target; t.setRangeText("  ", t.selectionStart, t.selectionEnd, "end"); t.dispatchEvent(new Event("input"));
};

/* ================= Works board ================= */
let selId = null;
const itemOf = id => state.boardItems.find(i => i.id === id);
const nextZ = () => Math.max(0, ...state.boardItems.map(i => i.z || 0)) + 1;

function makeDraggable(handle, onMove, onEnd) {
  handle.addEventListener("pointerdown", e => {
    if (e.target.closest("button") && handle.id === "pvBar") return;
    e.preventDefault(); e.stopPropagation();
    const sx = e.clientX, sy = e.clientY;
    handle.setPointerCapture(e.pointerId);
    const mv = ev => onMove(ev.clientX - sx, ev.clientY - sy, ev);
    const up = () => { handle.removeEventListener("pointermove", mv); handle.removeEventListener("pointerup", up); onEnd?.(); };
    handle.addEventListener("pointermove", mv);
    handle.addEventListener("pointerup", up);
  });
}
function openBoard(fromTab = false) {
  const b = $("#board"); b.hidden = false; b.classList.toggle("editing", isEditing());
  renderBoard();
  if (isEditing() && !fromTab && currentTab !== "board") showTab("board");
}
function closeBoard() { $("#board").hidden = true; select(null); }
$("#boardClose").onclick = closeBoard;
$("#board").onpointerdown = e => { if (e.target.id === "board" && !isEditing()) closeBoard(); };
$("#boardCanvas").onpointerdown = e => { if (e.target.id === "boardCanvas") select(null); };
$("#archBox").onclick = () => openBoard(false);
$("#archBox").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openBoard(false); } };
$("#openBoardEdit").onclick = () => openBoard(true);

let boardStart = { w: 960, h: 600 };
$("#boardRz").addEventListener("pointerdown", () => { const r = $("#boardCanvas").getBoundingClientRect(); boardStart = { w: r.width, h: r.height }; }, true);
makeDraggable($("#boardRz"), (dx, dy) => {
  state.boardW = Math.round(clamp(boardStart.w + dx, 360, 1400));
  state.boardH = Math.round(clamp(boardStart.h + dy, 260, 900));
  applyVisuals();
  const wInp = $("[data-set='boardW']"), hInp = $("[data-set='boardH']");
  if (wInp) wInp.value = state.boardW;
  if (hInp) hInp.value = state.boardH;
}, markChanged);

function renderBoard() {
  const cv = $("#boardCanvas"), rz = $("#boardRz");
  cv.replaceChildren(rz);
  $("#boardTitle").textContent = state.boardTitle;
  const empty = $("#boardEmpty"); empty.hidden = state.boardItems.length > 0;
  empty.textContent = isEditing() ? "Add images, MP4 videos, or text from the Board tab, then drag them into place." : "Nothing pinned yet. Check back soon.";
  [...state.boardItems].sort((a, b) => (a.z || 0) - (b.z || 0)).forEach(it => cv.append(makeItemEl(it)));
  select(selId && itemOf(selId) ? selId : null);
}
function makeItemEl(it) {
  const n = el("div", { className: "bi " + it.type }); n.dataset.id = it.id;
  const src = it.src === "idb" ? blobUrlSync("b:" + it.id) : it.src;
  if (it.type === "image") n.append(el("img", { alt: "", draggable: false, src }));
  else if (it.type === "video") n.append(el("video", { autoplay: true, loop: true, muted: true, playsInline: true, src }));
  else n.append(el("div", { className: "bt" }));
  n.append(el("i", { className: "rz" }));
  styleItem(n, it);
  let start = { x: 0, y: 0, w: 0, resize: false, rect: null };
  n.addEventListener("pointerdown", e => {
    if (!isEditing()) return;
    select(it.id);
    start = { x: it.x, y: it.y, w: it.w, resize: e.target.classList.contains("rz"), rect: $("#boardCanvas").getBoundingClientRect() };
  }, true);
  makeDraggable(n, (dx, dy) => {
    if (!isEditing() || !start.rect) return;
    const px = dx / start.rect.width * 100, py = dy / start.rect.height * 100;
    if (start.resize) it.w = Math.round(clamp(start.w + px, 4, 100) * 10) / 10;
    else { it.x = Math.round(clamp(start.x + px, -20, 100) * 10) / 10; it.y = Math.round(clamp(start.y + py, -20, 100) * 10) / 10; }
    styleItem(n, it); syncPreview();
  }, () => { if (isEditing()) { markChanged(); syncInspector(); } });
  return n;
}
function styleItem(n, it) {
  Object.assign(n.style, { left: it.x + "%", top: it.y + "%", width: it.w + "%", opacity: it.op / 100, zIndex: it.z || 1, rotate: (it.rot || 0) + "deg" });
  if (it.type === "text") {
    const t = $(".bt", n); t.textContent = it.text;
    Object.assign(t.style, { fontFamily: `"${it.font}", serif`, fontSize: `calc(${it.size} * 1cqw)`, fontWeight: it.weight, fontStyle: it.italic ? "italic" : "normal", color: it.color, textAlign: it.align });
  }
}
function select(id) {
  selId = id; $$(".bi").forEach(n => n.classList.toggle("sel", n.dataset.id === id));
  syncInspector(); if (id && isEditing() && currentTab !== "board") showTab("board");
}
function syncInspector() {
  const it = itemOf(selId);
  $("#selNone").hidden = !!it; $("#selBox").hidden = !it; if (!it) return;
  $(".only-text").hidden = it.type !== "text";
  $$("[data-bi]").forEach(c => { const k = c.dataset.bi; if (k in it) c.type === "checkbox" ? c.checked = !!it[k] : c.value = it[k]; });
}
$$("[data-bi]").forEach(c => c.oninput = () => {
  const it = itemOf(selId); if (!it) return; const k = c.dataset.bi;
  it[k] = c.type === "checkbox" ? c.checked : c.type === "range" ? +c.value : c.value;
  const n = $(`.bi[data-id="${it.id}"]`); if (n) styleItem(n, it); markChanged();
});
function addItem(base) {
  const it = { id: uid(), x: 12 + Math.random() * 38, y: 10 + Math.random() * 35, w: 26, op: 100, rot: 0, z: nextZ(), ...base };
  state.boardItems.push(it); markChanged(); if ($("#board").hidden) openBoard(true); else renderBoard(); select(it.id);
}
$("#boardFiles").onchange = async e => {
  for (const f of [...e.target.files]) try { const { blob } = await processImage(f, 1400), id = uid(); await putBlob("b:" + id, blob); addItem({ id, type: "image", src: "idb" }); } catch { /* skip unreadable file */ }
  e.target.value = "";
};
$("#boardUrlAdd").onclick = () => { const u = $("#boardUrl").value.trim(); if (u) { addItem({ type: "image", src: u }); $("#boardUrl").value = ""; } };
$("#boardVideos").onchange = async e => {
  for (const f of [...e.target.files]) try { const id = uid(); await putBlob("b:" + id, f); addItem({ id, type: "video", src: "idb", w: 34 }); } catch { alert("Couldn't read that MP4 file."); }
  e.target.value = "";
};
$("#boardVideoUrlAdd").onclick = () => { const u = $("#boardVideoUrl").value.trim(); if (u) { addItem({ type: "video", src: u, w: 34 }); $("#boardVideoUrl").value = ""; } };
$("#addText").onclick = () => addItem({ type: "text", text: "Your text here", font: "Playfair Display", size: 4, weight: 500, italic: false, color: "#f4e7d3", align: "left", w: 40 });
$("#itFront").onclick = () => { const it = itemOf(selId); if (it) { it.z = nextZ(); markChanged(); renderBoard(); } };
$("#itBack").onclick = () => { const it = itemOf(selId); if (it) { it.z = Math.min(0, ...state.boardItems.map(i => i.z || 0)) - 1; markChanged(); renderBoard(); } };
$("#itDel").onclick = async () => {
  const it = itemOf(selId); if (!it) return;
  state.boardItems = state.boardItems.filter(i => i !== it); if (it.src === "idb") await delBlob("b:" + it.id);
  selId = null; markChanged(); renderBoard();
};
$("#itDup").onclick = async () => {
  const it = itemOf(selId); if (!it) return; const id = uid();
  if (it.src === "idb") { const orig = getBlobSync("b:" + it.id); if (orig) await putBlob("b:" + id, orig); }
  addItem({ ...it, id, x: it.x + 3, y: it.y + 3, z: nextZ() });
};

/* ================= Live preview =================
   The preview window loads this same page with ?preview=1. It never opens the database: the editor sends it the
   current content (and any changed files) every time something changes, so it always mirrors what you are doing. */
const pvEl = $("#pv"), pvFrame = $("#pvFrame"), pv = { ready: false, sent: {}, timer: 0, w: 380 };
function layoutPv() {
  const scr = $(".pv-screen", pvEl);
  pvEl.style.width = pv.w + "px";
  if (pvEl.dataset.mode === "desktop") {
    const s = pv.w / 1280; scr.style.height = 800 * s + "px";
    Object.assign(pvFrame.style, { width: "1280px", height: "800px", transform: `scale(${s})`, left: "0px" });
  } else {
    const h = Math.round(pv.w * 1.15), s = (pv.w - 24) / 390; scr.style.height = h + "px";
    Object.assign(pvFrame.style, { width: "390px", height: Math.round(h / s) + "px", transform: `scale(${s})`, left: "12px" });
  }
}
$$("[data-pv]").forEach(b => b.onclick = () => { pvEl.dataset.mode = b.dataset.pv; $$("[data-pv]").forEach(x => x.classList.toggle("on", x === b)); layoutPv(); });
function setPreviewMinimized(minimized) {
  pvEl.classList.toggle("min", minimized);
  $("#pvMin").setAttribute("aria-label", minimized ? "Preview minimized" : "Minimize preview");
  $("#pvRestore").setAttribute("aria-expanded", String(!minimized));
}
$("#pvMin").onclick = () => setPreviewMinimized(true);
$("#pvRestore").onclick = () => setPreviewMinimized(false);
let pvPos = { l: 18, t: 18 }, pvWStart = 380;
$("#pvBar").addEventListener("pointerdown", () => {
  const r = pvEl.getBoundingClientRect(); pvPos = { l: r.left, t: r.top };
  Object.assign(pvEl.style, { left: r.left + "px", top: r.top + "px", right: "auto", bottom: "auto" });
}, true);
makeDraggable($("#pvBar"), (dx, dy) => { pvEl.style.left = clamp(pvPos.l + dx, 0, innerWidth - 120) + "px"; pvEl.style.top = clamp(pvPos.t + dy, 0, innerHeight - 40) + "px"; });
$("#pvRz").addEventListener("pointerdown", () => { pvWStart = pv.w; }, true);
makeDraggable($("#pvRz"), dx => { pv.w = clamp(pvWStart + dx, 260, 760); layoutPv(); });
layoutPv();

function syncPreview() {
  if (PREVIEW || !isEditing()) return;
  clearTimeout(pv.timer); pv.timer = setTimeout(doSync, 40);
}
function doSync() {
  const w = pvFrame.contentWindow; if (!pv.ready || !w) return;
  const blobs = {};
  for (const k of sqliteKeys()) {
    blobVer[k] ??= 1;
    if (pv.sent[k] !== blobVer[k]) { blobs[k] = getBlobSync(k); pv.sent[k] = blobVer[k]; }
  }
  const previewSection = { featured: "featured", about: "aboutSection", skills: "skillsSection", projects: "projectsSection" }[currentTab] || "";
  w.postMessage({ type: "state", state: JSON.parse(JSON.stringify(state)), blobs, mode: document.documentElement.dataset.mode, board: currentTab === "board", featured: currentTab === "featured", previewSection }, "*");
}
pvFrame.addEventListener("load", () => { pv.ready = true; pv.sent = {}; doSync(); });
window.addEventListener("message", e => {
  const d = e.data || {};
  if (PREVIEW) {
    if (d.type !== "state") return;
    try {
      state = withStateDefaults(d.state);
      Object.assign(previewBlobs, d.blobs || {});
      Object.keys(d.blobs || {}).forEach(k => urlCache.delete(k));
      if (d.mode) applyMode(d.mode, true);
      refreshImage(); render();
      const selectedSection = d.previewSection || (d.featured ? "featured" : "");
      ["featured", "aboutSection", "skillsSection", "projectsSection"].forEach(id => { $("#" + id).hidden = id !== selectedSection; });
      if (selectedSection) { updateFeaturedAutoplay(); window.scrollTo({ top: $("#" + selectedSection).offsetTop, behavior: "auto" }); }
      else window.scrollTo(0, 0);
      if (d.board) { if ($("#board").hidden) openBoard(true); } else if (!$("#board").hidden) closeBoard();
    } catch (err) { console.error("Preview:", err); }
    document.documentElement.classList.add("pv-ready");              // always reveal the page, even if something above failed
  } else if (d.type === "ready" && e.source === pvFrame.contentWindow && !pv.ready) { pv.ready = true; pv.sent = {}; doSync(); }
});

/* ================= 3D viewer & dust ================= */
let viewer = null, viewerKey = "";
async function mountModel() {
  const box = $("#model");
  const key = state.model ? [state.model.slice(0, 80), state.modelExt, state.modelRev].join("|") : "";
  if (key === viewerKey) return;
  viewerKey = key; viewer?.dispose(); viewer = null;
  box.classList.toggle("has", !!state.model);
  if (!state.model) return box.replaceChildren(document.createTextNode("Insert 3D Model here"));
  box.replaceChildren(el("span", { className: "msg", textContent: "Loading model…" }));
  try {
    const buf = state.model === "idb" ? await getBlobSync("model")?.arrayBuffer() : await (await fetch(state.model)).arrayBuffer();
    if (!buf) throw 0;
    const ext = state.modelExt;
    if (viewerKey !== key) return;
    const nextViewer = await createThreeViewer(box, buf, ext, accent(), () => viewerKey === key);
    if (!nextViewer) return;
    if (viewerKey !== key) {
      nextViewer.dispose();
      return;
    }
    viewer = nextViewer;
  } catch {
    if (viewerKey !== key) return;
    box.replaceChildren(el("span", { className: "msg", textContent: "Couldn't load this model. Use a .glb, .gltf, .stl or .3mf file." }));
    if (state.model === "idb" && !getBlobSync("model")) viewerKey = "";   // the file may simply not have arrived yet, so allow a retry
  }
}
const particles = (() => {
  const cv = $("#bg"), ctx = cv.getContext("2d"), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w = 0, h = 0, list = []; const api = { color: "#ecd9ab" };
  const seed = () => {
    w = cv.width = cv.clientWidth; h = cv.height = cv.clientHeight;
    list = Array.from({ length: Math.min(42, Math.round(w * h / 32000)) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: .8 + Math.random() * 2, vy: .08 + Math.random() * .22, a: .15 + Math.random() * .3, p: Math.random() * 6.28 }));
  };
  const draw = t => {
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = api.color;
    for (const p of list) {
      if (!reduce) { p.y -= p.vy; p.x += Math.sin(t / 2200 + p.p) * .18; if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w; } }
      ctx.globalAlpha = p.a; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    if (!reduce) requestAnimationFrame(draw);
  };
  addEventListener("resize", seed); seed(); requestAnimationFrame(draw);
  return api;
})();

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const home = $(".home");
  addEventListener("pointermove", e => {
    home.style.setProperty("--px", ((e.clientX / innerWidth - .5) * 2).toFixed(3));
    home.style.setProperty("--py", ((e.clientY / innerHeight - .5) * 2).toFixed(3));
  }, { passive: true });
}

/* ================= Boot ================= */
async function detectServer() {
  if (location.protocol === "file:") return false;
  try { const r = await fetch(API + "/ping", { cache: "no-store" }); return r.ok && (await r.json()).artziii === true; } catch { return false; }
}
async function fetchBytes(url) {
  try { const r = await fetch(url, { cache: "no-store" }); if (!r.ok) return null; const b = new Uint8Array(await r.arrayBuffer()); return b.length > 100 && String.fromCharCode(...b.subarray(0, 15)) === "SQLite format 3" ? b : null; } catch { return null; }
}

async function boot() {
  applyMode((() => { try { return localStorage.getItem(MODE_KEY); } catch { return null; } })() || "system", true);

  if (PREVIEW) { parent.postMessage({ type: "ready" }, "*"); return; }   // the editor will send the content

  try {
    if (typeof initSqlJs !== "function") throw new Error("sql.js missing");
    SQL = await initSqlJs({ locateFile: f => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${f}` });
    serverMode = await detectServer();

    let bytes = null, source = "";
    if (serverMode && (bytes = await fetchBytes(API + "/db"))) source = "server";
    if (!bytes) { const local = await idbGet("main"); if (local) { bytes = local; source = serverMode ? "local" : "browser"; } }
    if (!bytes && !serverMode && (bytes = await fetchBytes("artziii.sqlite"))) source = "published";
    if (!bytes) { try { const b64 = localStorage.getItem(SQLITE_B64_KEY); if (b64) { bytes = b64ToU8(b64); source = "browser"; } } catch { /* ignore */ } }

    sqldb = bytes ? new SQL.Database(bytes) : new SQL.Database();
    initSqliteSchema();
    const stored = readStateRow();
    let initialContent = stored || readLocalFallback();
    if (cmsEnabled) {
      try {
        const cmsContent = await loadCmsContent();
        if (cmsContent) initialContent = cmsContent;
      } catch (err) {
        console.error("Could not load portfolio content from the CMS:", err);
        setStatus(`CMS load failed: ${err.message}`);
      }
    }
    state = withStateDefaults(initialContent);
    serverPending = serverMode && source === "local";   // the server is empty: the first Save uploads this browser's data
    // Nothing is written here on purpose: visitors must never create a local copy that hides the published file.
  } catch {
    state = withStateDefaults(readLocalFallback());
  }

  refreshImage();
  render();
  updateDbNotes();
  if (state.musicSplash) showSplash();
}
boot();