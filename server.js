/* ============================================================
   PRINT KNIGHT — backend
   Pure Node.js (built-ins only — no npm install needed).
   - Serves the static site/ storefront
   - JSON-file persistence (data/db.json)
   - REST API: products, offers, orders, leads, auth, stats
   - Emailer: sends on order placed + every status update.
     Real delivery via Resend HTTPS API when RESEND_API_KEY is set;
     otherwise renders + logs the email (visible in the receiver panel).
   Run:  node server.js   →  http://localhost:3000
   ============================================================ */
"use strict";
const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URL } = require("url");

// Load .env if present (Node ≥20.6 / 25). Harmless if missing or unsupported.
try { if (typeof process.loadEnvFile === "function" && fs.existsSync(path.join(__dirname, ".env"))) process.loadEnvFile(path.join(__dirname, ".env")); } catch (e) {}

/* ---------------- config ---------------- */
const CFG = {
  PORT: process.env.PORT || 3000,
  HOST: process.env.HOST || "0.0.0.0",
  STAFF_USER: (process.env.STAFF_USER || "receiver").toLowerCase(),
  STAFF_PIN: process.env.STAFF_PIN || process.env.ADMIN_PIN || "2468",
  MAIL_FROM: process.env.MAIL_FROM || "Print Knight <orders@printknight.co.ke>",
  STAFF_EMAIL: process.env.STAFF_EMAIL || "receiver@printknight.co.ke",
  RESEND_API_KEY: process.env.RESEND_API_KEY || "",
  PUBLIC_URL: process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 3000}`,
  UPLOAD_MAX: (+process.env.UPLOAD_MAX_MB || 25) * 1024 * 1024, // bytes
  RATE_WINDOW_MS: Math.max(1000, +process.env.RATE_LIMIT_WINDOW_MS || 60 * 1000),
  RATE_READ_MAX: Math.max(1, +process.env.RATE_LIMIT_READ_MAX || 240),
  RATE_WRITE_MAX: Math.max(1, +process.env.RATE_LIMIT_WRITE_MAX || 60),
  RATE_UPLOAD_MAX: Math.max(1, +process.env.RATE_LIMIT_UPLOAD_MAX || 12),
  RATE_AUTH_MAX: Math.max(1, +process.env.RATE_LIMIT_AUTH_MAX || 20),
};
const BUNDLED_DATA_DIR = path.join(__dirname, "data");
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : (process.env.VERCEL ? path.join(process.env.TMPDIR || "/tmp", "print-knight-data") : BUNDLED_DATA_DIR);
const DB_PATH = path.join(DATA_DIR, "db.json");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const PRODUCT_IMG_DIR = path.join(DATA_DIR, "product-images");
const BUNDLED_DB_PATH = path.join(BUNDLED_DATA_DIR, "db.json");
const BUNDLED_UPLOAD_DIR = path.join(BUNDLED_DATA_DIR, "uploads");
const BUNDLED_PRODUCT_IMG_DIR = path.join(BUNDLED_DATA_DIR, "product-images");
const SITE_DIR = path.join(__dirname, "site");
const ALLOWED_UPLOAD = /\.(pdf|ai|eps|svg|png|jpe?g|psd|tif?f|zip)$/i;
const ALLOWED_IMAGE = /\.(png|jpe?g|svg|webp|gif)$/i;
const IMAGE_MAX = 8 * 1024 * 1024; // 8MB per product image

/* ---------------- payment gateway config ---------------- */
const PAY = {
  // Safaricom Daraja (M-Pesa STK push)
  mpesa: {
    env: process.env.MPESA_ENV || "sandbox",
    key: process.env.MPESA_CONSUMER_KEY || "",
    secret: process.env.MPESA_CONSUMER_SECRET || "",
    shortcode: process.env.MPESA_SHORTCODE || "",
    passkey: process.env.MPESA_PASSKEY || "",
    type: process.env.MPESA_TX_TYPE || "CustomerPayBillOnline", // or CustomerBuyGoodsOnline
    callback: process.env.MPESA_CALLBACK_URL || "", // defaults to PUBLIC_URL + path
  },
  // Pesapal v3 (card / hosted checkout)
  pesapal: {
    env: process.env.PESAPAL_ENV || "sandbox",
    key: process.env.PESAPAL_CONSUMER_KEY || "",
    secret: process.env.PESAPAL_CONSUMER_SECRET || "",
    ipnId: process.env.PESAPAL_IPN_ID || "",
  },
};
const mpesaLive = () => !!(PAY.mpesa.key && PAY.mpesa.secret && PAY.mpesa.shortcode && PAY.mpesa.passkey);
const pesapalLive = () => !!(PAY.pesapal.key && PAY.pesapal.secret);
const mpesaBase = () => PAY.mpesa.env === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";
const pesapalBase = () => PAY.pesapal.env === "production" ? "https://pay.pesapal.com/v3" : "https://cybqa.pesapal.com/pesapalv3";

/* ---------------- seed data ---------------- */
function P(id, cat, name, accent, blurb, o) {
  return Object.assign({ id, cat, name, accent, blurb, sides: false, setup: 0,
    sizes: [{ name: "Standard", mult: 1 }], stocks: [{ name: "Standard", mult: 1 }],
    finishes: [{ name: "None", mult: 1 }], colors: [{ name: "Full colour (CMYK)", mult: 1 }],
    qtyPresets: [], icon: "package", leadDays: 4 }, o);
}
const SEED_PRODUCTS = [
  P("bcards","Company Stationery","Business Cards","nv","Crisp, colour-true cards on premium stock — the handshake before the handshake.",
    { basePrice:9, minQty:100, step:50, unit:"cards", leadDays:3, setup:300, sides:true, icon:"credit-card", qtyPresets:[100,250,500,1000],
      sizes:[{name:"Standard 90×54",mult:1},{name:"Square 55×55",mult:1.05},{name:"Mini 85×40",mult:0.95}],
      stocks:[{name:"Matt 350gsm",mult:1},{name:"Silk 400gsm",mult:1.15,sub:"heavier"},{name:"Soft-touch 400gsm",mult:1.55},{name:"Cotton textured",mult:1.7}],
      finishes:[{name:"None",mult:1},{name:"Matt lamination",mult:1.2},{name:"Spot-UV",mult:1.5},{name:"Gold foil",mult:2.1},{name:"Rounded corners",mult:1.15}],
      colors:[{name:"Full colour (CMYK)",mult:1},{name:"Pantone spot",mult:1.3},{name:"Black only",mult:0.8}] }),
  P("letterhead","Company Stationery","Letterheads","cy","On-brand A4 letterheads printed to exact Pantone, ready for the boardroom.",
    { basePrice:12, minQty:100, step:50, unit:"sheets", leadDays:3, setup:250, sides:true, icon:"file-text", qtyPresets:[100,250,500],
      stocks:[{name:"Bond 100gsm",mult:1},{name:"Bond 120gsm",mult:1.2},{name:"Conqueror laid",mult:1.6,sub:"premium"}],
      colors:[{name:"Full colour (CMYK)",mult:1},{name:"Pantone spot",mult:1.25},{name:"Black only",mult:0.8}] }),
  P("brochure","Corporate Marketing","Corporate Brochures","mg","Multi-page brochures with sharp imagery and rich, consistent colour.",
    { basePrice:65, minQty:100, step:50, unit:"copies", leadDays:4, setup:800, icon:"book-open", qtyPresets:[100,250,500,1000],
      sizes:[{name:"A4",mult:1},{name:"A5",mult:0.7},{name:"Square 210×210",mult:1.1}],
      stocks:[{name:"Gloss 130gsm",mult:1},{name:"Silk 170gsm",mult:1.2},{name:"Uncoated 250gsm",mult:1.35}],
      finishes:[{name:"None",mult:1},{name:"Matt lamination",mult:1.25},{name:"Gloss lamination",mult:1.2},{name:"Spot-UV cover",mult:1.5}] }),
  P("flyers","Corporate Marketing","Folded Flyers","cy","High-impact flyers and leaflets for campaigns, launches and events.",
    { basePrice:18, minQty:100, step:100, unit:"flyers", leadDays:3, setup:250, sides:true, icon:"layers", qtyPresets:[100,250,500,1000,5000],
      sizes:[{name:"A5",mult:1},{name:"A4",mult:1.6},{name:"DL",mult:0.8}],
      stocks:[{name:"Gloss 130gsm",mult:1},{name:"Silk 170gsm",mult:1.15}],
      finishes:[{name:"None",mult:1},{name:"Gloss lamination",mult:1.25}] }),
  P("posters","Corporate Marketing","Posters","yl","Large, vivid posters in photo-grade colour for walls and windows.",
    { basePrice:250, minQty:10, step:5, unit:"posters", leadDays:2, icon:"image", qtyPresets:[10,25,50,100],
      sizes:[{name:"A2",mult:1},{name:"A1",mult:1.7},{name:"A0",mult:2.8}],
      stocks:[{name:"Gloss 150gsm",mult:1},{name:"Photo satin 200gsm",mult:1.3}],
      finishes:[{name:"None",mult:1},{name:"Lamination",mult:1.3}] }),
  P("rollup","Large Format Printing","Roll-up Banners","mg","Retractable roll-up banners with a premium stand — set up in seconds.",
    { basePrice:6500, minQty:1, step:1, unit:"banners", leadDays:2, icon:"flag", qtyPresets:[1,2,4,6],
      sizes:[{name:"0.85 × 2m",mult:1},{name:"1 × 2m",mult:1.15},{name:"1.2 × 2m",mult:1.3}],
      stocks:[{name:"Premium vinyl + stand",mult:1},{name:"Eco vinyl + stand",mult:0.85},{name:"Premium + deluxe base",mult:1.25}] }),
  P("vinyl","Large Format Printing","Vinyl Banners","cy","Heavy-duty outdoor banners priced per square metre, finished to spec.",
    { basePrice:1200, minQty:1, step:1, unit:"m²", leadDays:2, icon:"flag", qtyPresets:[2,4,6,10],
      stocks:[{name:"440gsm frontlit",mult:1},{name:"510gsm heavy",mult:1.25},{name:"Mesh banner",mult:1.15}],
      finishes:[{name:"Hemmed + eyelets",mult:1},{name:"Pole pockets",mult:1.1},{name:"Reinforced corners",mult:1.08}] }),
  P("profile","Publications","Company Profiles","nv","Perfect-bound company profiles that make the right first impression.",
    { basePrice:380, minQty:50, step:10, unit:"copies", leadDays:5, setup:1500, icon:"book", qtyPresets:[50,100,250,500],
      sizes:[{name:"A4",mult:1},{name:"A5",mult:0.7}],
      stocks:[{name:"Silk 150gsm + 300gsm cover",mult:1},{name:"Uncoated 170gsm",mult:1.2}],
      finishes:[{name:"Saddle-stitch",mult:1},{name:"Perfect bound",mult:1.3},{name:"Wire-O",mult:1.25}] }),
  P("calendar","Year-Long Promotions","Calendars","yl","Wall, desk and tent calendars that keep your brand in view all year.",
    { basePrice:280, minQty:50, step:10, unit:"calendars", leadDays:4, setup:600, icon:"calendar", qtyPresets:[50,100,250],
      sizes:[{name:"Wall A3",mult:1},{name:"Desk tent",mult:0.8},{name:"Wall A2",mult:1.4}],
      stocks:[{name:"Art 250gsm",mult:1},{name:"Art 300gsm",mult:1.15}],
      finishes:[{name:"Wiro bound",mult:1},{name:"Wiro + hanger",mult:1.08}] }),
  P("notebook","Year-Long Promotions","Branded Notebooks","mg","Custom notebooks with foil or debossed logos — gifting that lasts.",
    { basePrice:320, minQty:50, step:10, unit:"books", leadDays:5, setup:700, icon:"book", qtyPresets:[50,100,250,500],
      sizes:[{name:"A5",mult:1},{name:"A6",mult:0.75},{name:"B5",mult:1.25}],
      stocks:[{name:"PU leather cover",mult:1},{name:"Kraft cover",mult:0.85},{name:"Hardback cloth",mult:1.35}],
      finishes:[{name:"Screen-print logo",mult:1},{name:"Foil logo",mult:1.3},{name:"Deboss logo",mult:1.25}] }),
  P("stickers","Labels, Tags & Stickers","Labels & Stickers","cy","Die-cut and kiss-cut stickers and labels in any shape, indoor or outdoor.",
    { basePrice:14, minQty:100, step:100, unit:"stickers", leadDays:3, setup:300, icon:"tag", qtyPresets:[100,250,500,1000],
      sizes:[{name:"Round 50mm",mult:1},{name:"Square 50mm",mult:1},{name:"Custom die-cut",mult:1.2}],
      stocks:[{name:"Gloss vinyl",mult:1},{name:"Matt vinyl",mult:1.05},{name:"Clear vinyl",mult:1.15}],
      finishes:[{name:"Kiss-cut",mult:1},{name:"Die-cut singles",mult:1.15},{name:"Domed (resin)",mult:1.7}] }),
  P("apparel","Promotional Items","Branded Apparel","nv","T-shirts, polos and hoodies, screen-printed, DTF or embroidered.",
    { basePrice:850, minQty:10, step:5, unit:"pieces", leadDays:5, setup:1000, icon:"shirt", qtyPresets:[10,25,50,100],
      sizes:[{name:"T-shirt",mult:1},{name:"Polo shirt",mult:1.25},{name:"Hoodie",mult:1.9}],
      stocks:[{name:"Cotton 180gsm",mult:1},{name:"Premium 220gsm",mult:1.25}],
      finishes:[{name:"Screen print",mult:1},{name:"DTF full-colour",mult:1.2},{name:"Embroidery",mult:1.4}],
      colors:[{name:"1–2 colours",mult:1},{name:"Full colour",mult:1.25}] }),
  P("folders","Corporate Marketing","Presentation Folders","gd","A4 pocket folders that hold proposals and tender documents in style.",
    { basePrice:130, minQty:50, step:10, unit:"folders", leadDays:4, setup:1200, icon:"folder", qtyPresets:[50,100,250,500],
      stocks:[{name:"Art 300gsm",mult:1},{name:"Art 350gsm",mult:1.15}],
      finishes:[{name:"Matt lamination",mult:1},{name:"Gloss lamination",mult:0.96},{name:"Spot-UV",mult:1.4},{name:"Foil",mult:1.8}] }),
  P("tickets","Event Promotions","Event Tickets","mg","Sequentially-numbered, perforated tickets with anti-copy security options.",
    { basePrice:16, minQty:100, step:100, unit:"tickets", leadDays:3, setup:300, sides:true, icon:"ticket", qtyPresets:[100,250,500,1000],
      sizes:[{name:"DL slip",mult:1},{name:"Custom",mult:1.1}],
      stocks:[{name:"Art 250gsm",mult:1},{name:"Art 300gsm",mult:1.12}],
      finishes:[{name:"Numbering + perforation",mult:1.2},{name:"Numbering only",mult:1.1},{name:"Plain",mult:1}] }),
];
const SEED_OFFERS = [
  { id:"of1", title:"Launch your brand", desc:"Business cards + letterheads + 100 flyers — the complete starter pack.", code:"KNIGHT15", pct:15, active:true, tone:"" },
  { id:"of2", title:"Corporate accounts", desc:"Open a corporate account and take 10% off every order, every time.", code:"CORP10", pct:10, active:true, tone:"alt2", corporate:true },
  { id:"of3", title:"Large-format week", desc:"All banners, roll-ups and signage this month.", code:"BIGFORMAT", pct:20, active:true, tone:"alt" },
];
function defaultDB() {
  return { products: JSON.parse(JSON.stringify(SEED_PRODUCTS)), offers: JSON.parse(JSON.stringify(SEED_OFFERS)),
    orders: [], leads: [], files: [], productImages: [], audit: [], seq: { order: 1042, lead: 318 },
    emails: [], secret: crypto.randomBytes(32).toString("hex") };
}

/* ---------------- pricing (server-authoritative — never trust client totals) ---------------- */
const VAT = 0.16;
const TURN = { standard: { name: "Standard", mult: 1, lead: null }, express: { name: "Express", mult: 1.35, lead: 2 }, sameday: { name: "Same-day", mult: 1.8, lead: 0 } };
const PROOF = { digital: { name: "Digital proof", add: 0 }, hard: { name: "Hard-copy proof", add: 800 } };
const DELIVERY = { pickup: { name: "Pickup — Westlands", fee: 0 }, nairobi: { name: "Nairobi delivery", fee: 500 }, courier: { name: "Countrywide courier", fee: 1200 } };
function qtyTier(q) { return q >= 5000 ? 15 : q >= 1000 ? 10 : q >= 500 ? 5 : 0; }
function opt(arr, ix) {
  const n = cleanInt(ix, 0, Math.max(0, arr.length - 1), 0);
  return arr[n] || arr[0];
}
function priceLine(p, c) {
  const qty = Math.max(p.minQty, parseInt(c.qty, 10) || p.minQty);
  const mult = opt(p.sizes, c.sizeIx).mult * opt(p.stocks, c.stockIx).mult * opt(p.finishes, c.finishIx).mult *
    opt(p.colors, c.colorIx).mult * (p.sides && c.sides === "double" ? 1.7 : 1);
  const unit = p.basePrice * mult, goods = unit * qty, setup = p.setup || 0;
  const discPct = qtyTier(qty), discAmt = (goods + setup) * discPct / 100, sub = goods + setup - discAmt;
  const turn = TURN[c.turn] || TURN.standard, proof = PROOF[c.proof] || PROOF.digital;
  const total = sub + sub * (turn.mult - 1) + proof.add;
  // specs label (mirrors the storefront)
  const specs = [];
  if (p.sizes.length > 1) specs.push(opt(p.sizes, c.sizeIx).name);
  specs.push(opt(p.stocks, c.stockIx).name);
  if (p.finishes.length > 1) specs.push(opt(p.finishes, c.finishIx).name);
  if (p.colors.length > 1) specs.push(opt(p.colors, c.colorIx).name);
  if (p.sides) specs.push(c.sides === "double" ? "Double-sided" : "Single-sided");
  specs.push(turn.name + " turnaround");
  const lead = turn.lead != null ? turn.lead : p.leadDays;
  return { qty, unit: Math.round(unit), total: Math.round(total), specs, specsText: specs.join(" · "), proofName: proof.name, lead };
}
function buildOrderItems(rawItems) {
  // recompute each line from the product catalogue; ignore any client-sent price
  if (!Array.isArray(rawItems)) return [];
  return rawItems.slice(0, 50).map(ri => {
    const productId = cleanId(ri && ri.productId, 80);
    const p = DB.products.find(x => x.id === productId);
    if (!p) return null;
    const rawOpts = (ri && ri.opts) || {};
    const c = {
      qty: cleanInt(rawOpts.qty, 1, 1000000, p.minQty),
      sizeIx: cleanInt(rawOpts.sizeIx, 0, Math.max(0, p.sizes.length - 1), 0),
      stockIx: cleanInt(rawOpts.stockIx, 0, Math.max(0, p.stocks.length - 1), 0),
      finishIx: cleanInt(rawOpts.finishIx, 0, Math.max(0, p.finishes.length - 1), 0),
      colorIx: cleanInt(rawOpts.colorIx, 0, Math.max(0, p.colors.length - 1), 0),
      sides: cleanChoice(rawOpts.sides, ["single", "double"], "single"),
      turn: cleanChoice(rawOpts.turn, Object.keys(TURN), "standard"),
      proof: cleanChoice(rawOpts.proof, Object.keys(PROOF), "digital"),
    };
    const pr = priceLine(p, c);
    return {
      productId: p.id, name: p.name, accent: p.accent, icon: p.icon, cat: p.cat, unit: p.unit,
      qty: pr.qty, unitPrice: pr.unit, total: pr.total, lead: pr.lead,
      specs: pr.specs, specsText: pr.specsText, proof: pr.proofName,
      pantone: cleanText(ri && ri.pantone, 300), instructions: cleanLongText(ri && ri.instructions, 1000),
      nda: cleanBool(ri && ri.nda), am: cleanBool(ri && ri.am),
      artworkFiles: sanitizeFileRefs(ri && ri.artworkFiles),
      artwork: sanitizeFileRefs(ri && ri.artworkFiles).map(f => f.name).join(", "),
    };
  }).filter(Boolean);
}
function sanitizeFileRefs(refs) {
  if (!Array.isArray(refs)) return [];
  return refs.slice(0, 20).map(r => {
    const id = cleanId(r && r.id, 80);
    const f = DB.files.find(x => x.id === id);
    return f ? { id: f.id, name: f.name, size: f.size } : null;
  }).filter(Boolean);
}
function computeOrderTotals(items, offerCode, deliveryId, isCorporate) {
  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const code = cleanCode(offerCode, 40);
  let offer = code ? DB.offers.find(o => o.active && o.code.toUpperCase() === code) : null;
  let offerRejected = "";
  // corporate-only offers are valid solely on on-account (corporate) orders — never apply the discount otherwise
  if (offer && offer.corporate && !isCorporate) { offerRejected = offer.code; offer = null; }
  const discount = offer ? subtotal * offer.pct / 100 : 0;
  const deliveryKey = cleanChoice(deliveryId, Object.keys(DELIVERY), "pickup");
  const delivery = DELIVERY[deliveryKey].fee;
  const taxable = Math.max(0, subtotal - discount) + delivery;
  const vat = taxable * VAT;
  return { offer, offerRejected, deliveryName: DELIVERY[deliveryKey].name,
    totals: { subtotal: Math.round(subtotal), discount: Math.round(discount), delivery, vat: Math.round(vat), total: Math.round(taxable + vat) } };
}

/* ---------------- persistence ---------------- */
let DB;
function loadDB() {
  try { DB = JSON.parse(fs.readFileSync(DB_PATH, "utf8")); if (!DB.products) throw 0; }
  catch (e) {
    try { DB = JSON.parse(fs.readFileSync(BUNDLED_DB_PATH, "utf8")); if (!DB.products) throw 0; }
    catch (_) { DB = defaultDB(); }
    saveDB();
  }
  // backfill fields for older db.json files
  if (!DB.emails) DB.emails = [];
  if (!DB.files) DB.files = [];
  if (!DB.productImages) DB.productImages = [];
  // backfill the corporate flag on offers (existing CORP10 becomes corporate-only)
  (DB.offers || []).forEach(o => { if (o.corporate === undefined) o.corporate = (o.code === "CORP10"); });
  if (!DB.audit) DB.audit = [];
  if (!DB.secret) DB.secret = crypto.randomBytes(32).toString("hex");
  try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); } catch (e) {}
  try { fs.mkdirSync(PRODUCT_IMG_DIR, { recursive: true }); } catch (e) {}
}
let saveTimer = null;
function saveDB() {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) {}
  clearTimeout(saveTimer);
  try { fs.writeFileSync(DB_PATH, JSON.stringify(DB, null, 2)); }
  catch (e) { console.error("could not save database", e.message || e); }
}

/* ---------------- auth (stateless HMAC tokens — survive restarts) ---------------- */
function b64url(buf) { return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function sign(body) { return b64url(crypto.createHmac("sha256", DB.secret).update(body).digest()); }
function issueToken() {
  const body = b64url(JSON.stringify({ u: CFG.STAFF_USER, exp: Date.now() + 8 * 3600e3 }));
  return body + "." + sign(body);
}
function validToken(t) {
  if (!t || t.indexOf(".") < 0) return false;
  const [body, sig] = t.split(".");
  const expected = sign(body);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  try { const p = JSON.parse(Buffer.from(body.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString()); return p.exp > Date.now(); }
  catch (e) { return false; }
}
function bearer(req) { const h = req.headers["authorization"] || ""; return h.startsWith("Bearer ") ? h.slice(7) : ""; }
function timingEqual(a, b) { const ab = Buffer.from(String(a)), bb = Buffer.from(String(b)); return ab.length === bb.length && crypto.timingSafeEqual(ab, bb); }
function clientIp(req) { return (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "?"; }
function insideDir(base, target) {
  const b = path.resolve(base);
  const t = path.resolve(target);
  return t === b || t.startsWith(b + path.sep);
}
function cleanText(value, max, fallback) {
  const raw = value == null ? (fallback || "") : String(value);
  return raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/\s+/g, " ").trim().slice(0, max);
}
function cleanLongText(value, max, fallback) {
  const raw = value == null ? (fallback || "") : String(value);
  return raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}
function cleanId(value, max) { return cleanText(value, max || 80).replace(/[^A-Za-z0-9_.:-]/g, "").slice(0, max || 80); }
function cleanCode(value, max) { return cleanText(value, max || 40).replace(/[^A-Za-z0-9_-]/g, "").toUpperCase().slice(0, max || 40); }
function cleanEmail(value) {
  const email = cleanText(value, 160).toLowerCase();
  return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email) ? email : "";
}
function cleanPhone(value) { return cleanText(value, 60).replace(/[^\d+().\-\s]/g, "").slice(0, 60); }
function cleanBool(value) { return value === true || value === "true" || value === 1 || value === "1"; }
function cleanNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
function cleanInt(value, min, max, fallback) { return Math.round(cleanNumber(value, min, max, fallback)); }
function cleanChoice(value, allowed, fallback) {
  const s = cleanText(value, 80);
  return allowed.includes(s) ? s : fallback;
}
function cleanImageRef(value) {
  const s = cleanText(value, 300);
  return /^\/api\/images\/[A-Za-z0-9_-]+$/.test(s) ? s : "";
}
function cleanFileName(value, fallback, allowed) {
  const base = path.basename(cleanText(value, 180, fallback)).replace(/[^\w.\- ]+/g, "_").replace(/^\.+/, "").trim().slice(0, 120);
  const name = base || fallback;
  return allowed.test(name) ? name : "";
}
function cleanMime(value) { return cleanText(value, 80).replace(/[^A-Za-z0-9.+/-]/g, "").slice(0, 80); }
function cleanOptionList(value, fallback) {
  const source = Array.isArray(value) && value.length ? value : fallback;
  return source.slice(0, 24).map((o, ix) => ({
    name: cleanText(o && o.name, 80, ix ? "Option" : "Standard") || (ix ? "Option" : "Standard"),
    mult: cleanNumber(o && o.mult, 0.05, 20, 1),
    sub: cleanText(o && o.sub, 80),
  })).map(o => o.sub ? o : { name: o.name, mult: o.mult });
}
function cleanQtyPresets(value, minQty) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.map(v => cleanInt(v, 1, 1000000, minQty || 1)).filter(v => {
    if (seen.has(v)) return false;
    seen.add(v);
    return true;
  }).slice(0, 12);
}
function cleanFeatures(value) {
  if (!Array.isArray(value)) return [];
  return value.map(v => cleanText(v, 140)).filter(Boolean).slice(0, 12);
}
function cleanAuditDetail(value) { return cleanText(value, 240); }
function cleanStatus(value, allowed) { return cleanChoice(value, allowed, ""); }
function safePublicSvg(buf) {
  const s = buf.toString("utf8", 0, Math.min(buf.length, 200000)).toLowerCase();
  return !/(<script\b|<foreignobject\b|javascript:|data:text\/html|on[a-z]+\s*=)/i.test(s);
}

const rateBuckets = new Map();
function ratePlan(resource, method) {
  if (resource === "auth") return { name: "auth", max: CFG.RATE_AUTH_MAX, windowMs: CFG.RATE_WINDOW_MS };
  if (resource === "upload" || resource === "product-image") return { name: "upload", max: CFG.RATE_UPLOAD_MAX, windowMs: CFG.RATE_WINDOW_MS };
  if (method === "GET") return { name: "read", max: CFG.RATE_READ_MAX, windowMs: CFG.RATE_WINDOW_MS };
  return { name: "write", max: CFG.RATE_WRITE_MAX, windowMs: CFG.RATE_WINDOW_MS };
}
function rateLimit(req, res, plan) {
  const now = Date.now();
  const key = plan.name + ":" + clientIp(req);
  const bucket = rateBuckets.get(key) || { count: 0, reset: now + plan.windowMs };
  if (bucket.reset <= now) { bucket.count = 0; bucket.reset = now + plan.windowMs; }
  bucket.count += 1;
  rateBuckets.set(key, bucket);
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets) if (v.reset <= now) rateBuckets.delete(k);
  }
  if (bucket.count <= plan.max) return true;
  const retry = Math.max(1, Math.ceil((bucket.reset - now) / 1000));
  sendJSON(res, 429, { error: "Too many requests. Please slow down and try again shortly." }, { "Retry-After": String(retry) });
  return false;
}

/* brute-force throttle on sign-in */
const loginAttempts = new Map(); // ip -> { n, until }
function loginBlocked(ip) { const a = loginAttempts.get(ip); return a && a.until > Date.now(); }
function loginFail(ip) {
  const a = loginAttempts.get(ip) || { n: 0, until: 0 };
  a.n++; if (a.n >= 5) { a.until = Date.now() + 5 * 60e3; a.n = 0; } // lock 5 min after 5 fails
  loginAttempts.set(ip, a);
}
function loginOk(ip) { loginAttempts.delete(ip); }

/* ---------------- audit log ---------------- */
function audit(req, action, detail) {
  DB.audit.unshift({ at: Date.now(), ip: cleanText(clientIp(req), 80), action: cleanId(action, 80), detail: cleanAuditDetail(detail) });
  if (DB.audit.length > 300) DB.audit.length = 300;
}

/* ---------------- email ---------------- */
function money(n) { return "KSh " + Math.round(n).toLocaleString("en-KE"); }
const STATUS_COPY = {
  Received: { line: "We've received your order and our team is on it.", note: "We'll prepare a digital proof and be in touch shortly." },
  "In Proof": { line: "We're preparing your digital proof.", note: "It'll land in your inbox shortly for sign-off before we print." },
  Ongoing: { line: "Good news — your job is now in production on the press.", note: "We'll let you know the moment it's ready." },
  Ready: { line: "Your order is ready.", note: "It's ready for pickup at Westlands or dispatch per your delivery choice." },
  Delivered: { line: "Your order has been delivered.", note: "Thank you for choosing Print Knight. Need to print it right? Think Print Knight." },
  Cancelled: { line: "Your order has been cancelled.", note: "If this is unexpected, just reply to this email and we'll sort it out." },
};
function emailHTML(order, kind) {
  const status = order.status;
  const copy = STATUS_COPY[status] || { line: "There's an update on your order.", note: "" };
  const heading = kind === "confirm" ? "Order received" : "Order update — " + status;
  const items = order.items.map(it => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #e8e3d9">
        <b style="color:#0c2132">${escape(it.name)}</b><br>
        <span style="color:#7d7668;font-size:13px">${it.qty.toLocaleString()} ${escape(it.unit)} · ${escape(it.specsText || "")}</span>
        ${it.pantone ? `<br><span style="color:#7d7668;font-size:12px">Pantone: ${escape(it.pantone)}</span>` : ""}
      </td>
      <td style="padding:10px 0;border-bottom:1px solid #e8e3d9;text-align:right;color:#0c2132;font-family:monospace">${money(it.total)}</td>
    </tr>`).join("");
  const track = `${CFG.PUBLIC_URL}/#/order/${order.id}`;
  return `<!doctype html><html><body style="margin:0;background:#f4f2ec;font-family:Arial,Helvetica,sans-serif;color:#3d3d3d">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="height:4px;background:linear-gradient(90deg,#00aeef 0 25%,#ec008c 25% 50%,#ffe800 50% 75%,#1a1a1a 75% 100%);border-radius:6px"></div>
    <div style="background:#0c2132;color:#fff;padding:22px 26px;border-radius:0 0 14px 14px">
      <div style="font-size:13px;letter-spacing:3px;color:#f0c44b">PRINT KNIGHT · WESTLANDS</div>
      <div style="font-size:24px;font-weight:bold;margin-top:6px">${heading}</div>
    </div>
    <div style="background:#fff;border:1px solid #e8e3d9;border-top:none;border-radius:0 0 14px 14px;padding:26px">
      <p style="margin:0 0 4px">Hi ${escape((order.customer.contact || "there").split(" ")[0])},</p>
      <p style="margin:0 0 16px;font-size:16px;color:#0c2132"><b>${copy.line}</b></p>
      <p style="margin:0 0 18px;color:#574f44">${copy.note}</p>
      <div style="display:inline-block;background:rgba(212,165,32,.15);color:#a87f12;padding:8px 14px;border-radius:999px;font-weight:bold;font-size:14px">
        Order ${order.id} — ${status}
      </div>
      <table style="width:100%;border-collapse:collapse;margin:20px 0 8px">${items}
        <tr><td style="padding:14px 0 0;font-weight:bold;color:#0c2132">Total ${order.payment ? "(" + escape(order.payment.status) + ")" : ""}</td>
        <td style="padding:14px 0 0;text-align:right;font-weight:bold;font-size:18px;color:#0c2132">${money(order.totals.total)}</td></tr>
      </table>
      <a href="${track}" style="display:inline-block;margin-top:18px;background:#d4a520;color:#0c2132;text-decoration:none;font-weight:bold;padding:13px 26px;border-radius:999px">Track your order →</a>
      <p style="margin:24px 0 0;font-size:12px;color:#a79f8f">Print Knight Limited · Ring Road Mall, Westlands, Nairobi · hello@printknight.co.ke</p>
    </div>
  </div></body></html>`;
}
function escape(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

function httpsJSON(method, urlStr, headers, bodyObj) {
  return new Promise((resolve, reject) => {
    const data = bodyObj != null ? JSON.stringify(bodyObj) : null;
    const u = new URL(urlStr);
    const h = Object.assign({ "Content-Type": "application/json", "Accept": "application/json" }, headers || {});
    if (data) h["Content-Length"] = Buffer.byteLength(data);
    const req = https.request({ hostname: u.hostname, path: u.pathname + u.search, method, headers: h }, res => {
      let b = ""; res.on("data", c => b += c);
      res.on("end", () => { let json = null; try { json = JSON.parse(b); } catch (e) {} resolve({ status: res.statusCode, body: b, json }); });
    });
    req.on("error", reject);
    req.setTimeout(12000, () => req.destroy(new Error("request timeout")));
    if (data) req.write(data); req.end();
  });
}
function httpsPostJSON(urlStr, headers, bodyObj) { return httpsJSON("POST", urlStr, headers, bodyObj); }
async function sendEmail({ to, subject, html }) {
  const rec = { to, subject, at: Date.now(), status: "logged", provider: "none", id: "", error: "" };
  if (!to) { rec.status = "skipped"; rec.error = "no recipient"; return rec; }
  if (CFG.RESEND_API_KEY) {
    try {
      const r = await httpsPostJSON("https://api.resend.com/emails",
        { Authorization: "Bearer " + CFG.RESEND_API_KEY },
        { from: CFG.MAIL_FROM, to: [to], subject, html });
      const parsed = (() => { try { return JSON.parse(r.body); } catch (e) { return {}; } })();
      if (r.status >= 200 && r.status < 300) { rec.status = "sent"; rec.provider = "resend"; rec.id = parsed.id || ""; }
      else { rec.status = "error"; rec.provider = "resend"; rec.error = (parsed.message || r.body || "").slice(0, 200); }
    } catch (e) { rec.status = "error"; rec.provider = "resend"; rec.error = String(e.message || e); }
  }
  // always log to console so the automation is observable
  const tag = rec.status === "sent" ? "SENT" : rec.status.toUpperCase();
  console.log(`\n[email:${tag}] → ${to}\n  subject: ${subject}${rec.error ? "\n  error: " + rec.error : ""}${rec.provider === "none" ? "\n  (logged only — set RESEND_API_KEY in .env to deliver for real)" : ""}`);
  DB.emails.unshift(Object.assign({ subject, to }, rec));
  if (DB.emails.length > 200) DB.emails.length = 200;
  return rec;
}
async function emailForOrder(order, kind) {
  const proforma = kind === "confirm" && order.payment && order.payment.method === "account";
  const subject = kind === "confirm"
    ? (proforma ? `Print Knight — Pro-forma invoice for Order ${order.id}` : `Print Knight — Order ${order.id} received`)
    : `Print Knight — Order ${order.id} is now ${order.status}`;
  const rec = await sendEmail({ to: order.customer.email, subject, html: emailHTML(order, kind) });
  order.emails = order.emails || [];
  order.emails.unshift(rec);
  return rec;
}
function staffOrderHTML(order) {
  const rows = order.items.map(it => `<li style="margin-bottom:6px"><b>${escape(it.name)}</b> — ${it.qty.toLocaleString()} ${escape(it.unit)} · ${escape(it.specsText)}${it.artworkFiles && it.artworkFiles.length ? " · 📎 " + it.artworkFiles.length + " file(s)" : " · no artwork"}</li>`).join("");
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#222">
    <div style="background:#0c2132;color:#fff;padding:18px 22px;border-radius:12px 12px 0 0"><b style="color:#f0c44b;letter-spacing:2px;font-size:12px">NEW ORDER · RECEIVER</b><div style="font-size:20px;font-weight:bold;margin-top:4px">${order.id} — ${escape(order.customer.company)}</div></div>
    <div style="background:#fff;border:1px solid #e8e3d9;border-top:none;padding:20px;border-radius:0 0 12px 12px">
      <p style="margin:0 0 6px">Contact: <b>${escape(order.customer.contact)}</b> · ${escape(order.customer.phone)} · ${escape(order.customer.email)}</p>
      <p style="margin:0 0 6px">Delivery: ${escape(order.customer.delivery)} · Payment: ${escape(order.payment.status)}${order.customer.po ? " · PO " + escape(order.customer.po) : ""}</p>
      <ul style="padding-left:18px;margin:12px 0">${rows}</ul>
      <p style="font-size:18px;font-weight:bold;color:#0c2132">Total ${money(order.totals.total)}</p>
      <a href="${CFG.PUBLIC_URL}/#/signin/orders" style="display:inline-block;background:#d4a520;color:#0c2132;text-decoration:none;font-weight:bold;padding:11px 22px;border-radius:999px;margin-top:8px">Open in receiver →</a>
    </div></div>`;
}
async function emailStaffNewOrder(order) {
  if (!CFG.STAFF_EMAIL) return;
  const rec = await sendEmail({ to: CFG.STAFF_EMAIL, subject: `[New order] ${order.id} · ${order.customer.company} · ${money(order.totals.total)}`, html: staffOrderHTML(order) });
  order.emails = order.emails || []; order.emails.unshift(Object.assign({ staff: true }, rec));
}
async function emailStaffNewLead(lead) {
  if (!CFG.STAFF_EMAIL) return;
  await sendEmail({ to: CFG.STAFF_EMAIL, subject: `[New media lead] ${lead.service} · ${lead.company}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto"><div style="background:#0c2132;color:#fff;padding:18px 22px;border-radius:12px"><b style="color:#f0c44b">NEW MEDIA LEAD</b><div style="font-size:18px;font-weight:bold">${escape(lead.service)} — ${escape(lead.company)}</div></div>
    <div style="padding:16px 4px;color:#333"><p>${escape(lead.name)} · ${escape(lead.email)} · ${escape(lead.phone || "—")}</p><p>Budget: ${escape(lead.budget || "—")} · Timeline: ${escape(lead.timeline || "—")}</p><p>${escape(lead.brief)}</p>
    <a href="${CFG.PUBLIC_URL}/#/signin/leads" style="color:#a87f12;font-weight:bold">Open in receiver →</a></div></div>` });
}

/* ---------------- payments ---------------- */
function pad2(n) { return n < 10 ? "0" + n : "" + n; }
function mpesaTimestamp() { const d = new Date(); return "" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds()); }
function normalizePhone(p) { p = String(p || "").replace(/\D/g, ""); if (p.startsWith("0")) p = "254" + p.slice(1); else if (p.startsWith("7") || p.startsWith("1")) p = "254" + p; return p; }
async function markOrderPaid(order, info) {
  if (!order || order.payment.state === "paid") return;
  order.payment.state = "paid";
  order.payment.status = cleanText(info && info.label, 80, "Paid") || "Paid";
  order.payment.ref = cleanText((info && info.ref) || order.payment.ref, 120);
  if (info && info.provider) order.payment.provider = cleanText(info.provider, 40);
  order.status = "Received";
  order.history.push({ at: Date.now(), note: "Payment confirmed · " + order.payment.status });
  await emailForOrder(order, "confirm");   // emails now fire once money is in
  await emailStaffNewOrder(order);
  saveDB();
}
function markOrderFailed(order, reason) {
  if (!order || order.payment.state === "paid") return;
  order.payment.state = "failed"; order.payment.status = "Payment failed";
  const safeReason = cleanText(reason, 160);
  order.history.push({ at: Date.now(), note: "Payment failed" + (safeReason ? " · " + safeReason : "") });
  saveDB();
}
// --- M-Pesa Daraja ---
async function mpesaToken() {
  const auth = Buffer.from(PAY.mpesa.key + ":" + PAY.mpesa.secret).toString("base64");
  const r = await httpsJSON("GET", mpesaBase() + "/oauth/v1/generate?grant_type=client_credentials", { Authorization: "Basic " + auth }, null);
  if (!r.json || !r.json.access_token) throw new Error("M-Pesa auth failed");
  return r.json.access_token;
}
async function mpesaStkPush(order, phone) {
  const token = await mpesaToken();
  const ts = mpesaTimestamp();
  const pwd = Buffer.from(PAY.mpesa.shortcode + PAY.mpesa.passkey + ts).toString("base64");
  const callback = PAY.mpesa.callback || (CFG.PUBLIC_URL + "/api/payments/mpesa/callback");
  const msisdn = normalizePhone(phone);
  const body = { BusinessShortCode: PAY.mpesa.shortcode, Password: pwd, Timestamp: ts, TransactionType: PAY.mpesa.type,
    Amount: Math.max(1, Math.round(order.totals.total)), PartyA: msisdn, PartyB: PAY.mpesa.shortcode, PhoneNumber: msisdn,
    CallBackURL: callback, AccountReference: order.id, TransactionDesc: "Print Knight " + order.id };
  const r = await httpsJSON("POST", mpesaBase() + "/mpesa/stkpush/v1/processrequest", { Authorization: "Bearer " + token }, body);
  if (r.json && r.json.ResponseCode === "0") return { checkoutRequestId: r.json.CheckoutRequestID, merchantRequestId: r.json.MerchantRequestID };
  throw new Error((r.json && (r.json.errorMessage || r.json.ResponseDescription)) || "STK push failed");
}
// --- Pesapal v3 ---
let pesapalTok = { token: "", exp: 0 };
async function pesapalToken() {
  if (pesapalTok.token && pesapalTok.exp > Date.now()) return pesapalTok.token;
  const r = await httpsJSON("POST", pesapalBase() + "/api/Auth/RequestToken", {}, { consumer_key: PAY.pesapal.key, consumer_secret: PAY.pesapal.secret });
  if (!r.json || !r.json.token) throw new Error("Pesapal auth failed");
  pesapalTok = { token: r.json.token, exp: Date.now() + 4 * 60e3 };
  return r.json.token;
}
async function pesapalIpn(token) {
  if (PAY.pesapal.ipnId) return PAY.pesapal.ipnId;
  if (DB.pesapalIpnId) return DB.pesapalIpnId;
  const r = await httpsJSON("POST", pesapalBase() + "/api/URLSetup/RegisterIPN", { Authorization: "Bearer " + token },
    { url: CFG.PUBLIC_URL + "/api/payments/pesapal/ipn", ipn_notification_type: "GET" });
  if (r.json && r.json.ipn_id) { DB.pesapalIpnId = r.json.ipn_id; saveDB(); return r.json.ipn_id; }
  throw new Error("Pesapal IPN registration failed");
}
async function pesapalSubmit(order) {
  const token = await pesapalToken();
  const ipnId = await pesapalIpn(token);
  const nm = (order.customer.contact || "").split(" ");
  const body = { id: order.id, currency: "KES", amount: Math.round(order.totals.total), description: "Print Knight " + order.id,
    callback_url: CFG.PUBLIC_URL + "/#/order/" + order.id + "?pay=card", notification_id: ipnId,
    billing_address: { email_address: order.customer.email, phone_number: order.customer.phone, first_name: nm[0] || "", last_name: nm.slice(1).join(" ") } };
  const r = await httpsJSON("POST", pesapalBase() + "/api/Transactions/SubmitOrderRequest", { Authorization: "Bearer " + token }, body);
  if (r.json && r.json.redirect_url) return { redirectUrl: r.json.redirect_url, trackingId: r.json.order_tracking_id };
  throw new Error((r.json && r.json.error && (r.json.error.message || r.json.error.code)) || "Pesapal submit failed");
}
async function pesapalStatus(trackingId) {
  const token = await pesapalToken();
  const r = await httpsJSON("GET", pesapalBase() + "/api/Transactions/GetTransactionStatus?orderTrackingId=" + encodeURIComponent(trackingId), { Authorization: "Bearer " + token }, null);
  return r.json || {};
}

/* ---------------- http helpers ---------------- */
const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};
function sendJSON(res, code, obj, extraHeaders) {
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({}, SECURITY_HEADERS, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS" }, extraHeaders || {}));
  res.end(body);
}
function readBody(req, maxBytes) {
  const limit = maxBytes || 1e6;
  return new Promise((resolve, reject) => {
    let b = "", over = false;
    req.on("data", c => { b += c; if (b.length > limit) { over = true; req.destroy(); } });
    req.on("end", () => { if (over) return reject(new Error("payload too large")); try { resolve(b ? JSON.parse(b) : {}); } catch (e) { resolve({}); } });
    req.on("error", () => reject(new Error("read error")));
  });
}
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".json": "application/json", ".webp": "image/webp", ".gif": "image/gif" };
function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === "/" || rel === "") rel = "/index.html";
  const filePath = path.resolve(SITE_DIR, "." + path.normalize(rel));
  if (!insideDir(SITE_DIR, filePath)) { res.writeHead(403, SECURITY_HEADERS); return res.end("forbidden"); }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      // SPA fallback to index for unknown non-asset paths
      if (!path.extname(rel)) return fs.readFile(path.join(SITE_DIR, "index.html"), (e2, d2) => {
        if (e2) { res.writeHead(404, SECURITY_HEADERS); return res.end("not found"); }
        res.writeHead(200, Object.assign({}, SECURITY_HEADERS, { "Content-Type": "text/html" })); res.end(d2);
      });
      res.writeHead(404, SECURITY_HEADERS); return res.end("not found");
    }
    res.writeHead(200, Object.assign({}, SECURITY_HEADERS, { "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream" }));
    res.end(data);
  });
}

/* ---------------- domain helpers ---------------- */
function publicProducts() { return DB.products; }
function newOrderId() { return "PK-" + new Date().getFullYear() + "-" + (++DB.seq.order); }
function newLeadId() { return "MD-" + (++DB.seq.lead); }
const ORDER_STATUS = ["Received", "In Proof", "Ongoing", "Ready", "Delivered", "Cancelled"];
const LEAD_STATUS = ["New", "Contacted", "Proposal Sent", "Booked", "Closed"];
const PAYMENT_METHODS = ["account", "mpesa", "card"];
const ACCENTS = ["nv", "cy", "mg", "yl", "gd"];
function cleanCustomer(value) {
  const c = value || {};
  return {
    company: cleanText(c.company, 200),
    contact: cleanText(c.contact, 120),
    email: cleanEmail(c.email),
    phone: cleanPhone(c.phone),
    pin: cleanText(c.pin, 40),
    po: cleanText(c.po, 60),
    address: cleanLongText(c.address, 400),
  };
}
function cleanLead(value) {
  const b = value || {};
  return {
    service: cleanText(b.service, 80, "General enquiry") || "General enquiry",
    name: cleanText(b.name, 120),
    company: cleanText(b.company, 200, "—") || "—",
    email: cleanEmail(b.email),
    phone: cleanPhone(b.phone),
    budget: cleanText(b.budget, 60),
    timeline: cleanText(b.timeline, 60),
    brief: cleanLongText(b.brief, 2000),
  };
}
function cleanProductPayload(value, mode) {
  const b = value || {};
  const out = {};
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "id")) out.id = cleanId(b.id, 80);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "cat")) out.cat = cleanText(b.cat, 80, "General") || "General";
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "name")) out.name = cleanText(b.name, 120);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "accent")) out.accent = cleanChoice(b.accent, ACCENTS, "nv");
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "blurb")) out.blurb = cleanLongText(b.blurb, 400);
  if (Object.prototype.hasOwnProperty.call(b, "sides")) out.sides = cleanBool(b.sides);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "setup")) out.setup = cleanInt(b.setup, 0, 10000000, 0);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "basePrice")) out.basePrice = cleanNumber(b.basePrice, 0, 10000000, 0);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "minQty")) out.minQty = cleanInt(b.minQty, 1, 1000000, 1);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "step")) out.step = cleanInt(b.step, 1, 1000000, 1);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "unit")) out.unit = cleanText(b.unit, 40, "items") || "items";
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "leadDays")) out.leadDays = cleanInt(b.leadDays, 0, 90, 4);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "icon")) out.icon = cleanText(b.icon, 40, "package") || "package";
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "sizes")) out.sizes = cleanOptionList(b.sizes, [{ name: "Standard", mult: 1 }]);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "stocks")) out.stocks = cleanOptionList(b.stocks, [{ name: "Standard", mult: 1 }]);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "finishes")) out.finishes = cleanOptionList(b.finishes, [{ name: "None", mult: 1 }]);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "colors")) out.colors = cleanOptionList(b.colors, [{ name: "Full colour (CMYK)", mult: 1 }]);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "qtyPresets")) out.qtyPresets = cleanQtyPresets(b.qtyPresets, out.minQty || 1);
  if (Object.prototype.hasOwnProperty.call(b, "features")) out.features = cleanFeatures(b.features);
  if (Object.prototype.hasOwnProperty.call(b, "image")) out.image = cleanImageRef(b.image);
  if (mode === "create" && (!out.id || !out.name)) return null;
  return out;
}
function cleanOfferPayload(value, mode) {
  const b = value || {};
  const out = {};
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "id")) out.id = cleanId(b.id, 80);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "title")) out.title = cleanText(b.title, 120);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "desc")) out.desc = cleanLongText(b.desc, 400);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "code")) out.code = cleanCode(b.code, 40);
  if (mode === "create" || Object.prototype.hasOwnProperty.call(b, "pct")) out.pct = cleanNumber(b.pct, 0, 100, 0);
  if (Object.prototype.hasOwnProperty.call(b, "active")) out.active = cleanBool(b.active);
  if (Object.prototype.hasOwnProperty.call(b, "corporate")) out.corporate = cleanBool(b.corporate);
  if (Object.prototype.hasOwnProperty.call(b, "tone")) out.tone = cleanText(b.tone, 40).replace(/[^A-Za-z0-9_-]/g, "");
  if (mode === "create" && (!out.id || !out.title || !out.code)) return null;
  return out;
}

/* ---------------- API ---------------- */
async function handleAPI(req, res, pathname) {
  const seg = pathname.split("/").filter(Boolean); // ['api', ...]
  const resource = seg[1], id = seg[2];
  const method = req.method;
  if (!rateLimit(req, res, ratePlan(resource, method))) return;
  const authed = validToken(bearer(req));
  const need = () => { sendJSON(res, 401, { error: "unauthorized" }); return false; };

  // ---- public ----
  if (resource === "health") return sendJSON(res, 200, { ok: true, mailer: CFG.RESEND_API_KEY ? "resend" : "logged" });
  if (resource === "bootstrap" && method === "GET")
    return sendJSON(res, 200, { products: publicProducts(), offers: DB.offers });
  if (resource === "products" && method === "GET" && !id) return sendJSON(res, 200, DB.products);
  if (resource === "offers" && method === "GET" && !id) return sendJSON(res, 200, DB.offers);

  if (resource === "images" && method === "GET" && id) {   // public — product images shown on the storefront
    const imageId = cleanId(id, 80);
    const rec = DB.productImages.find(x => x.id === imageId);
    if (!rec) return sendJSON(res, 404, { error: "not found" });
    const primary = path.resolve(PRODUCT_IMG_DIR, rec.stored);
    const bundled = path.resolve(BUNDLED_PRODUCT_IMG_DIR, rec.stored);
    const fp = insideDir(PRODUCT_IMG_DIR, primary) && fs.existsSync(primary) ? primary
      : (insideDir(BUNDLED_PRODUCT_IMG_DIR, bundled) && fs.existsSync(bundled) ? bundled : "");
    if (!fp) return sendJSON(res, 404, { error: "missing" });
    const ext = path.extname(rec.stored).toLowerCase();
    res.writeHead(200, Object.assign({}, SECURITY_HEADERS, { "Content-Type": MIME[ext] || rec.type || "application/octet-stream",
      "Cache-Control": "public, max-age=86400", "Access-Control-Allow-Origin": "*" }));
    return fs.createReadStream(fp).pipe(res);
  }

  if (resource === "auth" && method === "POST") {
    const ip = clientIp(req);
    if (loginBlocked(ip)) { audit(req, "auth.blocked", ""); return sendJSON(res, 429, { error: "Too many attempts — try again in a few minutes." }); }
    const b = await readBody(req);
    const user = cleanText(b.user, 80).toLowerCase();
    const pin = cleanText(b.pin, 80);
    const okUser = timingEqual(user, CFG.STAFF_USER);
    const okPin = timingEqual(pin, String(CFG.STAFF_PIN));
    if (okUser && okPin) { loginOk(ip); audit(req, "auth.ok", CFG.STAFF_USER); saveDB(); return sendJSON(res, 200, { token: issueToken(), user: CFG.STAFF_USER }); }
    loginFail(ip); audit(req, "auth.fail", user); saveDB();
    return sendJSON(res, 401, { error: "Invalid username or PIN" });
  }

  if (resource === "orders" && method === "GET" && id) { // public track by reference
    const orderId = cleanId(id, 40).toUpperCase();
    const o = DB.orders.find(x => x.id === orderId);
    return o ? sendJSON(res, 200, o) : sendJSON(res, 404, { error: "not found" });
  }
  if (resource === "orders" && method === "POST" && !id) {
    const b = await readBody(req);
    const c = cleanCustomer(b.customer);
    if (!b.items || !b.items.length || !c.email) return sendJSON(res, 400, { error: "invalid order" });
    // SERVER-AUTHORITATIVE: rebuild every line + total from the catalogue; ignore client prices
    const items = buildOrderItems(b.items);
    if (!items.length) return sendJSON(res, 400, { error: "no valid products in order" });
    const method = cleanChoice(b.payment && b.payment.method, PAYMENT_METHODS, "");
    if (!method) return sendJSON(res, 400, { error: "invalid payment method" });
    // account/invoice orders are committed immediately; gateway orders wait for payment
    const account = method === "account";
    const { offer, offerRejected, deliveryName, totals } = computeOrderTotals(items, b.offerCode, b.deliveryId, account);
    if (offerRejected) audit(req, "offer.blocked", offerRejected + " · requires on-account order");
    const order = {
      id: newOrderId(), createdAt: Date.now(),
      status: account ? "Received" : "Awaiting payment", items,
      customer: { company: c.company, contact: c.contact, email: c.email, phone: c.phone,
        pin: c.pin, po: c.po, delivery: deliveryName, address: c.address },
      payment: { method, state: account ? "invoice" : "pending",
        status: account ? "Awaiting PO / invoice" : "Awaiting payment", provider: account ? "account" : "", ref: "" },
      offer: offer ? { code: offer.code, pct: offer.pct } : null,
      totals, emails: [],
      history: [{ at: Date.now(), note: "Order placed · " + (account ? "on account" : method) }],
    };
    DB.orders.unshift(order);
    if (account) { await emailForOrder(order, "confirm"); await emailStaffNewOrder(order); }  // gateway emails fire on payment
    audit(req, "order.create", order.id + " · " + order.customer.company + " · " + money(order.totals.total) + " · " + (account ? "account" : method));
    saveDB();
    return sendJSON(res, 201, order);
  }
  if (resource === "leads" && method === "POST" && !id) {
    const b = await readBody(req);
    const safe = cleanLead(b);
    if (!safe.email || !safe.name || !safe.brief) return sendJSON(res, 400, { error: "invalid lead" });
    const lead = { id: newLeadId(), createdAt: Date.now(), status: "New",
      service: safe.service, name: safe.name, company: safe.company,
      email: safe.email, phone: safe.phone, budget: safe.budget, timeline: safe.timeline, brief: safe.brief };
    DB.leads.unshift(lead);
    await emailStaffNewLead(lead);            // automated alert to staff
    audit(req, "lead.create", lead.id + " · " + lead.service); saveDB();
    return sendJSON(res, 201, lead);
  }
  if (resource === "upload" && method === "POST" && !id) {
    let b; try { b = await readBody(req, CFG.UPLOAD_MAX + 2e6); } catch (e) { return sendJSON(res, 413, { error: "File too large (max " + Math.round(CFG.UPLOAD_MAX / 1048576) + "MB)" }); }
    const name = cleanFileName(b.name, "file", ALLOWED_UPLOAD);
    if (!ALLOWED_UPLOAD.test(name)) return sendJSON(res, 400, { error: "Unsupported file type" });
    const raw = String(b.data || "").replace(/^data:[^;]+;base64,/, "");
    if (!/^[A-Za-z0-9+/=\s]+$/.test(raw)) return sendJSON(res, 400, { error: "bad data" });
    let buf; try { buf = Buffer.from(raw, "base64"); } catch (e) { return sendJSON(res, 400, { error: "bad data" }); }
    if (!buf.length) return sendJSON(res, 400, { error: "empty file" });
    if (buf.length > CFG.UPLOAD_MAX) return sendJSON(res, 413, { error: "File too large (max " + Math.round(CFG.UPLOAD_MAX / 1048576) + "MB)" });
    const fid = "f_" + crypto.randomBytes(10).toString("hex");
    const ext = (name.match(ALLOWED_UPLOAD) || [""])[0];
    const stored = fid + ext;
    const dest = path.resolve(UPLOAD_DIR, stored);
    if (!insideDir(UPLOAD_DIR, dest)) return sendJSON(res, 400, { error: "bad file name" });
    try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); fs.writeFileSync(dest, buf); }
    catch (e) { return sendJSON(res, 500, { error: "store failed" }); }
    const rec = { id: fid, name, size: buf.length, type: cleanMime(b.type), stored, at: Date.now() };
    DB.files.unshift(rec); saveDB();
    return sendJSON(res, 201, { id: fid, name, size: buf.length });
  }
  if (resource === "files" && method === "GET" && id) {     // auth-gated download (artwork may be under NDA)
    if (!authed) return need();
    const fileId = cleanId(id, 80);
    const f = DB.files.find(x => x.id === fileId); if (!f) return sendJSON(res, 404, { error: "not found" });
    const primary = path.resolve(UPLOAD_DIR, f.stored);
    const bundled = path.resolve(BUNDLED_UPLOAD_DIR, f.stored);
    const fp = insideDir(UPLOAD_DIR, primary) && fs.existsSync(primary) ? primary
      : (insideDir(BUNDLED_UPLOAD_DIR, bundled) && fs.existsSync(bundled) ? bundled : "");
    if (!fp) return sendJSON(res, 404, { error: "missing" });
    const downloadName = cleanFileName(f.name, "download.txt", ALLOWED_UPLOAD) || "download";
    res.writeHead(200, Object.assign({}, SECURITY_HEADERS, { "Content-Type": f.type || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${downloadName.replace(/"/g, "")}"`, "Access-Control-Allow-Origin": "*" }));
    return fs.createReadStream(fp).pipe(res);
  }

  // ---- payments (customer-triggered + gateway webhooks) ----
  if (resource === "payments") {
    const action = id;          // seg[2]
    const param = seg[3];       // seg[3]
    if (action === "config" && method === "GET")
      return sendJSON(res, 200, { mpesa: mpesaLive() ? "live" : "sim", card: pesapalLive() ? "live" : "sim" });

    if (action === "status" && method === "GET" && param) {
      const orderId = cleanId(param, 40).toUpperCase();
      const o = DB.orders.find(x => x.id === orderId);
      if (!o) return sendJSON(res, 404, { error: "not found" });
      return sendJSON(res, 200, { id: o.id, state: o.payment.state, status: o.payment.status, ref: o.payment.ref, orderStatus: o.status });
    }
    // M-Pesa STK push
    if (action === "mpesa" && param === "stk" && method === "POST") {
      const b = await readBody(req);
      const orderId = cleanId(b.orderId, 40).toUpperCase();
      const o = DB.orders.find(x => x.id === orderId);
      if (!o) return sendJSON(res, 404, { error: "order not found" });
      if (o.payment.state === "paid") return sendJSON(res, 200, { mode: "paid" });
      if (!mpesaLive()) return sendJSON(res, 200, { mode: "sim" });   // no creds → client simulates
      try {
        const r = await mpesaStkPush(o, cleanPhone(b.phone) || o.customer.phone);
        o.payment.provider = "daraja"; o.payment.checkoutRequestId = r.checkoutRequestId; o.payment.merchantRequestId = r.merchantRequestId;
        o.history.push({ at: Date.now(), note: "STK push sent" }); saveDB();
        return sendJSON(res, 200, { mode: "live", checkoutRequestId: r.checkoutRequestId });
      } catch (e) { return sendJSON(res, 502, { error: e.message || "STK push failed" }); }
    }
    // Daraja callback webhook (public — Safaricom posts here)
    if (action === "mpesa" && param === "callback" && method === "POST") {
      const b = await readBody(req, 2e6).catch(() => ({}));
      const cb = b && b.Body && b.Body.stkCallback;
      if (cb) {
        const checkoutRequestId = cleanText(cb.CheckoutRequestID, 160);
        const o = DB.orders.find(x => x.payment && x.payment.checkoutRequestId === checkoutRequestId);
        if (o) {
          if (Number(cb.ResultCode) === 0) {
            let receipt = "";
            try { (cb.CallbackMetadata.Item || []).forEach(it => { if (it.Name === "MpesaReceiptNumber") receipt = cleanText(it.Value, 120); }); } catch (e) {}
            await markOrderPaid(o, { provider: "daraja", ref: receipt, label: "Paid · M-Pesa" });
          } else { markOrderFailed(o, cleanText(cb.ResultDesc, 160)); }
        }
      }
      return sendJSON(res, 200, { ResultCode: 0, ResultDesc: "Accepted" });  // ack to Safaricom
    }
    // Card via Pesapal — create hosted-checkout session
    if (action === "card" && param === "create" && method === "POST") {
      const b = await readBody(req);
      const orderId = cleanId(b.orderId, 40).toUpperCase();
      const o = DB.orders.find(x => x.id === orderId);
      if (!o) return sendJSON(res, 404, { error: "order not found" });
      if (o.payment.state === "paid") return sendJSON(res, 200, { mode: "paid" });
      if (!pesapalLive()) return sendJSON(res, 200, { mode: "sim" });
      try {
        const r = await pesapalSubmit(o);
        o.payment.provider = "pesapal"; o.payment.trackingId = r.trackingId; saveDB();
        return sendJSON(res, 200, { mode: "live", redirectUrl: r.redirectUrl });
      } catch (e) { return sendJSON(res, 502, { error: e.message || "Card checkout failed" }); }
    }
    // Pesapal IPN (public — Pesapal pings GET with query params)
    if (action === "pesapal" && param === "ipn") {
      const u = new URL(req.url, "http://x");
      const trackingId = cleanText(u.searchParams.get("OrderTrackingId"), 160);
      const o = DB.orders.find(x => x.payment && x.payment.trackingId === trackingId);
      if (o && trackingId) {
        try {
          const st = await pesapalStatus(trackingId);
          const code = st.status_code; // 1 = completed
          if (code === 1 || /complete/i.test(st.payment_status_description || "")) await markOrderPaid(o, { provider: "pesapal", ref: st.confirmation_code || trackingId, label: "Paid · Card" });
          else if (code === 2 || /fail/i.test(st.payment_status_description || "")) markOrderFailed(o, st.payment_status_description);
        } catch (e) {}
      }
      return sendJSON(res, 200, { orderNotificationType: "IPNCHANGE", orderTrackingId: trackingId, status: 200 });
    }
    // sandbox/simulation confirm — only allowed when that method has no live creds
    if (action === "confirm" && method === "POST") {
      const b = await readBody(req);
      const orderId = cleanId(b.orderId, 40).toUpperCase();
      const o = DB.orders.find(x => x.id === orderId);
      if (!o) return sendJSON(res, 404, { error: "order not found" });
      const isMpesa = o.payment.method === "mpesa", isCard = o.payment.method === "card";
      if ((isMpesa && mpesaLive()) || (isCard && pesapalLive())) return sendJSON(res, 403, { error: "live gateway active" });
      await markOrderPaid(o, { provider: "sim", ref: "SIM" + Math.random().toString(36).slice(2, 8).toUpperCase(), label: "Paid · " + (isMpesa ? "M-Pesa" : "Card") + " (sandbox)" });
      return sendJSON(res, 200, { mode: "sim", state: "paid" });
    }
    return sendJSON(res, 404, { error: "no such payment endpoint" });
  }

  // ---- protected ----
  if (resource === "orders" && method === "GET" && !id) return authed ? sendJSON(res, 200, DB.orders) : need();
  if (resource === "orders" && method === "PATCH" && id) {
    if (!authed) return need();
    const b = await readBody(req);
    const orderId = cleanId(id, 40).toUpperCase();
    const o = DB.orders.find(x => x.id === orderId);
    if (!o) return sendJSON(res, 404, { error: "not found" });
    const status = cleanStatus(b.status, ORDER_STATUS);
    if (status && status !== o.status) {
      o.status = status; o.history.push({ at: Date.now(), note: "Status → " + status });
      await emailForOrder(o, "update");   // automated email on every status update
      audit(req, "order.status", o.id + " → " + status);
    }
    saveDB();
    return sendJSON(res, 200, o);
  }
  if (resource === "leads" && method === "GET" && !id) return authed ? sendJSON(res, 200, DB.leads) : need();
  if (resource === "leads" && method === "PATCH" && id) {
    if (!authed) return need();
    const b = await readBody(req);
    const leadId = cleanId(id, 40).toUpperCase();
    const l = DB.leads.find(x => x.id === leadId); if (!l) return sendJSON(res, 404, { error: "not found" });
    const status = cleanStatus(b.status, LEAD_STATUS);
    if (status) { l.status = status; audit(req, "lead.status", l.id + " → " + status); } saveDB();
    return sendJSON(res, 200, l);
  }
  if (resource === "product-image" && method === "POST") {   // staff uploads a storefront image; served publicly via /api/images/:id
    if (!authed) return need();
    let b; try { b = await readBody(req, IMAGE_MAX + 2e6); } catch (e) { return sendJSON(res, 413, { error: "Image too large (max " + Math.round(IMAGE_MAX / 1048576) + "MB)" }); }
    const name = cleanFileName(b.name, "image.png", ALLOWED_IMAGE);
    if (!ALLOWED_IMAGE.test(name)) return sendJSON(res, 400, { error: "Use a PNG, JPG, SVG, WEBP or GIF image" });
    const raw = String(b.data || "").replace(/^data:[^;]+;base64,/, "");
    if (!/^[A-Za-z0-9+/=\s]+$/.test(raw)) return sendJSON(res, 400, { error: "bad data" });
    let buf; try { buf = Buffer.from(raw, "base64"); } catch (e) { return sendJSON(res, 400, { error: "bad data" }); }
    if (!buf.length) return sendJSON(res, 400, { error: "empty file" });
    if (buf.length > IMAGE_MAX) return sendJSON(res, 413, { error: "Image too large (max " + Math.round(IMAGE_MAX / 1048576) + "MB)" });
    const iid = "img_" + crypto.randomBytes(8).toString("hex");
    const ext = (name.match(ALLOWED_IMAGE) || [".png"])[0].toLowerCase();
    if (ext === ".svg" && !safePublicSvg(buf)) return sendJSON(res, 400, { error: "Unsafe SVG content" });
    const stored = iid + ext;
    const dest = path.resolve(PRODUCT_IMG_DIR, stored);
    if (!insideDir(PRODUCT_IMG_DIR, dest)) return sendJSON(res, 400, { error: "bad file name" });
    try { fs.mkdirSync(PRODUCT_IMG_DIR, { recursive: true }); fs.writeFileSync(dest, buf); }
    catch (e) { return sendJSON(res, 500, { error: "store failed" }); }
    DB.productImages.unshift({ id: iid, stored, type: MIME[ext] || "image/png", size: buf.length, at: Date.now() });
    if (DB.productImages.length > 400) DB.productImages.length = 400;
    audit(req, "product.image", iid + " · " + name);
    saveDB();
    return sendJSON(res, 201, { id: iid, url: "/api/images/" + iid, size: buf.length });
  }
  if (resource === "products" && (method === "POST" || method === "PATCH")) {
    if (!authed) return need();
    const b = await readBody(req);
    if (method === "POST") {
      const safe = cleanProductPayload(b, "create");
      if (!safe || DB.products.some(x => x.id === safe.id)) return sendJSON(res, 400, { error: "invalid product" });
      DB.products.push(safe); audit(req, "product.create", safe.name || safe.id); saveDB(); return sendJSON(res, 201, safe);
    }
    const productId = cleanId(id, 80);
    const p = DB.products.find(x => x.id === productId); if (!p) return sendJSON(res, 404, { error: "not found" });
    const safe = cleanProductPayload(b, "patch");
    delete safe.id;
    Object.assign(p, safe); audit(req, "product.update", p.name); saveDB(); return sendJSON(res, 200, p);
  }
  if (resource === "products" && method === "DELETE" && id) {
    if (!authed) return need();
    const productId = cleanId(id, 80);
    const p = DB.products.find(x => x.id === productId);
    DB.products = DB.products.filter(x => x.id !== productId); audit(req, "product.delete", (p && p.name) || productId); saveDB(); return sendJSON(res, 200, { ok: true });
  }
  if (resource === "offers" && (method === "POST" || method === "PATCH")) {
    if (!authed) return need();
    const b = await readBody(req);
    if (method === "POST") {
      const safe = cleanOfferPayload(b, "create");
      if (!safe || DB.offers.some(x => x.id === safe.id || x.code === safe.code)) return sendJSON(res, 400, { error: "invalid offer" });
      DB.offers.push(safe); audit(req, "offer.create", safe.code || safe.id); saveDB(); return sendJSON(res, 201, safe);
    }
    const offerId = cleanId(id, 80);
    const o = DB.offers.find(x => x.id === offerId); if (!o) return sendJSON(res, 404, { error: "not found" });
    const safe = cleanOfferPayload(b, "patch");
    delete safe.id;
    Object.assign(o, safe); audit(req, "offer.update", o.code); saveDB(); return sendJSON(res, 200, o);
  }
  if (resource === "offers" && method === "DELETE" && id) {
    if (!authed) return need();
    const offerId = cleanId(id, 80);
    const o = DB.offers.find(x => x.id === offerId);
    DB.offers = DB.offers.filter(x => x.id !== offerId); audit(req, "offer.delete", (o && o.code) || offerId); saveDB(); return sendJSON(res, 200, { ok: true });
  }
  if (resource === "emails" && method === "GET") return authed ? sendJSON(res, 200, DB.emails) : need();
  if (resource === "audit" && method === "GET") return authed ? sendJSON(res, 200, DB.audit.slice(0, 50)) : need();
  if (resource === "stats" && method === "GET") {
    if (!authed) return need();
    return sendJSON(res, 200, computeStats());
  }
  if (resource === "reset" && method === "POST") {
    if (!authed) return need();
    const secret = DB.secret;                 // keep secret so existing sign-ins stay valid
    DB = defaultDB(); DB.secret = secret; audit(req, "data.reset", ""); saveDB();
    return sendJSON(res, 200, { ok: true });
  }
  return sendJSON(res, 404, { error: "no such endpoint" });
}

function computeStats() {
  const valid = DB.orders.filter(o => o.status !== "Cancelled" && o.status !== "Awaiting payment");
  const revenue = valid.reduce((s, o) => s + o.totals.total, 0);
  return { revenue, orders: DB.orders.length, valid: valid.length };
}

/* ---------------- server ---------------- */
async function requestHandler(req, res) {
  try {
    const pathname = new URL(req.url, "http://x").pathname;
    if (req.method === "OPTIONS") { sendJSON(res, 204, {}); return; }
    if (pathname.startsWith("/api/")) return await handleAPI(req, res, pathname);
    return serveStatic(req, res, pathname);
  } catch (e) {
    console.error("server error", e);
    try { sendJSON(res, 500, { error: "server error" }); } catch (_) {}
  }
}

const server = http.createServer(requestHandler);

loadDB();
if (require.main === module) {
  server.listen(CFG.PORT, CFG.HOST, () => {
    console.log(`\n  PRINT KNIGHT backend running`);
    console.log(`  → storefront:    ${CFG.PUBLIC_URL}`);
    console.log(`  → receiver:      ${CFG.PUBLIC_URL}/#/signin   (user: ${CFG.STAFF_USER}, PIN: ${CFG.STAFF_PIN})`);
    console.log(`  → mailer:        ${CFG.RESEND_API_KEY ? "Resend (live)" : "logged mode — set RESEND_API_KEY in .env to send for real"}`);
    console.log(`  → data file:     ${DB_PATH}\n`);
  });
}

module.exports = { requestHandler, server };
