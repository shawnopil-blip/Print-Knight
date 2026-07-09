/* ============================================================
   PRINT KNIGHT — application
   Vanilla JS single-page app. No build step, runs from file://.
   State (orders / products / offers / media leads) persists in
   localStorage, so the customer side and the admin/receiver panel
   are one connected system.
   ============================================================ */
(function () {
"use strict";

/* ---------------------------------------------------------- *
 *  CONSTANTS & SEED DATA
 * ---------------------------------------------------------- */
const VAT = 0.16;
const ACCENTS = ["nv", "cy", "mg", "yl", "gd"];

const TURN = [
  { id: "standard", name: "Standard", desc: "3–5 working days", mult: 1, lead: null },
  { id: "express",  name: "Express",  desc: "48 hours", mult: 1.35, lead: 2 },
  { id: "sameday",  name: "Same-day", desc: "Today, before 5pm", mult: 1.8, lead: 0 },
];
const PROOF = [
  { id: "digital", name: "Digital proof", sub: "Free — emailed PDF", add: 0 },
  { id: "hard",    name: "Hard-copy proof", sub: "Physical pre-production sample", add: 800 },
];
const DELIVERY = [
  { id: "pickup",  name: "Pickup — Westlands", sub: "Ring Road Mall, Westlands", fee: 0 },
  { id: "nairobi", name: "Nairobi delivery", sub: "Same / next-day rider", fee: 500 },
  { id: "courier", name: "Countrywide courier", sub: "2–3 working days", fee: 1200 },
];
const ORDER_STAGES = ["Received", "In Proof", "Ongoing", "Ready", "Delivered"];
const STAGE_ICON = { Received: "inbox", "In Proof": "eye", Ongoing: "printer", Ready: "package", Delivered: "truck", Cancelled: "x" };
const LEAD_STAGES = ["New", "Contacted", "Proposal Sent", "Booked", "Closed"];

function P(id, cat, name, accent, blurb, o) {
  return Object.assign({ id, cat, name, accent, blurb, sides: false, setup: 0,
    sizes: [{ name: "Standard", mult: 1 }], stocks: [{ name: "Standard", mult: 1 }],
    finishes: [{ name: "None", mult: 1 }], colors: [{ name: "Full colour (CMYK)", mult: 1 }],
    qtyPresets: [], icon: "package", leadDays: 4 }, o);
}

const SEED_PRODUCTS = [
  P("bcards", "Company Stationery", "Business Cards", "nv",
    "Crisp, colour-true cards on premium stock — the handshake before the handshake.",
    { basePrice: 9, minQty: 100, step: 50, unit: "cards", leadDays: 3, setup: 300, sides: true, icon: "credit-card", qtyPresets: [100, 250, 500, 1000],
      sizes: [{ name: "Standard 90×54", mult: 1 }, { name: "Square 55×55", mult: 1.05 }, { name: "Mini 85×40", mult: 0.95 }],
      stocks: [{ name: "Matt 350gsm", mult: 1 }, { name: "Silk 400gsm", mult: 1.15, sub: "heavier" }, { name: "Soft-touch 400gsm", mult: 1.55 }, { name: "Cotton textured", mult: 1.7 }],
      finishes: [{ name: "None", mult: 1 }, { name: "Matt lamination", mult: 1.2 }, { name: "Spot-UV", mult: 1.5 }, { name: "Gold foil", mult: 2.1 }, { name: "Rounded corners", mult: 1.15 }],
      colors: [{ name: "Full colour (CMYK)", mult: 1 }, { name: "Pantone spot", mult: 1.3 }, { name: "Black only", mult: 0.8 }] }),
  P("letterhead", "Company Stationery", "Letterheads", "cy",
    "On-brand A4 letterheads printed to exact Pantone, ready for the boardroom.",
    { basePrice: 12, minQty: 100, step: 50, unit: "sheets", leadDays: 3, setup: 250, sides: true, icon: "file-text", qtyPresets: [100, 250, 500],
      stocks: [{ name: "Bond 100gsm", mult: 1 }, { name: "Bond 120gsm", mult: 1.2 }, { name: "Conqueror laid", mult: 1.6, sub: "premium" }],
      colors: [{ name: "Full colour (CMYK)", mult: 1 }, { name: "Pantone spot", mult: 1.25 }, { name: "Black only", mult: 0.8 }] }),
  P("brochure", "Corporate Marketing", "Corporate Brochures", "mg",
    "Multi-page brochures with sharp imagery and rich, consistent colour.",
    { basePrice: 65, minQty: 100, step: 50, unit: "copies", leadDays: 4, setup: 800, icon: "book-open", qtyPresets: [100, 250, 500, 1000],
      sizes: [{ name: "A4", mult: 1 }, { name: "A5", mult: 0.7 }, { name: "Square 210×210", mult: 1.1 }],
      stocks: [{ name: "Gloss 130gsm", mult: 1 }, { name: "Silk 170gsm", mult: 1.2 }, { name: "Uncoated 250gsm", mult: 1.35 }],
      finishes: [{ name: "None", mult: 1 }, { name: "Matt lamination", mult: 1.25 }, { name: "Gloss lamination", mult: 1.2 }, { name: "Spot-UV cover", mult: 1.5 }] }),
  P("flyers", "Corporate Marketing", "Folded Flyers", "cy",
    "High-impact flyers and leaflets for campaigns, launches and events.",
    { basePrice: 18, minQty: 100, step: 100, unit: "flyers", leadDays: 3, setup: 250, sides: true, icon: "layers", qtyPresets: [100, 250, 500, 1000, 5000],
      sizes: [{ name: "A5", mult: 1 }, { name: "A4", mult: 1.6 }, { name: "DL", mult: 0.8 }],
      stocks: [{ name: "Gloss 130gsm", mult: 1 }, { name: "Silk 170gsm", mult: 1.15 }],
      finishes: [{ name: "None", mult: 1 }, { name: "Gloss lamination", mult: 1.25 }] }),
  P("posters", "Corporate Marketing", "Posters", "yl",
    "Large, vivid posters in photo-grade colour for walls and windows.",
    { basePrice: 250, minQty: 10, step: 5, unit: "posters", leadDays: 2, icon: "image", qtyPresets: [10, 25, 50, 100],
      sizes: [{ name: "A2", mult: 1 }, { name: "A1", mult: 1.7 }, { name: "A0", mult: 2.8 }],
      stocks: [{ name: "Gloss 150gsm", mult: 1 }, { name: "Photo satin 200gsm", mult: 1.3 }],
      finishes: [{ name: "None", mult: 1 }, { name: "Lamination", mult: 1.3 }] }),
  P("rollup", "Large Format Printing", "Roll-up Banners", "mg",
    "Retractable roll-up banners with a premium stand — set up in seconds.",
    { basePrice: 6500, minQty: 1, step: 1, unit: "banners", leadDays: 2, icon: "flag", qtyPresets: [1, 2, 4, 6],
      sizes: [{ name: "0.85 × 2m", mult: 1 }, { name: "1 × 2m", mult: 1.15 }, { name: "1.2 × 2m", mult: 1.3 }],
      stocks: [{ name: "Premium vinyl + stand", mult: 1 }, { name: "Eco vinyl + stand", mult: 0.85 }, { name: "Premium + deluxe base", mult: 1.25 }] }),
  P("vinyl", "Large Format Printing", "Vinyl Banners", "cy",
    "Heavy-duty outdoor banners priced per square metre, finished to spec.",
    { basePrice: 1200, minQty: 1, step: 1, unit: "m²", leadDays: 2, icon: "flag", qtyPresets: [2, 4, 6, 10],
      stocks: [{ name: "440gsm frontlit", mult: 1 }, { name: "510gsm heavy", mult: 1.25 }, { name: "Mesh banner", mult: 1.15 }],
      finishes: [{ name: "Hemmed + eyelets", mult: 1 }, { name: "Pole pockets", mult: 1.1 }, { name: "Reinforced corners", mult: 1.08 }] }),
  P("profile", "Publications", "Company Profiles", "nv",
    "Perfect-bound company profiles that make the right first impression.",
    { basePrice: 380, minQty: 50, step: 10, unit: "copies", leadDays: 5, setup: 1500, icon: "book", qtyPresets: [50, 100, 250, 500],
      sizes: [{ name: "A4", mult: 1 }, { name: "A5", mult: 0.7 }],
      stocks: [{ name: "Silk 150gsm + 300gsm cover", mult: 1 }, { name: "Uncoated 170gsm", mult: 1.2 }],
      finishes: [{ name: "Saddle-stitch", mult: 1 }, { name: "Perfect bound", mult: 1.3 }, { name: "Wire-O", mult: 1.25 }] }),
  P("calendar", "Year-Long Promotions", "Calendars", "yl",
    "Wall, desk and tent calendars that keep your brand in view all year.",
    { basePrice: 280, minQty: 50, step: 10, unit: "calendars", leadDays: 4, setup: 600, icon: "calendar", qtyPresets: [50, 100, 250],
      sizes: [{ name: "Wall A3", mult: 1 }, { name: "Desk tent", mult: 0.8 }, { name: "Wall A2", mult: 1.4 }],
      stocks: [{ name: "Art 250gsm", mult: 1 }, { name: "Art 300gsm", mult: 1.15 }],
      finishes: [{ name: "Wiro bound", mult: 1 }, { name: "Wiro + hanger", mult: 1.08 }] }),
  P("notebook", "Year-Long Promotions", "Branded Notebooks", "mg",
    "Custom notebooks with foil or debossed logos — gifting that lasts.",
    { basePrice: 320, minQty: 50, step: 10, unit: "books", leadDays: 5, setup: 700, icon: "book", qtyPresets: [50, 100, 250, 500],
      sizes: [{ name: "A5", mult: 1 }, { name: "A6", mult: 0.75 }, { name: "B5", mult: 1.25 }],
      stocks: [{ name: "PU leather cover", mult: 1 }, { name: "Kraft cover", mult: 0.85 }, { name: "Hardback cloth", mult: 1.35 }],
      finishes: [{ name: "Screen-print logo", mult: 1 }, { name: "Foil logo", mult: 1.3 }, { name: "Deboss logo", mult: 1.25 }] }),
  P("stickers", "Labels, Tags & Stickers", "Labels & Stickers", "cy",
    "Die-cut and kiss-cut stickers and labels in any shape, indoor or outdoor.",
    { basePrice: 14, minQty: 100, step: 100, unit: "stickers", leadDays: 3, setup: 300, icon: "tag", qtyPresets: [100, 250, 500, 1000],
      sizes: [{ name: "Round 50mm", mult: 1 }, { name: "Square 50mm", mult: 1 }, { name: "Custom die-cut", mult: 1.2 }],
      stocks: [{ name: "Gloss vinyl", mult: 1 }, { name: "Matt vinyl", mult: 1.05 }, { name: "Clear vinyl", mult: 1.15 }],
      finishes: [{ name: "Kiss-cut", mult: 1 }, { name: "Die-cut singles", mult: 1.15 }, { name: "Domed (resin)", mult: 1.7 }] }),
  P("apparel", "Promotional Items", "Branded Apparel", "nv",
    "T-shirts, polos and hoodies, screen-printed, DTF or embroidered.",
    { basePrice: 850, minQty: 10, step: 5, unit: "pieces", leadDays: 5, setup: 1000, icon: "shirt", qtyPresets: [10, 25, 50, 100],
      sizes: [{ name: "T-shirt", mult: 1 }, { name: "Polo shirt", mult: 1.25 }, { name: "Hoodie", mult: 1.9 }],
      stocks: [{ name: "Cotton 180gsm", mult: 1 }, { name: "Premium 220gsm", mult: 1.25 }],
      finishes: [{ name: "Screen print", mult: 1 }, { name: "DTF full-colour", mult: 1.2 }, { name: "Embroidery", mult: 1.4 }],
      colors: [{ name: "1–2 colours", mult: 1 }, { name: "Full colour", mult: 1.25 }] }),
  P("folders", "Corporate Marketing", "Presentation Folders", "gd",
    "A4 pocket folders that hold proposals and tender documents in style.",
    { basePrice: 130, minQty: 50, step: 10, unit: "folders", leadDays: 4, setup: 1200, icon: "folder", qtyPresets: [50, 100, 250, 500],
      stocks: [{ name: "Art 300gsm", mult: 1 }, { name: "Art 350gsm", mult: 1.15 }],
      finishes: [{ name: "Matt lamination", mult: 1 }, { name: "Gloss lamination", mult: 0.96 }, { name: "Spot-UV", mult: 1.4 }, { name: "Foil", mult: 1.8 }] }),
  P("tickets", "Event Promotions", "Event Tickets", "mg",
    "Sequentially-numbered, perforated tickets with anti-copy security options.",
    { basePrice: 16, minQty: 100, step: 100, unit: "tickets", leadDays: 3, setup: 300, sides: true, icon: "ticket", qtyPresets: [100, 250, 500, 1000],
      sizes: [{ name: "DL slip", mult: 1 }, { name: "Custom", mult: 1.1 }],
      stocks: [{ name: "Art 250gsm", mult: 1 }, { name: "Art 300gsm", mult: 1.12 }],
      finishes: [{ name: "Numbering + perforation", mult: 1.2 }, { name: "Numbering only", mult: 1.1 }, { name: "Plain", mult: 1 }] }),
  /* + extended catalogue (auto-merged from the category brief) */
  {"id":"envelopes","cat":"Company Stationery","name":"Envelopes","accent":"nv","blurb":"Branded DL, C5 and C4 envelopes printed to exact corporate colour.","sides":false,"setup":300,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Bond 100gsm","mult":1},{"name":"Art 150gsm","mult":1.2},{"name":"Art 250gsm","mult":1.4}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Gloss lamination","mult":1.18}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"mail","leadDays":3,"basePrice":14,"minQty":100,"step":50,"unit":"envelopes"},
  {"id":"comp-slips","cat":"Company Stationery","name":"Complimentary Slips","accent":"cy","blurb":"With-compliments slips that match your letterhead, down to the Pantone.","sides":false,"setup":250,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Bond 100gsm","mult":1},{"name":"Art 150gsm","mult":1.2},{"name":"Art 250gsm","mult":1.4}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Gloss lamination","mult":1.18}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"sticky-note","leadDays":3,"basePrice":8,"minQty":100,"step":50,"unit":"slips"},
  {"id":"doc-folders","cat":"Company Stationery","name":"Document Folders","accent":"mg","blurb":"Sturdy document folders for proposals, reports and onboarding packs.","sides":false,"setup":800,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[50,100,250],"icon":"folder","leadDays":4,"basePrice":95,"minQty":50,"step":25,"unit":"folders"},
  {"id":"custom-files","cat":"Company Stationery","name":"Custom Files","accent":"yl","blurb":"Bespoke box and lever-arch files, fully branded inside and out.","sides":false,"setup":900,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[50,100,250],"icon":"folder-open","leadDays":5,"basePrice":120,"minQty":50,"step":25,"unit":"files"},
  {"id":"invoice-books","cat":"Accounting Stationery","name":"Invoice / Delivery Note Books","accent":"gd","blurb":"Carbonless, sequentially-numbered invoice and delivery note books.","sides":false,"setup":400,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"NCR carbonless 2-ply","mult":1},{"name":"NCR 3-ply","mult":1.4},{"name":"Bond 1-ply","mult":0.8}],"finishes":[{"name":"Numbered + glued pad","mult":1},{"name":"Numbered + perforated","mult":1.12},{"name":"Book-bound + duplicate","mult":1.2}],"colors":[{"name":"Black + 1 spot colour","mult":1},{"name":"Full colour (CMYK)","mult":1.3}],"qtyPresets":[10,20,50],"icon":"receipt","leadDays":4,"basePrice":350,"minQty":10,"step":5,"unit":"books"},
  {"id":"lpo-books","cat":"Accounting Stationery","name":"LPO Books","accent":"nv","blurb":"Local purchase order books in duplicate or triplicate, numbered to order.","sides":false,"setup":400,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"NCR carbonless 2-ply","mult":1},{"name":"NCR 3-ply","mult":1.4},{"name":"Bond 1-ply","mult":0.8}],"finishes":[{"name":"Numbered + glued pad","mult":1},{"name":"Numbered + perforated","mult":1.12},{"name":"Book-bound + duplicate","mult":1.2}],"colors":[{"name":"Black + 1 spot colour","mult":1},{"name":"Full colour (CMYK)","mult":1.3}],"qtyPresets":[10,20,50],"icon":"clipboard-list","leadDays":4,"basePrice":350,"minQty":10,"step":5,"unit":"books"},
  {"id":"receipt-books","cat":"Accounting Stationery","name":"Receipts / Cash Sale Books","accent":"cy","blurb":"Official receipt and cash-sale books — numbered, perforated and bound.","sides":false,"setup":400,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"NCR carbonless 2-ply","mult":1},{"name":"NCR 3-ply","mult":1.4},{"name":"Bond 1-ply","mult":0.8}],"finishes":[{"name":"Numbered + glued pad","mult":1},{"name":"Numbered + perforated","mult":1.12},{"name":"Book-bound + duplicate","mult":1.2}],"colors":[{"name":"Black + 1 spot colour","mult":1},{"name":"Full colour (CMYK)","mult":1.3}],"qtyPresets":[10,20,50],"icon":"receipt","leadDays":4,"basePrice":320,"minQty":10,"step":5,"unit":"books"},
  {"id":"petty-cash","cat":"Accounting Stationery","name":"Petty Cash Voucher Pads","accent":"mg","blurb":"Petty cash voucher pads, glued and numbered for a clean paper trail.","sides":false,"setup":300,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"NCR carbonless 2-ply","mult":1},{"name":"NCR 3-ply","mult":1.4},{"name":"Bond 1-ply","mult":0.8}],"finishes":[{"name":"Numbered + glued pad","mult":1},{"name":"Numbered + perforated","mult":1.12},{"name":"Book-bound + duplicate","mult":1.2}],"colors":[{"name":"Black + 1 spot colour","mult":1},{"name":"Full colour (CMYK)","mult":1.3}],"qtyPresets":[20,40,100],"icon":"wallet","leadDays":4,"basePrice":180,"minQty":20,"step":10,"unit":"pads"},
  {"id":"preprinted-forms","cat":"Accounting Stationery","name":"Pre-Printed Forms","accent":"yl","blurb":"Standardised business forms printed to your exact layout.","sides":false,"setup":350,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Bond 100gsm","mult":1},{"name":"Art 150gsm","mult":1.2},{"name":"Art 250gsm","mult":1.4}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Gloss lamination","mult":1.18}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"file-text","leadDays":4,"basePrice":12,"minQty":100,"step":50,"unit":"forms"},
  {"id":"multiply-forms","cat":"Accounting Stationery","name":"Single & Multi-ply Forms","accent":"gd","blurb":"Single and multi-ply continuous or pad forms for any process.","sides":false,"setup":450,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"NCR carbonless 2-ply","mult":1},{"name":"NCR 3-ply","mult":1.4},{"name":"Bond 1-ply","mult":0.8}],"finishes":[{"name":"Numbered + glued pad","mult":1},{"name":"Numbered + perforated","mult":1.12},{"name":"Book-bound + duplicate","mult":1.2}],"colors":[{"name":"Black + 1 spot colour","mult":1},{"name":"Full colour (CMYK)","mult":1.3}],"qtyPresets":[100,200,500],"icon":"files","leadDays":5,"basePrice":22,"minQty":100,"step":50,"unit":"sets"},
  {"id":"bin-cards","cat":"Accounting Stationery","name":"Bin Cards","accent":"nv","blurb":"Stores and inventory bin cards for accurate stock control.","sides":false,"setup":250,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Bond 100gsm","mult":1},{"name":"Art 150gsm","mult":1.2},{"name":"Art 250gsm","mult":1.4}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Gloss lamination","mult":1.18}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"layers","leadDays":3,"basePrice":9,"minQty":100,"step":50,"unit":"cards"},
  {"id":"file-labels","cat":"Accounting Stationery","name":"File Labels","accent":"cy","blurb":"Adhesive file and spine labels, printed and ready to apply.","sides":false,"setup":200,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Bond 100gsm","mult":1},{"name":"Art 150gsm","mult":1.2},{"name":"Art 250gsm","mult":1.4}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Gloss lamination","mult":1.18}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"tag","leadDays":3,"basePrice":6,"minQty":100,"step":100,"unit":"labels"},
  {"id":"company-signage","cat":"Corporate Marketing","name":"Company Signage","accent":"mg","blurb":"Reception, wayfinding and office signage built and finished to spec.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.5},{"name":"Extra-large","mult":2.2}],"stocks":[{"name":"Frontlit vinyl","mult":1},{"name":"Mesh","mult":1.1},{"name":"Fabric","mult":1.25}],"finishes":[{"name":"Standard finish","mult":1},{"name":"Hemmed + eyelets","mult":1.08},{"name":"Mounted / framed","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[1,2,5],"icon":"signpost","leadDays":5,"basePrice":4500,"minQty":1,"step":1,"unit":"signs"},
  {"id":"leaflets","cat":"Corporate Marketing","name":"Leaflets","accent":"yl","blurb":"Single-sheet leaflets for handouts, inserts and mailers.","sides":false,"setup":250,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Bond 100gsm","mult":1},{"name":"Art 150gsm","mult":1.2},{"name":"Art 250gsm","mult":1.4}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Gloss lamination","mult":1.18}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"layers","leadDays":3,"basePrice":12,"minQty":100,"step":100,"unit":"leaflets"},
  {"id":"conference-pads","cat":"Corporate Marketing","name":"Conference Pads","accent":"gd","blurb":"Branded conference and note pads for events, training and AGMs.","sides":false,"setup":400,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Bond 100gsm","mult":1},{"name":"Art 150gsm","mult":1.2},{"name":"Art 250gsm","mult":1.4}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Gloss lamination","mult":1.18}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[50,100,250],"icon":"notebook","leadDays":4,"basePrice":120,"minQty":50,"step":25,"unit":"pads"},
  {"id":"announcement-cards","cat":"Event Promotions","name":"Announcement Cards","accent":"nv","blurb":"Save-the-dates and announcements that set the tone for the day.","sides":false,"setup":300,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[50,100,250],"icon":"megaphone","leadDays":4,"basePrice":35,"minQty":50,"step":25,"unit":"cards"},
  {"id":"event-programmes","cat":"Event Promotions","name":"Event Programmes","accent":"cy","blurb":"Order-of-service and event programmes, folded and finished.","sides":false,"setup":350,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[50,100,250],"icon":"book-open","leadDays":4,"basePrice":45,"minQty":50,"step":25,"unit":"programmes"},
  {"id":"greeting-cards","cat":"Event Promotions","name":"Greeting Cards","accent":"mg","blurb":"Corporate and seasonal greeting cards with matching envelopes.","sides":false,"setup":300,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[50,100,250],"icon":"heart","leadDays":4,"basePrice":40,"minQty":50,"step":25,"unit":"cards"},
  {"id":"invitation-cards","cat":"Event Promotions","name":"Invitation Cards","accent":"yl","blurb":"Premium invitation cards — foiled, embossed or laser-cut to taste.","sides":false,"setup":350,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[50,100,250],"icon":"mail","leadDays":4,"basePrice":45,"minQty":50,"step":25,"unit":"cards"},
  {"id":"wedding-cards","cat":"Event Promotions","name":"Wedding Cards","accent":"gd","blurb":"Wedding invitation suites with foil, lace-cut and pocketfold options.","sides":false,"setup":450,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[50,100,250],"icon":"heart","leadDays":5,"basePrice":70,"minQty":50,"step":25,"unit":"cards"},
  {"id":"bar-coasters","cat":"Hospitality Stationery","name":"Bar Coasters","accent":"nv","blurb":"Absorbent printed coasters that keep your brand on every table.","sides":false,"setup":350,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"disc","leadDays":4,"basePrice":18,"minQty":100,"step":50,"unit":"coasters"},
  {"id":"dnd-cards","cat":"Hospitality Stationery","name":"Do Not Disturb Cards","accent":"cy","blurb":"Door-hanger DND and make-up-room cards for hotels and lodges.","sides":false,"setup":300,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[50,100,250],"icon":"bed","leadDays":4,"basePrice":30,"minQty":50,"step":25,"unit":"cards"},
  {"id":"guest-books","cat":"Hospitality Stationery","name":"Guest Comment Books","accent":"mg","blurb":"Bound guest comment and feedback books, branded to the property.","sides":false,"setup":600,"sizes":[{"name":"A4","mult":1},{"name":"A5","mult":0.7}],"stocks":[{"name":"Silk 130gsm + cover","mult":1},{"name":"Gloss 150gsm + cover","mult":1.15},{"name":"Uncoated 170gsm","mult":1.3}],"finishes":[{"name":"Saddle-stitch","mult":1},{"name":"Perfect bound","mult":1.3},{"name":"Wire-O","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[10,20,50],"icon":"book","leadDays":5,"basePrice":450,"minQty":10,"step":5,"unit":"books"},
  {"id":"menus","cat":"Hospitality Stationery","name":"Menus","accent":"yl","blurb":"Food, drinks and room-service menus — laminated or in covers.","sides":false,"setup":400,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[25,50,125],"icon":"utensils","leadDays":4,"basePrice":80,"minQty":25,"step":25,"unit":"menus"},
  {"id":"promo-leaflets","cat":"Hospitality Stationery","name":"Promotional Leaflets","accent":"gd","blurb":"In-room and front-desk promotional leaflets for offers and activities.","sides":false,"setup":250,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Bond 100gsm","mult":1},{"name":"Art 150gsm","mult":1.2},{"name":"Art 250gsm","mult":1.4}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Gloss lamination","mult":1.18}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"layers","leadDays":3,"basePrice":12,"minQty":100,"step":100,"unit":"leaflets"},
  {"id":"vouchers","cat":"Hospitality Stationery","name":"Meal & Gift Vouchers","accent":"nv","blurb":"Numbered, secure meal and gift vouchers you can sell with confidence.","sides":false,"setup":350,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[50,100,250],"icon":"ticket","leadDays":4,"basePrice":35,"minQty":50,"step":25,"unit":"vouchers"},
  {"id":"tent-cards","cat":"Hospitality Stationery","name":"Tent Cards","accent":"cy","blurb":"Table tent cards for specials, Wi-Fi codes and table numbers.","sides":false,"setup":350,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[25,50,125],"icon":"triangle","leadDays":4,"basePrice":45,"minQty":25,"step":25,"unit":"cards"},
  {"id":"tradeshow-graphics","cat":"Large Format Printing","name":"Trade Show Stand Graphics","accent":"mg","blurb":"Full exhibition stand graphics — pop-up, modular and custom builds.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.5},{"name":"Extra-large","mult":2.2}],"stocks":[{"name":"Frontlit vinyl","mult":1},{"name":"Mesh","mult":1.1},{"name":"Fabric","mult":1.25}],"finishes":[{"name":"Standard finish","mult":1},{"name":"Hemmed + eyelets","mult":1.08},{"name":"Mounted / framed","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[1,2,5],"icon":"image","leadDays":6,"basePrice":12000,"minQty":1,"step":1,"unit":"stands"},
  {"id":"events-signage","cat":"Large Format Printing","name":"Meetings & Events Signage","accent":"yl","blurb":"Directional and branded signage for conferences and events.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.5},{"name":"Extra-large","mult":2.2}],"stocks":[{"name":"Frontlit vinyl","mult":1},{"name":"Mesh","mult":1.1},{"name":"Fabric","mult":1.25}],"finishes":[{"name":"Standard finish","mult":1},{"name":"Hemmed + eyelets","mult":1.08},{"name":"Mounted / framed","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[1,2,5],"icon":"signpost","leadDays":4,"basePrice":3500,"minQty":1,"step":1,"unit":"signs"},
  {"id":"fabric-banners","cat":"Large Format Printing","name":"Fabric & Vinyl Banners","accent":"gd","blurb":"Crease-resistant fabric and durable vinyl banners, any size.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.5},{"name":"Extra-large","mult":2.2}],"stocks":[{"name":"Frontlit vinyl","mult":1},{"name":"Mesh","mult":1.1},{"name":"Fabric","mult":1.25}],"finishes":[{"name":"Standard finish","mult":1},{"name":"Hemmed + eyelets","mult":1.08},{"name":"Mounted / framed","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[1,2,5],"icon":"flag","leadDays":3,"basePrice":1500,"minQty":1,"step":1,"unit":"banners"},
  {"id":"teardrop-banners","cat":"Large Format Printing","name":"Tear Drop Banners","accent":"nv","blurb":"Outdoor teardrop flags with base — they hold shape in the wind.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.5},{"name":"Extra-large","mult":2.2}],"stocks":[{"name":"Frontlit vinyl","mult":1},{"name":"Mesh","mult":1.1},{"name":"Fabric","mult":1.25}],"finishes":[{"name":"Standard finish","mult":1},{"name":"Hemmed + eyelets","mult":1.08},{"name":"Mounted / framed","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[1,2,5],"icon":"flag","leadDays":3,"basePrice":8500,"minQty":1,"step":1,"unit":"banners"},
  {"id":"vinyl-signs","cat":"Large Format Printing","name":"Vinyl Signs","accent":"cy","blurb":"Cut and printed vinyl signage for windows, walls and vehicles.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.5},{"name":"Extra-large","mult":2.2}],"stocks":[{"name":"Frontlit vinyl","mult":1},{"name":"Mesh","mult":1.1},{"name":"Fabric","mult":1.25}],"finishes":[{"name":"Standard finish","mult":1},{"name":"Hemmed + eyelets","mult":1.08},{"name":"Mounted / framed","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[1,2,5],"icon":"sticker","leadDays":4,"basePrice":2500,"minQty":1,"step":1,"unit":"signs"},
  {"id":"safety-signage","cat":"Large Format Printing","name":"Reflective Safety Signage","accent":"mg","blurb":"Reflective and photoluminescent safety and statutory signage.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.5},{"name":"Extra-large","mult":2.2}],"stocks":[{"name":"Frontlit vinyl","mult":1},{"name":"Mesh","mult":1.1},{"name":"Fabric","mult":1.25}],"finishes":[{"name":"Standard finish","mult":1},{"name":"Hemmed + eyelets","mult":1.08},{"name":"Mounted / framed","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[1,2,5],"icon":"triangle-alert","leadDays":4,"basePrice":2200,"minQty":1,"step":1,"unit":"signs"},
  {"id":"signboards","cat":"Large Format Printing","name":"Signboards","accent":"yl","blurb":"Rigid signboards in ACM, foamex and acrylic, mounted and ready.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.5},{"name":"Extra-large","mult":2.2}],"stocks":[{"name":"Frontlit vinyl","mult":1},{"name":"Mesh","mult":1.1},{"name":"Fabric","mult":1.25}],"finishes":[{"name":"Standard finish","mult":1},{"name":"Hemmed + eyelets","mult":1.08},{"name":"Mounted / framed","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[1,2,5],"icon":"signpost","leadDays":5,"basePrice":6500,"minQty":1,"step":1,"unit":"boards"},
  {"id":"event-backdrops","cat":"Large Format Printing","name":"Event Backdrops","accent":"gd","blurb":"Step-and-repeat and stage backdrops with frames or tension stands.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.5},{"name":"Extra-large","mult":2.2}],"stocks":[{"name":"Frontlit vinyl","mult":1},{"name":"Mesh","mult":1.1},{"name":"Fabric","mult":1.25}],"finishes":[{"name":"Standard finish","mult":1},{"name":"Hemmed + eyelets","mult":1.08},{"name":"Mounted / framed","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[1,2,5],"icon":"image","leadDays":5,"basePrice":9000,"minQty":1,"step":1,"unit":"backdrops"},
  {"id":"vehicle-branding","cat":"Large Format Printing","name":"Vehicle Branding","accent":"nv","blurb":"Partial and full vehicle wraps, fitted by our installation team.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.5},{"name":"Extra-large","mult":2.2}],"stocks":[{"name":"Frontlit vinyl","mult":1},{"name":"Mesh","mult":1.1},{"name":"Fabric","mult":1.25}],"finishes":[{"name":"Standard finish","mult":1},{"name":"Hemmed + eyelets","mult":1.08},{"name":"Mounted / framed","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[1,2,5],"icon":"car","leadDays":6,"basePrice":18000,"minQty":1,"step":1,"unit":"vehicles"},
  {"id":"canvas","cat":"Large Format Printing","name":"Photo to Canvas Printing","accent":"cy","blurb":"Gallery-wrapped canvas prints from your photography and artwork.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.5},{"name":"Extra-large","mult":2.2}],"stocks":[{"name":"Frontlit vinyl","mult":1},{"name":"Mesh","mult":1.1},{"name":"Fabric","mult":1.25}],"finishes":[{"name":"Standard finish","mult":1},{"name":"Hemmed + eyelets","mult":1.08},{"name":"Mounted / framed","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[1,2,5],"icon":"image","leadDays":4,"basePrice":2500,"minQty":1,"step":1,"unit":"canvases"},
  {"id":"bookmarks","cat":"Year-Long Promotions","name":"Bookmarks","accent":"mg","blurb":"Laminated bookmarks — handy, keepable brand reminders.","sides":false,"setup":250,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"bookmark","leadDays":3,"basePrice":12,"minQty":100,"step":50,"unit":"bookmarks"},
  {"id":"diaries","cat":"Year-Long Promotions","name":"Corporate Diaries","accent":"yl","blurb":"Custom corporate diaries with foil or debossed logos and tabbed sections.","sides":false,"setup":800,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Standard","mult":1},{"name":"Premium","mult":1.3}],"finishes":[{"name":"Screen-print logo","mult":1},{"name":"Foil / pad-print","mult":1.3},{"name":"Embroidery","mult":1.4}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[50,100,250],"icon":"book","leadDays":6,"basePrice":380,"minQty":50,"step":25,"unit":"diaries"},
  {"id":"annual-reports","cat":"Publications","name":"Annual Reports","accent":"gd","blurb":"Perfect-bound annual reports printed to investor-grade standards.","sides":false,"setup":1500,"sizes":[{"name":"A4","mult":1},{"name":"A5","mult":0.7}],"stocks":[{"name":"Silk 130gsm + cover","mult":1},{"name":"Gloss 150gsm + cover","mult":1.15},{"name":"Uncoated 170gsm","mult":1.3}],"finishes":[{"name":"Saddle-stitch","mult":1},{"name":"Perfect bound","mult":1.3},{"name":"Wire-O","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[50,100,250],"icon":"file-text","leadDays":6,"basePrice":450,"minQty":50,"step":10,"unit":"copies"},
  {"id":"educational-books","cat":"Publications","name":"Educational Books","accent":"nv","blurb":"Textbooks, workbooks and readers — print and bind at scale.","sides":false,"setup":1200,"sizes":[{"name":"A4","mult":1},{"name":"A5","mult":0.7}],"stocks":[{"name":"Silk 130gsm + cover","mult":1},{"name":"Gloss 150gsm + cover","mult":1.15},{"name":"Uncoated 170gsm","mult":1.3}],"finishes":[{"name":"Saddle-stitch","mult":1},{"name":"Perfect bound","mult":1.3},{"name":"Wire-O","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[100,200,500],"icon":"graduation-cap","leadDays":7,"basePrice":280,"minQty":100,"step":50,"unit":"books"},
  {"id":"newsletters","cat":"Publications","name":"Newsletters","accent":"cy","blurb":"Internal and external newsletters, stitched and trimmed.","sides":false,"setup":500,"sizes":[{"name":"A4","mult":1},{"name":"A5","mult":0.7}],"stocks":[{"name":"Silk 130gsm + cover","mult":1},{"name":"Gloss 150gsm + cover","mult":1.15},{"name":"Uncoated 170gsm","mult":1.3}],"finishes":[{"name":"Saddle-stitch","mult":1},{"name":"Perfect bound","mult":1.3},{"name":"Wire-O","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[100,200,500],"icon":"newspaper","leadDays":4,"basePrice":35,"minQty":100,"step":50,"unit":"copies"},
  {"id":"magazines","cat":"Publications","name":"Magazines","accent":"mg","blurb":"Full-colour magazines, perfect-bound or saddle-stitched.","sides":false,"setup":1500,"sizes":[{"name":"A4","mult":1},{"name":"A5","mult":0.7}],"stocks":[{"name":"Silk 130gsm + cover","mult":1},{"name":"Gloss 150gsm + cover","mult":1.15},{"name":"Uncoated 170gsm","mult":1.3}],"finishes":[{"name":"Saddle-stitch","mult":1},{"name":"Perfect bound","mult":1.3},{"name":"Wire-O","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[100,200,500],"icon":"book-open","leadDays":6,"basePrice":180,"minQty":100,"step":50,"unit":"copies"},
  {"id":"catalogues","cat":"Publications","name":"Product Catalogues","accent":"yl","blurb":"Product and price catalogues that make ranges easy to sell.","sides":false,"setup":1200,"sizes":[{"name":"A4","mult":1},{"name":"A5","mult":0.7}],"stocks":[{"name":"Silk 130gsm + cover","mult":1},{"name":"Gloss 150gsm + cover","mult":1.15},{"name":"Uncoated 170gsm","mult":1.3}],"finishes":[{"name":"Saddle-stitch","mult":1},{"name":"Perfect bound","mult":1.3},{"name":"Wire-O","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[100,200,500],"icon":"book","leadDays":6,"basePrice":220,"minQty":100,"step":50,"unit":"copies"},
  {"id":"training-material","cat":"Publications","name":"Training Material","accent":"gd","blurb":"Manuals, handouts and workbook sets for training and induction.","sides":false,"setup":800,"sizes":[{"name":"A4","mult":1},{"name":"A5","mult":0.7}],"stocks":[{"name":"Silk 130gsm + cover","mult":1},{"name":"Gloss 150gsm + cover","mult":1.15},{"name":"Uncoated 170gsm","mult":1.3}],"finishes":[{"name":"Saddle-stitch","mult":1},{"name":"Perfect bound","mult":1.3},{"name":"Wire-O","mult":1.25}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[50,100,250],"icon":"graduation-cap","leadDays":5,"basePrice":150,"minQty":50,"step":25,"unit":"sets"},
  {"id":"domed-labels","cat":"Labels, Tags & Stickers","name":"Domed Labels","accent":"nv","blurb":"Resin-domed labels with a glossy, premium, hard-wearing finish.","sides":false,"setup":400,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"badge","leadDays":4,"basePrice":35,"minQty":100,"step":50,"unit":"labels"},
  {"id":"tags","cat":"Labels, Tags & Stickers","name":"Tags","accent":"cy","blurb":"Swing tags and price tags, strung and finished to your spec.","sides":false,"setup":250,"sizes":[{"name":"Standard","mult":1},{"name":"Large","mult":1.3}],"stocks":[{"name":"Art 300gsm","mult":1},{"name":"Art 350gsm","mult":1.15},{"name":"Textured","mult":1.35}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Spot-UV","mult":1.5},{"name":"Foil","mult":2}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"tag","leadDays":3,"basePrice":12,"minQty":100,"step":50,"unit":"tags"},
  {"id":"laundry-list","cat":"Labels, Tags & Stickers","name":"Laundry Lists","accent":"mg","blurb":"Hotel laundry list pads, numbered and bound for housekeeping.","sides":false,"setup":250,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Bond 100gsm","mult":1},{"name":"Art 150gsm","mult":1.2},{"name":"Art 250gsm","mult":1.4}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Gloss lamination","mult":1.18}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"list","leadDays":3,"basePrice":18,"minQty":100,"step":50,"unit":"pads"},
  {"id":"placemats","cat":"Labels, Tags & Stickers","name":"Paper Place Mats","accent":"yl","blurb":"Printed paper place mats — a fresh branded surface every cover.","sides":false,"setup":250,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Bond 100gsm","mult":1},{"name":"Art 150gsm","mult":1.2},{"name":"Art 250gsm","mult":1.4}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Gloss lamination","mult":1.18}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"square","leadDays":3,"basePrice":9,"minQty":100,"step":100,"unit":"mats"},
  {"id":"sanitary-bags","cat":"Labels, Tags & Stickers","name":"Sanitary Bags","accent":"gd","blurb":"Discreet branded sanitary bags for hotel and washroom amenities.","sides":false,"setup":200,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Bond 100gsm","mult":1},{"name":"Art 150gsm","mult":1.2},{"name":"Art 250gsm","mult":1.4}],"finishes":[{"name":"None","mult":1},{"name":"Matt lamination","mult":1.2},{"name":"Gloss lamination","mult":1.18}],"colors":[{"name":"Full colour (CMYK)","mult":1},{"name":"Black only","mult":0.8}],"qtyPresets":[100,200,500],"icon":"shopping-bag","leadDays":3,"basePrice":8,"minQty":100,"step":100,"unit":"bags"},
  {"id":"exec-gifts","cat":"Promotional Items","name":"Executive Gifts","accent":"nv","blurb":"Premium executive gifts, sourced and branded for the people who matter.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Standard","mult":1},{"name":"Premium","mult":1.3}],"finishes":[{"name":"Screen-print logo","mult":1},{"name":"Foil / pad-print","mult":1.3},{"name":"Embroidery","mult":1.4}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[10,20,50],"icon":"gift","leadDays":6,"basePrice":850,"minQty":10,"step":5,"unit":"gifts"},
  {"id":"bags-cases","cat":"Promotional Items","name":"Bags & Cases","accent":"cy","blurb":"Branded bags, backpacks and laptop cases for teams and giveaways.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Standard","mult":1},{"name":"Premium","mult":1.3}],"finishes":[{"name":"Screen-print logo","mult":1},{"name":"Foil / pad-print","mult":1.3},{"name":"Embroidery","mult":1.4}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[10,20,50],"icon":"briefcase","leadDays":6,"basePrice":650,"minQty":10,"step":5,"unit":"pieces"},
  {"id":"embroidery","cat":"Promotional Items","name":"Embroidery","accent":"mg","blurb":"Crisp, durable logo embroidery on caps, polos, fleeces and bags.","sides":false,"setup":500,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Standard","mult":1},{"name":"Premium","mult":1.3}],"finishes":[{"name":"Screen-print logo","mult":1},{"name":"Foil / pad-print","mult":1.3},{"name":"Embroidery","mult":1.4}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[10,20,50],"icon":"shirt","leadDays":5,"basePrice":350,"minQty":10,"step":5,"unit":"pieces"},
  {"id":"gift-sets","cat":"Promotional Items","name":"Gift Sets","accent":"yl","blurb":"Curated, ready-to-gift branded sets for clients and staff.","sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Standard","mult":1},{"name":"Premium","mult":1.3}],"finishes":[{"name":"Screen-print logo","mult":1},{"name":"Foil / pad-print","mult":1.3},{"name":"Embroidery","mult":1.4}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[10,20,50],"icon":"gift","leadDays":6,"basePrice":1200,"minQty":10,"step":5,"unit":"sets"},
  {"id":"pens-diaries","cat":"Promotional Items","name":"Pens & Diaries","accent":"gd","blurb":"Branded pens and diaries — the everyday giveaway that gets used.","sides":false,"setup":300,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Standard","mult":1},{"name":"Premium","mult":1.3}],"finishes":[{"name":"Screen-print logo","mult":1},{"name":"Foil / pad-print","mult":1.3},{"name":"Embroidery","mult":1.4}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[50,100,250],"icon":"pen-tool","leadDays":5,"basePrice":120,"minQty":50,"step":25,"unit":"pieces"},
  {"id":"card-stands","cat":"Promotional Items","name":"Paper / Card Stands","accent":"nv","blurb":"Counter and floor card stands and displays for retail and events.","sides":false,"setup":400,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Standard","mult":1},{"name":"Premium","mult":1.3}],"finishes":[{"name":"Screen-print logo","mult":1},{"name":"Foil / pad-print","mult":1.3},{"name":"Embroidery","mult":1.4}],"colors":[{"name":"Full colour (CMYK)","mult":1}],"qtyPresets":[25,50,125],"icon":"store","leadDays":4,"basePrice":220,"minQty":25,"step":25,"unit":"stands"},
  /* + media packages */
  {"id":"mp-social","cat":"Media Packages","name":"Social Starter","accent":"yl","icon":"share-2","blurb":"A month of scroll-stopping content, shot and scheduled.","features":["1 content shoot day","12 edited posts + captions","Hashtag & posting plan"],"sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Full package","mult":1}],"finishes":[{"name":"None","mult":1}],"colors":[{"name":"—","mult":1}],"qtyPresets":[1],"leadDays":7,"basePrice":25000,"minQty":1,"step":1,"unit":"package"},
  {"id":"mp-shoot","cat":"Media Packages","name":"Brand Photo Shoot","accent":"cy","icon":"camera","blurb":"A half-day shoot with specialists deployed to your brand.","features":["Half-day product / brand shoot","20 retouched images","Specialist + space booked to budget"],"sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Full package","mult":1}],"finishes":[{"name":"None","mult":1}],"colors":[{"name":"—","mult":1}],"qtyPresets":[1],"leadDays":7,"basePrice":35000,"minQty":1,"step":1,"unit":"package"},
  {"id":"mp-reel","cat":"Media Packages","name":"Reel Pack","accent":"mg","icon":"video","blurb":"Three short-form videos, shot and edited for social.","features":["3 vertical reels (15–30s)","Shooting, editing & captions","Music & motion graphics"],"sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Full package","mult":1}],"finishes":[{"name":"None","mult":1}],"colors":[{"name":"—","mult":1}],"qtyPresets":[1],"leadDays":10,"basePrice":45000,"minQty":1,"step":1,"unit":"package"},
  {"id":"mp-launch","cat":"Media Packages","name":"Launch Film","accent":"nv","icon":"clapperboard","blurb":"A scripted brand film, concept to delivery.","features":["Concept + script","Shoot day with full crew","60–90s film + social cutdowns"],"sides":false,"setup":0,"sizes":[{"name":"Standard","mult":1}],"stocks":[{"name":"Full package","mult":1}],"finishes":[{"name":"None","mult":1}],"colors":[{"name":"—","mult":1}],"qtyPresets":[1],"leadDays":14,"basePrice":120000,"minQty":1,"step":1,"unit":"package"},
];

const SEED_OFFERS = [
  { id: "of1", title: "Launch your brand", desc: "Business cards + letterheads + 100 flyers — the complete starter pack.", code: "KNIGHT15", pct: 15, active: true, tone: "" },
  { id: "of2", title: "Corporate accounts", desc: "Open a corporate account and take 10% off every order, every time.", code: "CORP10", pct: 10, active: true, tone: "alt2", corporate: true },
  { id: "of3", title: "Large-format week", desc: "All banners, roll-ups and signage this month.", code: "BIGFORMAT", pct: 20, active: true, tone: "alt" },
];

const AGENCY = [
  { id: "photo", name: "Photography", icon: "camera", accent: "cy", blurb: "Product, brand, food and event photography — specialists deployed to your brand, in a space booked to suit." },
  { id: "video", name: "Videography", icon: "video", accent: "mg", blurb: "Brand films, reels and TV-ready ad spots, scripted to delivered." },
  { id: "social", name: "Social Media", icon: "share-2", accent: "yl", blurb: "Always-on content calendars, community management and reporting." },
  { id: "web", name: "Web Development", icon: "code", accent: "nv", blurb: "Fast, on-brand websites and storefronts built to convert." },
  { id: "marketing", name: "Digital Marketing", icon: "trending-up", accent: "cy", blurb: "Performance campaigns across search, social and email." },
  { id: "design", name: "Graphic Design", icon: "pen-tool", accent: "gd", blurb: "Logos, brand systems and campaign creative with craft." },
];

/* ---------------------------------------------------------- *
 *  STATE & PERSISTENCE
 * ---------------------------------------------------------- */
const CKEY = "pk_cart_v2", TKEY = "pk_token";
let S = { products: [], offers: [], orders: [], leads: [] }; // in-memory cache of server state
let cart = [];          // [{...item}] — client session, kept locally
const state = {         // transient UI state
  cfg: null, search: "", cat: "All", checkout: null, admin: "dashboard",
  pendingOffer: null, mediaService: null, lastOrder: null, mobileNav: false,
  orderCache: {}, backendDown: false, booted: false, survey: null,
};

/* ---- API client (talks to the Node backend; same origin) ---- */
function token() { return sessionStorage.getItem(TKEY) || ""; }
function setToken(t) { if (t) sessionStorage.setItem(TKEY, t); else sessionStorage.removeItem(TKEY); }
async function api(path, opts) {
  opts = opts || {};
  const headers = { "Content-Type": "application/json" };
  if (token()) headers["Authorization"] = "Bearer " + token();
  const res = await fetch(path, { method: opts.method || "GET", headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
  if (res.status === 401) { setToken(""); const e = new Error("unauthorized"); e.status = 401; throw e; }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || "request failed"); e.status = res.status; e.data = data; throw e; }
  return data;
}
async function loadStore() {
  try {
    const boot = await api("/api/bootstrap");
    S.products = boot.products; S.offers = boot.offers; state.backendDown = false;
    try { state.payConfig = await api("/api/payments/config"); } catch (e) { state.payConfig = { mpesa: "sim", card: "sim" }; }
  } catch (e) {
    // offline fallback — show the catalogue from the bundled seed (orders need the server)
    S.products = JSON.parse(JSON.stringify(SEED_PRODUCTS));
    S.offers = JSON.parse(JSON.stringify(SEED_OFFERS));
    state.backendDown = true;
  }
  try { cart = JSON.parse(localStorage.getItem(CKEY)) || []; } catch (e) { cart = []; }
  state.booted = true;
}
function saveCart() { localStorage.setItem(CKEY, JSON.stringify(cart)); }
async function ensureAdminData() {
  try { const [orders, leads, audit] = await Promise.all([api("/api/orders"), api("/api/leads"), api("/api/audit")]); S.orders = orders; S.leads = leads; S.audit = audit; }
  catch (e) { if (e.status === 401) { setToken(""); } else throw e; }
}
async function ensureOrder(id) {
  if (!id) return null;
  id = id.split("?")[0].toUpperCase();
  try { const o = await api("/api/orders/" + id); state.orderCache[id] = o; return o; }
  catch (e) { state.orderCache[id] = null; return null; }
}

/* ---------------------------------------------------------- *
 *  HELPERS
 * ---------------------------------------------------------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
function money(n) { return "KSh " + Math.round(n).toLocaleString("en-KE"); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function ic(name, cls) { return `<i data-lucide="${name}"${cls ? ` class="${cls}"` : ""}></i>`; }
function refreshIcons() { if (window.lucide) try { window.lucide.createIcons(); } catch (e) {} }
function productById(id) { return S.products.find(p => p.id === id); }
function cartCount() { return cart.length; }
function fmtDate(ts) { const d = new Date(ts); return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); }
function fmtTime(ts) { return new Date(ts).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); }
function leadDays(p, turnId) { const t = TURN.find(x => x.id === turnId); return (t && t.lead != null) ? t.lead : p.leadDays; }
function qtyTier(q) { return q >= 5000 ? 15 : q >= 1000 ? 10 : q >= 500 ? 5 : 0; }

/* ---------------------------------------------------------- *
 *  PRICING
 * ---------------------------------------------------------- */
function priceItem(cfg, p) {
  const size = (p.sizes[cfg.sizeIx] || p.sizes[0]).mult;
  const stock = (p.stocks[cfg.stockIx] || p.stocks[0]).mult;
  const fin = (p.finishes[cfg.finishIx] || p.finishes[0]).mult;
  const col = (p.colors[cfg.colorIx] || p.colors[0]).mult;
  const sidesM = p.sides && cfg.sides === "double" ? 1.7 : 1;
  const mult = size * stock * fin * col * sidesM;
  const unit = p.basePrice * mult;
  const goods = unit * cfg.qty;
  const setup = p.setup || 0;
  const discPct = qtyTier(cfg.qty);
  const discAmt = (goods + setup) * discPct / 100;
  const sub = goods + setup - discAmt;
  const turn = TURN.find(t => t.id === cfg.turn) || TURN[0];
  const turnAdd = sub * (turn.mult - 1);
  const proof = PROOF.find(x => x.id === cfg.proof) || PROOF[0];
  const total = sub + turnAdd + proof.add;
  return { unit, goods, setup, discPct, discAmt, turnAdd, turnMult: turn.mult, proofAdd: proof.add, total };
}
function computeTotals(items, offer, deliveryFee) {
  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const discount = offer ? subtotal * offer.pct / 100 : 0;
  const delivery = deliveryFee || 0;
  const taxable = Math.max(0, subtotal - discount) + delivery;
  const vat = taxable * VAT;
  return { subtotal, discount, delivery, vat, total: taxable + vat };
}
// corporate-only offers apply solely to on-account (corporate) checkout
function offerEligible(offer, paymentMethod) { return !offer || !offer.corporate || paymentMethod === "account"; }

/* ---------------------------------------------------------- *
 *  TOAST & MODAL
 * ---------------------------------------------------------- */
function toast(msg, kind) {
  const k = kind || "ok";
  const icon = k === "err" ? "alert-circle" : k === "info" ? "info" : "check-circle-2";
  const el = document.createElement("div");
  el.className = "toast " + k;
  el.innerHTML = ic(icon) + "<span>" + esc(msg) + "</span>";
  $("#toast-stack").appendChild(el);
  refreshIcons();
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 400); }, 2600);
}
function openModal(html, opts) {
  const root = $("#modal-root");
  root.innerHTML = `<div class="modal-bg" data-action="modal-bg"><div class="modal ${opts && opts.wide ? "wide" : ""}" data-cursor>${html}</div></div>`;
  refreshIcons(); initEffects();
}
function closeModal() { $("#modal-root").innerHTML = ""; }

/* full-image side viewer — slides in, shows the mockup uncropped, keeps the page behind */
function openImageViewer(src, name, pid) {
  if (!src) return;
  const p = pid ? productById(pid) : null;
  const cta = p ? `<a class="btn btn-primary" data-action="go" data-to="#/configure/${p.id}" data-cursor>Configure ${ic("arrow-right")}</a>` : "";
  $("#modal-root").innerHTML = `<div class="viewer-bg" data-action="viewer-bg">
    <div class="viewer" data-cursor>
      <div class="viewer-head"><div><span class="vh-eyebrow">Full preview</span><b>${esc(name || (p && p.name) || "Mockup")}</b></div>
        <button class="modal-x" data-action="close-viewer" data-cursor aria-label="Close">${ic("x")}</button></div>
      <div class="viewer-img"><img src="${esc(src)}" alt="${esc(name || "")}" /></div>
      <div class="viewer-foot"><span class="note">${ic("maximize")} Tap outside to close</span>${cta}</div>
    </div></div>`;
  refreshIcons(); initEffects();
}
function closeViewer() { const v = $(".viewer-bg"); if (v) v.remove(); }

/* ---------------------------------------------------------- *
 *  ROUTER
 * ---------------------------------------------------------- */
function parseRoute() {
  let h = location.hash.replace(/^#\/?/, "");
  const parts = h.split("/").filter(Boolean);
  return { name: parts[0] || "home", arg: parts[1] || null, parts };
}
function go(hash) { closeNav(); location.hash = hash; }
function closeNav() {
  state.mobileNav = false;
  const nav = $(".nav-links"); if (nav) nav.classList.remove("open");
  const burger = $(".nav-burger"); if (burger) burger.innerHTML = ic("menu");
  document.body.classList.remove("nav-open");
  const scrim = $(".nav-scrim"); if (scrim) scrim.remove();
  refreshIcons();
}
function openNav() {
  state.mobileNav = true;
  const nav = $(".nav-links"); if (nav) nav.classList.add("open");
  const burger = $(".nav-burger"); if (burger) burger.innerHTML = ic("x");
  document.body.classList.add("nav-open");
  if (!$(".nav-scrim")) {
    const scrim = document.createElement("div");
    scrim.className = "nav-scrim"; scrim.dataset.action = "toggle-nav"; scrim.setAttribute("aria-hidden", "true");
    document.body.appendChild(scrim);
  }
  refreshIcons();
}
function toggleNav() { state.mobileNav ? closeNav() : openNav(); }

let renderSeq = 0;
async function render() {
  const r = parseRoute();
  const mySeq = ++renderSeq;
  window.scrollTo({ top: 0 });
  if (r.name === "configure" && r.arg) {
    if (!state.cfg || state.cfg.productId !== r.arg) state.cfg = initCfg(r.arg);
  }
  const isDesk = r.name === "signin";
  $("#site-header").innerHTML = headerHTML(r);
  $("#site-footer").style.display = isDesk ? "none" : "";
  $("#site-footer").innerHTML = isDesk ? "" : footerHTML();
  refreshIcons();

  // fetch any server data this route needs before painting
  if ((r.name === "order" || r.name === "track") && r.arg) await ensureOrder(r.arg);
  if (isDesk && isAdminAuthed()) { try { await ensureAdminData(); } catch (e) {} }
  if (mySeq !== renderSeq) return; // superseded by a newer navigation

  let html = "";
  switch (r.name) {
    case "home": html = pageHome(); break;
    case "services": html = pageServices(); break;
    case "products": html = pageProducts(); break;
    case "configure": html = pageConfigure(r.arg); break;
    case "cart": html = pageCart(); break;
    case "checkout": html = pageCheckout(); break;
    case "order": html = pageOrder(r.arg); break;
    case "track": html = pageTrack(r.arg); break;
    case "media": html = pageMedia(); break;
    case "offers": html = pageOffers(); break;
    case "about": html = pageAbout(); break;
    case "contact": html = pageContact(); break;
    case "signin": html = pageAdmin(r); break;
    default: html = pageNotFound();
  }
  $("#app").innerHTML = html;
  closeModal();
  refreshIcons();
  initEffects();
  if (r.name === "order" && r.arg) maybePollOrder(r.arg.split("?")[0].toUpperCase());
}
function maybePollOrder(orderId) {
  const o = state.orderCache[orderId];
  if (!o || o.payment.state !== "pending") return;
  pollPayment(orderId, () => {
    const r = parseRoute();
    if (r.name === "order" && (r.arg || "").split("?")[0].toUpperCase() === orderId) ensureOrder(orderId).then(() => render());
  }, () => {});
}

/* ---------------------------------------------------------- *
 *  CHROME — header & footer
 * ---------------------------------------------------------- */
/* ---------------------------------------------------------- *
 *  THEME (light / dark)
 * ---------------------------------------------------------- */
const THKEY = "pk_theme";
function currentTheme() { return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
function applyTheme(t) {
  if (t === "dark") document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
  try { localStorage.setItem(THKEY, t); } catch (e) {}
}
function initTheme() {
  let t; try { t = localStorage.getItem(THKEY); } catch (e) {}
  if (t !== "dark" && t !== "light") t = (window.matchMedia && window.matchMedia("(prefers-color-scheme:dark)").matches) ? "dark" : "light";
  applyTheme(t);
}
function toggleTheme() {
  applyTheme(currentTheme() === "dark" ? "light" : "dark");
  const h = $("#site-header"); if (h) { h.innerHTML = headerHTML(parseRoute()); refreshIcons(); initEffects(); }
  toast(currentTheme() === "dark" ? "Dark mode on" : "Light mode on", "info");
}

function headerHTML(r) {
  const links = [
    ["Home", "#/", "home"], ["Services", "#/services", "services"], ["Products", "#/products", "products"],
    ["Offers", "#/offers", "offers"], ["Media Studio", "#/media", "media"], ["About", "#/about", "about"], ["Contact", "#/contact", "contact"],
  ];
  const nav = links.map(([l, h, k]) =>
    `<a href="${h}" class="${r.name === k ? "active" : ""}" data-cursor>${l}</a>`).join("");
  const signLabel = isAdminAuthed() ? "Desk" : "Sign In";
  return `
    <div class="nav-cmyk"></div>
    <div class="nav">
      <div class="nav-in">
        <button class="brand" data-action="go" data-to="#/" data-cursor>
          <img src="assets/logo-seal-white.png" alt="Print Knight seal" />
          <span><b>PRINT KNIGHT</b><span class="lim">LIMITED · WESTLANDS</span></span>
        </button>
        <nav class="nav-links ${state.mobileNav ? "open" : ""}">
          ${nav}
          <a href="#/signin" class="nav-signin ${r.name === "signin" ? "active" : ""}" data-cursor>${ic("user-round")} ${signLabel}</a>
        </nav>
        <button class="nav-theme" data-action="toggle-theme" data-cursor aria-label="Toggle dark mode" title="Toggle dark mode">${ic(currentTheme() === "dark" ? "sun" : "moon-star")}</button>
        <button class="nav-cart" data-action="go" data-to="#/cart" data-cursor aria-label="Cart">
          ${ic("shopping-cart")}${cartCount() ? `<span class="cart-badge">${cartCount()}</span>` : ""}
        </button>
        <button class="nav-burger" data-action="toggle-nav" aria-label="Menu">${ic(state.mobileNav ? "x" : "menu")}</button>
      </div>
    </div>`;
}
function footerHTML() {
  const press = ["Business Cards|bcards", "Brochures|brochure", "Large Format|rollup", "Apparel|apparel", "All Products|"];
  const agency = AGENCY.slice(0, 5).map(a => a.name);
  return `
    <div class="foot-cmyk"></div>
    <div class="foot-in">
      <div>
        <img src="assets/logo-seal-white.png" alt="Print Knight" />
        <p style="color:#9fb0bd;max-width:300px;line-height:1.6;font-size:14.5px">The full range of print services plus a creative agency — one stop for every printing requirement, tailored to your brief and budget. Nairobi, Kenya.</p>
        <div class="foot-contact">
          <span>${ic("map-pin")} First Floor, Le'Mac Tower, Church Road, off Waiyaki Way, Nairobi</span>
          <span>${ic("mail")} <a href="mailto:info@printknight.co.ke">info@printknight.co.ke</a></span>
          <span>${ic("phone")} <a href="tel:+254723791591">+254 723 791 591</a></span>
          <span>${ic("inbox")} P.O. Box 47451–00100, Nairobi, Kenya</span>
        </div>
        <div class="tag-strip" style="margin-top:18px">
          <span class="badge cy">${ic("printer")} The Press</span>
          <span class="badge mg">${ic("camera")} The Agency</span>
        </div>
      </div>
      <div class="foot-col"><h5>The Press</h5><ul>
        ${press.map(x => { const [n, id] = x.split("|"); return `<li><a data-action="go" data-to="${id ? "#/configure/" + id : "#/products"}" data-cursor>${n}</a></li>`; }).join("")}
      </ul></div>
      <div class="foot-col"><h5>The Agency</h5><ul>
        ${agency.map(n => `<li><a data-action="go" data-to="#/media" data-cursor>${n}</a></li>`).join("")}
      </ul></div>
      <div class="foot-col"><h5>Company</h5><ul>
        <li><a data-action="go" data-to="#/about" data-cursor>About us</a></li>
        <li><a data-action="go" data-to="#/offers" data-cursor>Special offers</a></li>
        <li><a data-action="go" data-to="#/track" data-cursor>Track an order</a></li>
        <li><a data-action="go" data-to="#/contact" data-cursor>Contact</a></li>
        <li><a data-action="go" data-to="#/signin" data-cursor>Staff sign in</a></li>
      </ul></div>
    </div>
    <div class="foot-bottom">
      <span>© ${new Date().getFullYear()} Print Knight Limited · Need to print it right? Think Print Knight.</span>
      <span class="mono">info@printknight.co.ke · +254 723 791 591</span>
    </div>`;
}

/* ---------------------------------------------------------- *
 *  PAGE — HOME
 * ---------------------------------------------------------- */
function pageHome() {
  const featured = ["bcards", "rollup", "brochure", "apparel", "stickers", "notebook"].map(productById).filter(Boolean);
  const svc = [
    { t: "Offset Printing", d: "High-volume sheet-fed runs with razor-sharp, consistent colour.", i: "printer", a: "cy", tag: "The Press" },
    { t: "Large Format", d: "Banners, signage, roll-ups and vehicle wraps up to 5m wide.", i: "flag", a: "mg", tag: "Popular" },
    { t: "Specialty Finishes", d: "Foil, emboss, die-cut, spot-UV and soft-touch that get noticed.", i: "sparkles", a: "yl", tag: null },
    { t: "Photo & Video", d: "Product, brand and social content — specialists deployed wherever your brand needs them.", i: "camera", a: "nv", tag: "The Agency" },
    { t: "Web & Marketing", d: "On-brand sites and always-on performance campaigns.", i: "code", a: "cy", tag: null },
    { t: "Branding & Design", d: "Logos, brand systems and campaign creative with craft.", i: "pen-tool", a: "gd", tag: null },
  ];
  const caps = [
    ["printer", "Offset · Digital · Large format", "Four-colour CMYK, every run"],
    ["sparkles", "Specialty finishing", "Foil, emboss, die-cut, spot-UV"],
    ["camera", "Creative agency", "Photo, video, social & web"],
    ["layers", "One-stop shop", "Prepress to finishing, one roof"],
  ];

  return `
  <!-- HERO — live 4-colour registration -->
  <section class="hero" id="hero">
    <div class="hero-sticky">
      <div class="hero-halftone" aria-hidden="true"></div>
      <img class="hero-seal" src="assets/logo-seal-white.png" alt="" aria-hidden="true" />
      <div class="hero-content">
        <span class="eyebrow on-dark">Printing · Branding · Digital · Westlands, Nairobi</span>
        <div class="hero-type">
          <span class="hero-ghost gc" aria-hidden="true">Need to print it right?<br/>Think Print Knight.</span>
          <span class="hero-ghost gm" aria-hidden="true">Need to print it right?<br/>Think Print Knight.</span>
          <span class="hero-ghost gy" aria-hidden="true">Need to print it right?<br/>Think Print Knight.</span>
          <h1>Need to print it <span class="hl">right?</span><br/>Think Print Knight.</h1>
        </div>
        <p class="hero-sub">From a single business card to a wrapped fleet — offset, digital and large-format printing, plus a full creative agency. Configure, proof and pay online.</p>
        <div class="hero-cta">
          <a class="btn btn-gold btn-lg magnetic" href="#/products" data-cursor>${ic("scan-line")} Start an Order</a>
          <a class="btn btn-ghost on-dark btn-lg" href="#/services" data-cursor>Explore Services ${ic("arrow-right")}</a>
        </div>
        <div class="hero-reg" aria-hidden="true">${ic("plus")}<span>C M Y K — pulling into register</span></div>
      </div>
      <div class="hero-scroll"><span>Scroll</span><span class="mouse"></span></div>
    </div>
  </section>

  <!-- CAPABILITIES -->
  <section class="sect-sm" style="background:var(--surface)">
    <div class="wrap">
      <div class="caps">
        ${caps.map(([i, t, s], ix) => `<div class="cap reveal" data-d="${ix}"><span class="cico">${ic(i)}</span><div><b>${t}</b><span>${s}</span></div></div>`).join("")}
      </div>
    </div>
  </section>

  <!-- SERVICES -->
  <section class="sect">
    <div class="wrap">
      <div class="sect-head center reveal">
        <span class="eyebrow">What we do</span>
        <h2 class="h1">Two crafts, one team.</h2>
        <p class="lead">The Press and The Agency under one roof — so your brand looks the same on a billboard, a business card and a feed.</p>
      </div>
      <div class="svc-grid">
        ${svc.map((s, i) => `
          <div class="card svc ${s.a} card-i tilt reveal" data-d="${i % 3}" data-action="go" data-to="#/services" data-cursor>
            ${s.tag ? `<span class="tag badge ${s.a === "yl" ? "yl" : s.a === "mg" ? "mg" : s.a === "cy" ? "cy" : "nv"}">${s.tag}</span>` : ""}
            <div class="lift"><div class="ico">${ic(s.i)}</div>
            <h3>${s.t}</h3><p>${s.d}</p>
            <span class="go">Learn more ${ic("arrow-right")}</span></div>
          </div>`).join("")}
      </div>
    </div>
  </section>

  <!-- CONFIGURATOR PROMO (spatial split) -->
  <section class="sect" style="background:var(--surface)">
    <div class="wrap">
      <div class="split">
        <div class="reveal">
          <span class="eyebrow cy">Order online</span>
          <h2 class="h1">Build your print job. See the price as you go.</h2>
          <p class="lead" style="margin-top:18px">Pick the stock, finish, quantity and turnaround — our configurator prices it live. Upload artwork, request a proof, and check out by M-Pesa, card or on account.</p>
          <div class="feature-list">
            ${[["scan-line", "Live configurator", "Stock, finish, size, sides, colour & turnaround"], ["receipt", "Transparent pricing", "Quantity breaks and VAT shown up front"], ["shield-check", "Built for big clients", "PO numbers, KRA PIN, NDAs & dedicated managers"]].map(([i, t, d]) =>
                `<div class="fi"><span class="dot">${ic(i)}</span><div><b>${t}</b><span>${d}</span></div></div>`).join("")}
          </div>
          <div style="margin-top:30px;display:flex;gap:12px;flex-wrap:wrap">
            <a class="btn btn-primary magnetic" href="#/products" data-cursor>Configure a Job ${ic("arrow-right")}</a>
            <a class="btn btn-ghost" href="#/track" data-cursor>Track an Order</a>
          </div>
        </div>
        <div class="reveal" data-d="2">
          ${miniConfiguratorPreview()}
        </div>
      </div>
    </div>
  </section>

  <!-- FEATURED PRODUCTS -->
  <section class="sect">
    <div class="wrap">
      <div class="sect-head center reveal">
        <span class="eyebrow mg">Popular right now</span>
        <h2 class="h1">Ready to configure.</h2>
      </div>
      <div class="prod-grid">
        ${featured.map((p, i) => productCard(p, i % 3)).join("")}
      </div>
      <div class="center" style="margin-top:40px"><a class="btn btn-ghost btn-lg" href="#/products" data-cursor>See all products ${ic("arrow-right")}</a></div>
    </div>
  </section>

  <!-- AGENCY CTA -->
  <section class="sect" style="background:linear-gradient(135deg,var(--navy-900),var(--navy-700));color:#fff;overflow:hidden;position:relative">
    <div class="wrap" style="position:relative;z-index:1">
      <div class="split">
        <div class="reveal">
          <span class="eyebrow on-dark">The Agency · Media Studio</span>
          <h2 class="h1" style="color:#fff">Big-time brands need more than ink.</h2>
          <p class="lead" style="color:#b9c6d2;margin-top:18px">Photography, video, social, web and marketing — book our media studio and we'll bring the same craft to your screens that we bring to the press.</p>
          <a class="btn btn-gold btn-lg magnetic" href="#/media" style="margin-top:26px" data-cursor>${ic("camera")} Book the Studio</a>
        </div>
        <div class="reveal" data-d="2" style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
          ${AGENCY.slice(0, 4).map(a => `
            <div class="card tilt" style="padding:22px;background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.12)" data-cursor>
              <div class="lift"><div class="ico ${a.accent}" style="width:46px;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#fff;margin-bottom:14px;background:rgba(255,255,255,.1)">${ic(a.icon)}</div>
              <b style="color:#fff;font-size:16px;display:block">${a.name}</b>
              <span style="color:#9fb0bd;font-size:13.5px">${a.blurb}</span></div>
            </div>`).join("")}
        </div>
      </div>
    </div>
  </section>

  <!-- FINAL CTA -->
  <section class="sect-sm">
    <div class="wrap">
      <div class="card reveal" style="background:var(--navy-800);color:#fff;padding:48px;display:flex;align-items:center;justify-content:space-between;gap:30px;flex-wrap:wrap;border:none">
        <div><h2 class="h2" style="color:#fff">Ready to go to press?</h2>
        <p style="color:#b9c6d2;margin-top:8px;font-size:17px">Upload your artwork — we'll send a digital proof before anything runs.</p></div>
        <a class="btn btn-gold btn-lg magnetic" href="#/products" data-cursor>Start Your Order ${ic("arrow-right")}</a>
      </div>
    </div>
  </section>`;
}

function miniConfiguratorPreview() {
  return `
  <div class="card" style="padding:24px;box-shadow:var(--e3)">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px">
      <div><div class="cat" style="font-family:var(--f-cond);text-transform:uppercase;letter-spacing:.12em;font-size:11px;color:var(--text-3)">Company Stationery</div>
      <h3 class="h3">Business Cards</h3></div>
      <span class="badge gd">Live demo</span>
    </div>
    <div style="display:flex;flex-direction:column;gap:14px">
      <div><div class="gl" style="font-family:var(--f-cond);text-transform:uppercase;letter-spacing:.1em;font-size:11px;color:var(--text-2);margin-bottom:7px">Stock</div>
        <div class="opt-row"><span class="opt">Matt 350</span><span class="opt on">Soft-touch 400 <span class="sub">premium</span></span><span class="opt">Cotton</span></div></div>
      <div><div class="gl" style="font-family:var(--f-cond);text-transform:uppercase;letter-spacing:.1em;font-size:11px;color:var(--text-2);margin-bottom:7px">Quantity</div>
        <div class="opt-row"><span class="opt">250</span><span class="opt on">500 <span class="sub">−5%</span></span><span class="opt">1000 <span class="sub">−10%</span></span></div></div>
    </div>
    <div style="display:flex;align-items:flex-end;justify-content:space-between;margin-top:22px;padding-top:18px;border-top:1px solid var(--line)">
      <div><div style="font-size:12px;color:var(--text-3)">Estimated total</div><div class="price-big" style="font-size:34px">KSh 7,742</div></div>
      <a class="btn btn-primary" href="#/configure/bcards" data-cursor>Configure ${ic("arrow-right")}</a>
    </div>
  </div>`;
}

/* ---------------------------------------------------------- *
 *  PAGE — SERVICES
 * ---------------------------------------------------------- */
function pageServices() {
  const press = [
    ["Offset Printing", "printer", "Sheet-fed offset for high-volume runs — brochures, books, packaging.", ["Up to 70×100cm", "Pantone matching", "From 500 units"]],
    ["Digital Printing", "layers", "Short-run, on-demand and variable-data. Fast and flexible.", ["No minimums", "Same-day proofs", "Personalisation"]],
    ["Large Format", "flag", "Banners, posters, signage, vehicle wraps and exhibition stands.", ["Up to 5m wide", "Indoor & outdoor", "Lamination"]],
    ["Specialty Finishing", "sparkles", "Foil, emboss, deboss, die-cut, spot-UV and soft-touch.", ["Metallic foils", "Custom dies", "Soft-touch"]],
  ];
  return `
  <section style="background:linear-gradient(135deg,var(--navy-900),var(--navy-700));color:#fff" class="sect">
    <div class="wrap-narrow center">
      <span class="eyebrow on-dark reveal">Services</span>
      <h1 class="h-display reveal" data-d="1" style="color:#fff;margin-top:14px">Everything, under one roof.</h1>
      <p class="lead reveal" data-d="2" style="color:#b9c6d2;margin:20px auto 0;max-width:600px">Two divisions, one standard of craft. The Press puts ink on paper; The Agency puts your brand on every screen.</p>
    </div>
  </section>

  <section class="sect">
    <div class="wrap">
      <div class="sect-head left reveal"><span class="eyebrow cy">${ic("printer")} The Press</span><h2 class="h1" style="margin-top:10px">Print, done with craft.</h2></div>
      <div class="svc-grid">
        ${press.map(([t, i, d, specs], ix) => `
          <div class="card svc cy card-i tilt reveal" data-d="${ix % 3}" data-action="go" data-to="#/products" data-cursor>
            <div class="lift"><div class="ico">${ic(i)}</div><h3>${t}</h3><p>${d}</p>
            <div class="tag-strip" style="margin-top:14px">${specs.map(s => `<span class="badge nu">${esc(s)}</span>`).join("")}</div>
            <span class="go">Configure a job ${ic("arrow-right")}</span></div>
          </div>`).join("")}
      </div>
    </div>
  </section>

  <section class="sect" style="background:var(--surface)">
    <div class="wrap">
      <div class="sect-head left reveal"><span class="eyebrow mg">${ic("camera")} The Agency</span><h2 class="h1" style="margin-top:10px">Your brand, everywhere it lives.</h2></div>
      <div class="svc-grid">
        ${AGENCY.map((a, ix) => `
          <div class="card svc ${a.accent} card-i tilt reveal" data-d="${ix % 3}" data-action="go" data-to="#/media" data-cursor>
            <div class="lift"><div class="ico">${ic(a.icon)}</div><h3>${a.name}</h3><p>${a.blurb}</p>
            <span class="go">Book the studio ${ic("arrow-right")}</span></div>
          </div>`).join("")}
      </div>
      <div class="center" style="margin-top:44px"><a class="btn btn-primary btn-lg magnetic" href="#/products" data-cursor>Start a Print Order ${ic("arrow-right")}</a>
      <a class="btn btn-ghost btn-lg" href="#/media" style="margin-left:12px" data-cursor>Book Media Studio</a></div>
    </div>
  </section>`;
}

/* ---------------------------------------------------------- *
 *  PAGE — PRODUCTS
 * ---------------------------------------------------------- */
function productCard(p, d) {
  const from = priceItem(initCfg(p.id), p).total;
  return `
  <div class="card prod ${p.accent} card-i tilt reveal" data-d="${d || 0}" data-action="go" data-to="#/configure/${p.id}" data-cursor>
    <div class="media">${p.image ? `<img class="pimg" src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" /><button class="img-expand" data-action="view-image" data-pid="${p.id}" data-name="${esc(p.name)}" data-src="${esc(p.image)}" data-cursor aria-label="View full image">${ic("maximize-2")}</button>` : `<span class="ico lift">${ic(p.icon)}</span>`}</div>
    <div class="body">
      <span class="cat">${esc(p.cat)}</span>
      <h3>${esc(p.name)}</h3>
      <p class="blurb">${esc(p.blurb)}</p>
      <div class="foot">
        <span class="from">from <b>${money(from)}</b></span>
        <span class="btn btn-ghost btn-sm">Configure ${ic("arrow-right")}</span>
      </div>
    </div>
  </div>`;
}
function pageProducts() {
  const cats = ["All", ...Array.from(new Set(S.products.map(p => p.cat)))];
  const chips = cats.map(c => `<button class="chip ${state.cat === c ? "on" : ""}" data-action="set-cat" data-cat="${esc(c)}" data-cursor>${esc(c)}</button>`).join("");
  return `
  <section class="sect-sm" style="background:var(--surface);padding-top:60px">
    <div class="wrap">
      <div class="sect-head center" style="margin-bottom:30px">
        <span class="eyebrow">Our products</span>
        <h1 class="h-display">If it can be printed,<br/>we print it.</h1>
        <p class="lead" style="margin-top:14px">Pick a product to open the configurator — set your specs and see the price live.</p>
      </div>
      <div class="prod-toolbar">
        <div class="search">${ic("search")}<input type="text" id="prod-search" placeholder="Search products — cards, banners, apparel…" value="${esc(state.search)}" data-field="search" autocomplete="off" /></div>
      </div>
      <div class="chips" style="margin-bottom:30px">${chips}</div>
      <div class="prod-grid" id="prod-grid">${productListHTML()}</div>
    </div>
  </section>`;
}
function productListHTML() {
  const q = state.search.trim().toLowerCase();
  let list = S.products.filter(p => state.cat === "All" || p.cat === state.cat);
  if (q) list = list.filter(p => (p.name + " " + p.cat + " " + p.blurb).toLowerCase().includes(q));
  if (!list.length) return `<div class="empty" style="grid-column:1/-1"><div class="ei">${ic("search")}</div><h3 class="h3">No products match</h3><p>Try another search or category.</p></div>`;
  return list.map((p, i) => productCard(p, i % 3)).join("");
}

/* ---------------------------------------------------------- *
 *  PAGE — CONFIGURATOR
 * ---------------------------------------------------------- */
function initCfg(productId) {
  const p = productById(productId);
  return { productId, qty: p ? p.minQty : 1, sizeIx: 0, stockIx: 0, finishIx: 0, colorIx: 0,
    sides: "single", turn: "standard", proof: "digital",
    pantone: "", instructions: "", artworkFiles: [], nda: false, am: false };
}
function fmtBytes(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
function optGroup(label, key, options, selIx, req) {
  if (!options || options.length <= 1) return "";
  return `<div class="opt-group">
    <label class="gl">${esc(label)}${req ? '<span class="req">*</span>' : ""}</label>
    <div class="opt-row">
      ${options.map((o, i) => `<button class="opt ${selIx === i ? "on" : ""}" data-action="cfg-opt" data-key="${key}" data-ix="${i}" data-cursor>
        ${esc(o.name)}${o.sub ? `<span class="sub">${esc(o.sub)}</span>` : ""}${o.mult && o.mult !== 1 ? `<span class="pls">×${o.mult}</span>` : ""}
      </button>`).join("")}
    </div></div>`;
}
function pageConfigure(id) {
  const p = productById(id);
  if (!p) return pageNotFound();
  const c = state.cfg;
  return `
  <section class="sect-sm" style="padding-top:40px">
    <div class="wrap">
      <a class="btn-link" data-action="go" data-to="#/products" data-cursor style="margin-bottom:18px">${ic("arrow-left")} All products</a>
      <div class="sect-head left" style="margin-bottom:30px">
        <span class="eyebrow">${esc(p.cat)}</span>
        <h1 class="h1" style="margin-top:8px">${esc(p.name)}</h1>
        <p class="lead" style="margin-top:10px;max-width:560px">${esc(p.blurb)}</p>
      </div>
      ${p.image ? `<button class="cfg-hero reveal" data-action="view-image" data-pid="${p.id}" data-name="${esc(p.name)}" data-src="${esc(p.image)}" data-cursor aria-label="View full image"><img src="${esc(p.image)}" alt="${esc(p.name)}" /><span class="img-expand"><span class="ie-label">${ic("maximize-2")} View full</span></span></button>` : ""}
      <div class="cfg">
        <div class="cfg-main">
          <!-- quantity -->
          <div class="opt-group">
            <label class="gl">Quantity <span class="req">*</span></label>
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:12px">
              <div class="stepper">
                <button data-action="qty" data-dir="-1" data-cursor>${ic("minus")}</button>
                <input type="number" id="qty-input" value="${c.qty}" min="${p.minQty}" step="${p.step}" data-field="qty" />
                <button data-action="qty" data-dir="1" data-cursor>${ic("plus")}</button>
              </div>
              <div class="qty-presets">
                ${(p.qtyPresets || []).map(q => `<button class="chip ${c.qty === q ? "on" : ""}" data-action="qty-set" data-q="${q}" data-cursor>${q.toLocaleString()}</button>`).join("")}
              </div>
            </div>
            <div class="hint" style="margin-top:8px">Minimum ${p.minQty.toLocaleString()} ${esc(p.unit)} · quantity breaks at 500 (−5%), 1,000 (−10%), 5,000 (−15%).</div>
          </div>
          ${optGroup("Size / Format", "sizeIx", p.sizes, c.sizeIx)}
          ${optGroup("Stock / Material", "stockIx", p.stocks, c.stockIx, true)}
          ${optGroup("Finish", "finishIx", p.finishes, c.finishIx)}
          ${optGroup("Colour", "colorIx", p.colors, c.colorIx)}
          ${p.sides ? `<div class="opt-group"><label class="gl">Printed sides</label><div class="opt-row">
            <button class="opt ${c.sides === "single" ? "on" : ""}" data-action="cfg-sides" data-v="single" data-cursor>Single-sided</button>
            <button class="opt ${c.sides === "double" ? "on" : ""}" data-action="cfg-sides" data-v="double" data-cursor>Double-sided <span class="pls">×1.7</span></button>
          </div></div>` : ""}

          <!-- turnaround -->
          <div class="opt-group"><label class="gl">Turnaround <span class="req">*</span></label>
            <div class="opt-row">
              ${TURN.map(t => `<button class="tile ${c.turn === t.id ? "on" : ""}" data-action="cfg-turn" data-v="${t.id}" data-cursor>
                <div class="tt">${t.name}</div><div class="td">${t.desc}</div>
                <div class="tp">${t.mult === 1 ? "Included" : "+" + Math.round((t.mult - 1) * 100) + "%"}</div></button>`).join("")}
            </div></div>

          <!-- proof -->
          <div class="opt-group"><label class="gl">Proof</label>
            <div class="opt-row">
              ${PROOF.map(x => `<button class="tile ${c.proof === x.id ? "on" : ""}" data-action="cfg-proof" data-v="${x.id}" data-cursor>
                <div class="tt">${x.name}</div><div class="td">${x.sub}</div>
                <div class="tp">${x.add ? "+" + money(x.add) : "Free"}</div></button>`).join("")}
            </div></div>

          <!-- artwork -->
          <div class="opt-group"><label class="gl">Artwork ${ic("upload-cloud")}</label>
            ${(c.artworkFiles || []).length ? `<div class="file-list">${c.artworkFiles.map(f => `
              <div class="file-row"><span class="fi">${ic("file-check")}</span><div class="fn"><b>${esc(f.name)}</b><span>${fmtBytes(f.size)} · uploaded</span></div>
              <button class="file-x" data-action="rm-file" data-id="${f.id}" data-cursor aria-label="Remove">${ic("x")}</button></div>`).join("")}</div>` : ""}
            <div class="dropzone ${(c.artworkFiles || []).length ? "has" : ""}" id="dropzone" data-action="pick-file" data-cursor>
              <span id="dz-idle">${ic("upload-cloud")}<p style="margin-top:8px">${(c.artworkFiles || []).length ? "Add another file" : "Click or drop your artwork here"} — PDF, AI, EPS, PNG, JPG, PSD, ZIP (max 25MB)</p></span>
              <span id="dz-busy" style="display:none"><span class="spin" style="margin:0 auto 8px"></span><p style="margin:0">Uploading…</p></span>
            </div>
            <input type="file" id="file-input" style="display:none" accept=".pdf,.ai,.png,.jpg,.jpeg,.eps,.svg,.psd,.tif,.tiff,.zip" multiple />
            <div class="hint">Files are stored securely and attached to your order for our team. No artwork yet? Add specs below and we'll set it up — we proof before printing.</div>
          </div>

          <!-- big-client brand spec -->
          <div class="card card-pad" style="background:var(--surface-2)">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">${ic("shield-check")}<h3 class="h3">Brand &amp; spec sheet</h3><span class="badge gd">For corporate clients</span></div>
            <div class="field" style="margin-bottom:16px">
              <label class="gl">Pantone / brand colours</label>
              <input type="text" placeholder="e.g. PMS 281 C, PMS 871 C (gold)" value="${esc(c.pantone)}" data-field="pantone" />
            </div>
            <div class="field" style="margin-bottom:16px">
              <label class="gl">Special instructions</label>
              <textarea placeholder="Bleed, exact dimensions, packing, delivery splits across branches…" data-field="instructions">${esc(c.instructions)}</textarea>
            </div>
            <div class="grid2">
              <div class="toggle ${c.nda ? "on" : ""}" data-action="cfg-flag" data-flag="nda" data-cursor><span class="sw"></span><div><b>Confidential / NDA</b><span>Handle under non-disclosure</span></div></div>
              <div class="toggle ${c.am ? "on" : ""}" data-action="cfg-flag" data-flag="am" data-cursor><span class="sw"></span><div><b>Dedicated account manager</b><span>One point of contact</span></div></div>
            </div>
          </div>
        </div>

        <!-- price panel -->
        <aside class="cfg-side">
          <div id="price-panel">${pricePanel(p)}</div>
        </aside>
      </div>
    </div>
  </section>`;
}
function pricePanel(p) {
  const c = state.cfg, b = priceItem(c, p);
  const turn = TURN.find(t => t.id === c.turn);
  const specs = [];
  if (p.sizes.length > 1) specs.push(p.sizes[c.sizeIx].name);
  specs.push(p.stocks[c.stockIx].name);
  if (p.finishes.length > 1 && p.finishes[c.finishIx].name !== "None") specs.push(p.finishes[c.finishIx].name);
  if (p.colors.length > 1) specs.push(p.colors[c.colorIx].name);
  if (p.sides) specs.push(c.sides === "double" ? "Double-sided" : "Single-sided");
  return `
  <div class="price-card">
    <h4>Estimated total</h4>
    <div class="price-big">${money(b.total)} <small>ex VAT</small></div>
    <div class="price-unit">${money(b.total / c.qty)} per ${p.unit.replace(/s$/, "")} · ${c.qty.toLocaleString()} ${esc(p.unit)} · ready in ${leadDays(p, c.turn) === 0 ? "today" : leadDays(p, c.turn) + " day(s)"}</div>
    <div class="spec-pills">${specs.map(s => `<span class="sp">${esc(s)}</span>`).join("")}</div>
    <div class="price-rows">
      <div class="r"><span>${c.qty.toLocaleString()} ${esc(p.unit)} × ${money(b.unit)}</span><b>${money(b.goods)}</b></div>
      ${b.setup ? `<div class="r"><span>Setup &amp; plates</span><b>${money(b.setup)}</b></div>` : ""}
      ${b.discPct ? `<div class="r disc"><span>Quantity break (−${b.discPct}%)</span><b>−${money(b.discAmt)}</b></div>` : ""}
      ${b.turnAdd ? `<div class="r"><span>${turn.name} turnaround</span><b>+${money(b.turnAdd)}</b></div>` : ""}
      ${b.proofAdd ? `<div class="r"><span>Hard-copy proof</span><b>+${money(b.proofAdd)}</b></div>` : ""}
      <div class="sep"></div>
      <div class="r total"><span>Subtotal</span><b>${money(b.total)}</b></div>
    </div>
    <button class="btn btn-primary btn-block magnetic" data-action="add-cart" data-cursor>${ic("shopping-cart")} Add to Cart</button>
    <button class="btn btn-ghost btn-block" data-action="buy-now" style="margin-top:10px" data-cursor>Add &amp; Checkout ${ic("arrow-right")}</button>
    <div class="note" style="margin-top:14px;justify-content:center">${ic("info")} VAT &amp; delivery calculated at checkout</div>
  </div>`;
}
function updatePricePanel() {
  const p = productById(state.cfg.productId);
  const node = $("#price-panel");
  if (node && p) { node.innerHTML = pricePanel(p); refreshIcons(); initEffects(); }
}
function readAsDataURL(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }
async function uploadArtwork(files) {
  const dz = $("#dropzone"), idle = $("#dz-idle"), busy = $("#dz-busy");
  if (idle && busy) { idle.style.display = "none"; busy.style.display = ""; }
  if (dz) dz.style.pointerEvents = "none";
  let ok = 0;
  for (const file of files) {
    if (file.size > 25 * 1048576) { toast(file.name + " is over 25MB", "err"); continue; }
    try {
      const data = await readAsDataURL(file);
      const rec = await api("/api/upload", { method: "POST", body: { name: file.name, type: file.type, data } });
      state.cfg.artworkFiles.push(rec); ok++;
    } catch (e) { toast(e.message ? file.name + ": " + e.message : "Upload failed", "err"); }
  }
  if (ok) toast(ok + " file" + (ok > 1 ? "s" : "") + " uploaded", "ok");
  render();
}
async function downloadFile(id, name) {
  try {
    const res = await fetch("/api/files/" + id, { headers: token() ? { Authorization: "Bearer " + token() } : {} });
    if (!res.ok) throw new Error("denied");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = name || "artwork";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (e) { toast("Download failed — sign in again?", "err"); }
}
async function uploadProductImage(file) {
  if (!/\.(png|jpe?g|svg|webp|gif)$/i.test(file.name)) { toast("Use a PNG, JPG, SVG, WEBP or GIF image", "err"); return; }
  if (file.size > 8 * 1048576) { toast(file.name + " is over 8MB", "err"); return; }
  toast("Uploading image…", "info");
  try {
    const data = await readAsDataURL(file);
    const rec = await api("/api/product-image", { method: "POST", body: { name: file.name, type: file.type, data } });
    state.prodImg = rec.url; updateProdImgPreview(); toast("Image uploaded", "ok");
  } catch (e) { toast(e.message || "Image upload failed", "err"); }
}

/* ---------------------------------------------------------- *
 *  CART
 * ---------------------------------------------------------- */
function cartItemFromCfg() {
  const p = productById(state.cfg.productId), c = state.cfg, b = priceItem(c, p);
  const specs = [];
  if (p.sizes.length > 1) specs.push(p.sizes[c.sizeIx].name);
  specs.push(p.stocks[c.stockIx].name);
  if (p.finishes.length > 1) specs.push(p.finishes[c.finishIx].name);
  if (p.colors.length > 1) specs.push(p.colors[c.colorIx].name);
  if (p.sides) specs.push(c.sides === "double" ? "Double-sided" : "Single-sided");
  specs.push((TURN.find(t => t.id === c.turn) || {}).name + " turnaround");
  return {
    uid: "ci" + Math.random().toString(36).slice(2, 8),
    productId: p.id, name: p.name, accent: p.accent, icon: p.icon, cat: p.cat, unit: p.unit,
    qty: c.qty, unitPrice: b.unit, total: b.total, lead: leadDays(p, c.turn),
    specs: specs.filter(Boolean), specsText: specs.filter(Boolean).join(" · "),
    pantone: c.pantone, instructions: c.instructions, artworkFiles: (c.artworkFiles || []).slice(), nda: c.nda, am: c.am,
    proof: (PROOF.find(x => x.id === c.proof) || {}).name,
    opts: { sizeIx: c.sizeIx, stockIx: c.stockIx, finishIx: c.finishIx, colorIx: c.colorIx, sides: c.sides, turn: c.turn, proof: c.proof },
  };
}
function addToCart() {
  cart.push(cartItemFromCfg()); saveCart();
  $("#site-header").innerHTML = headerHTML(parseRoute()); refreshIcons(); initEffects();
}

/* ---------------------------------------------------------- *
 *  PAGE — CART
 * ---------------------------------------------------------- */
function pageCart() {
  if (!cart.length) return emptyState("shopping-cart", "Your cart is empty", "Configure a print job and it'll show up here.", "Browse Products", "#/products");
  const offer = state.pendingOffer;
  const t = computeTotals(cart, offer, 0);
  const accentBg = { nv: "linear-gradient(135deg,#1d4366,#0c2132)", cy: "linear-gradient(135deg,#16b6f0,#0083b8)", mg: "linear-gradient(135deg,#ff3fae,#b00069)", yl: "linear-gradient(135deg,#ffd000,#d8b400)", gd: "linear-gradient(135deg,var(--gold-soft),var(--gold))" };
  return `
  <section class="sect-sm" style="padding-top:50px">
    <div class="wrap">
      <h1 class="h1" style="margin-bottom:8px">Your cart</h1>
      <p class="muted" style="margin-bottom:30px">${cart.length} job${cart.length > 1 ? "s" : ""} configured · ready when you are.</p>
      <div class="layout-2">
        <div class="card">
          ${cart.map(it => `
            <div class="cart-item">
              <div class="cart-thumb" style="background:${accentBg[it.accent] || accentBg.nv}">${ic(it.icon)}</div>
              <div>
                <h4>${esc(it.name)}</h4>
                <div class="specs">${esc(it.qty.toLocaleString())} ${esc(it.unit)} · ${esc(it.specsText)}</div>
                <div class="specs">${(it.artworkFiles || []).length ? ic("paperclip") + " " + it.artworkFiles.length + " file(s) · " : ""}${it.nda ? "NDA · " : ""}${it.am ? "Dedicated manager · " : ""}${esc(it.proof || "")}</div>
                <button class="btn-link rm" data-action="cart-remove" data-uid="${it.uid}" data-cursor style="color:var(--error);font-size:13px;margin-top:8px">${ic("trash-2")} Remove</button>
              </div>
              <div class="price">${money(it.total)}</div>
            </div>`).join("")}
        </div>
        <div class="card summary">
          <h3>Order summary</h3>
          <div class="promo">
            <input type="text" id="promo" placeholder="Promo code" value="${offer ? esc(offer.code) : ""}" />
            <button class="btn btn-ghost btn-sm" data-action="apply-promo" data-cursor>Apply</button>
          </div>
          ${offer ? `<div class="pill-info" style="margin-bottom:${offer.corporate ? "8px" : "12px"}">${ic("badge-percent")} ${esc(offer.code)} — ${offer.pct}% off applied</div>` : ""}
          ${offer && offer.corporate ? `<div class="note" style="margin-bottom:12px">${ic("info")} Corporate offer — choose “Pay on account” at checkout to apply.</div>` : ""}
          <div class="sum-row"><span>Subtotal</span><b>${money(t.subtotal)}</b></div>
          ${offer ? `<div class="sum-row" style="color:var(--success)"><span>Discount (${offer.pct}%)</span><b style="color:var(--success)">−${money(t.discount)}</b></div>` : ""}
          <div class="sum-row"><span>VAT (16%)</span><b>${money(t.vat)}</b></div>
          <div class="sum-row"><span>Delivery</span><b>at checkout</b></div>
          <div class="sum-row total"><span>Total</span><b>${money(t.total)}</b></div>
          <a class="btn btn-primary btn-block magnetic" href="#/checkout" style="margin-top:18px" data-cursor>Checkout ${ic("arrow-right")}</a>
          <a class="btn btn-quiet btn-block" href="#/products" style="margin-top:8px" data-cursor>Add another job</a>
          <div class="note" style="margin-top:14px;justify-content:center">${ic("shield-check")} Free digital proof before printing</div>
        </div>
      </div>
    </div>
  </section>`;
}

/* ---------------------------------------------------------- *
 *  PAGE — CHECKOUT
 * ---------------------------------------------------------- */
function initCheckout() {
  return { company: "", contact: "", email: "", phone: "", pin: "", po: "",
    delivery: "pickup", address: "", payment: "mpesa", mpesaPhone: "" };
}
function pageCheckout() {
  if (!cart.length) return emptyState("shopping-cart", "Nothing to check out", "Your cart is empty.", "Browse Products", "#/products");
  if (!state.checkout) state.checkout = initCheckout();
  const co = state.checkout;
  const offer = state.pendingOffer;
  const offerOK = offerEligible(offer, co.payment);
  const delivery = DELIVERY.find(d => d.id === co.delivery) || DELIVERY[0];
  const t = computeTotals(cart, offerOK ? offer : null, delivery.fee);
  return `
  <section class="sect-sm" style="padding-top:50px">
    <div class="wrap">
      <a class="btn-link" href="#/cart" data-cursor style="margin-bottom:14px">${ic("arrow-left")} Back to cart</a>
      <h1 class="h1" style="margin-bottom:24px">Checkout</h1>
      <div class="steps">
        <div class="st done"><span class="num">${ic("check")}</span><span class="lb">Configure</span></div>
        <div class="st cur"><span class="num">2</span><span class="lb">Details &amp; Pay</span></div>
        <div class="st"><span class="num">3</span><span class="lb">Confirmed</span></div>
      </div>
      <div class="layout-2">
        <div style="display:flex;flex-direction:column;gap:24px">
          <!-- company -->
          <div class="card card-pad">
            <h3 class="h3" style="margin-bottom:16px">${ic("building-2")} Company &amp; contact</h3>
            <div class="grid2" style="margin-bottom:16px">
              <div class="field"><label class="gl">Company / organisation <span class="req" style="color:var(--magenta)">*</span></label><input type="text" data-field="co.company" value="${esc(co.company)}" placeholder="Acme Holdings Ltd" /></div>
              <div class="field"><label class="gl">Contact person <span class="req" style="color:var(--magenta)">*</span></label><input type="text" data-field="co.contact" value="${esc(co.contact)}" placeholder="Jane Mwangi" /></div>
            </div>
            <div class="grid2" style="margin-bottom:16px">
              <div class="field"><label class="gl">Email <span class="req" style="color:var(--magenta)">*</span></label><input type="email" data-field="co.email" value="${esc(co.email)}" placeholder="jane@acme.co.ke" /></div>
              <div class="field"><label class="gl">Phone <span class="req" style="color:var(--magenta)">*</span></label><input type="tel" data-field="co.phone" value="${esc(co.phone)}" placeholder="+254 7XX XXX XXX" /></div>
            </div>
            <div class="grid2">
              <div class="field"><label class="gl">KRA PIN (for VAT invoice)</label><input type="text" data-field="co.pin" value="${esc(co.pin)}" placeholder="P051XXXXXXX" /></div>
              <div class="field"><label class="gl">PO / LPO number</label><input type="text" data-field="co.po" value="${esc(co.po)}" placeholder="Optional" /></div>
            </div>
          </div>
          <!-- delivery -->
          <div class="card card-pad">
            <h3 class="h3" style="margin-bottom:16px">${ic("truck")} Delivery</h3>
            <div style="display:flex;flex-direction:column;gap:10px">
              ${DELIVERY.map(d => `<div class="pay-opt ${co.delivery === d.id ? "on" : ""}" data-action="set-delivery" data-v="${d.id}" data-cursor>
                <span class="pi" style="background:linear-gradient(135deg,#1d4366,#0c2132)">${ic(d.id === "pickup" ? "map-pin" : "truck")}</span>
                <div><b>${d.name}</b><span>${d.sub}</span></div>
                <span style="margin-left:auto;font-family:var(--f-cond);font-size:18px;color:var(--navy-800)">${d.fee ? money(d.fee) : "Free"}</span>
              </div>`).join("")}
            </div>
            ${co.delivery !== "pickup" ? `<div class="field" style="margin-top:16px"><label class="gl">Delivery address <span class="req" style="color:var(--magenta)">*</span></label><textarea data-field="co.address" placeholder="Building, street, area, city">${esc(co.address)}</textarea></div>` : ""}
          </div>
          <!-- payment -->
          <div class="card card-pad">
            <h3 class="h3" style="margin-bottom:6px">${ic("wallet")} Payment</h3>
            <p class="muted" style="font-size:14px;margin-bottom:16px">Choose how you'd like to pay.</p>
            <div style="display:flex;flex-direction:column;gap:10px">
              <div class="pay-opt mpesa ${co.payment === "mpesa" ? "on" : ""}" data-action="set-pay" data-v="mpesa" data-cursor>
                <span class="pi">${ic("smartphone")}</span><div><b>M-Pesa</b><span>STK push to your phone</span></div><span class="rad"></span></div>
              <div class="pay-opt card ${co.payment === "card" ? "on" : ""}" data-action="set-pay" data-v="card" data-cursor>
                <span class="pi">${ic("credit-card")}</span><div><b>Card</b><span>Visa / Mastercard</span></div><span class="rad"></span></div>
              <div class="pay-opt account ${co.payment === "account" ? "on" : ""}" data-action="set-pay" data-v="account" data-cursor>
                <span class="pi">${ic("receipt")}</span><div><b>Pay on account — Net 30</b><span>Corporate invoicing against your PO</span></div><span class="rad"></span></div>
            </div>
            ${co.payment === "mpesa" ? `<div class="field" style="margin-top:16px"><label class="gl">M-Pesa phone number</label><input type="tel" data-field="co.mpesaPhone" value="${esc(co.mpesaPhone)}" placeholder="07XX XXX XXX" /></div>` : ""}
            ${co.payment === "account" ? `<div class="pill-info" style="margin-top:16px">${ic("info")} A pro-forma invoice will be emailed; production starts on PO confirmation.</div>` : ""}
            ${offer && offer.corporate && co.payment !== "account" ? `<div class="note" style="margin-top:14px">${ic("info")} ${esc(offer.code)} (${offer.pct}% off) is a corporate offer — select “Pay on account” above to apply it.</div>` : ""}
          </div>
        </div>
        <!-- summary -->
        <div class="card summary">
          <h3>Order summary</h3>
          <div style="display:flex;flex-direction:column;gap:10px;margin:10px 0 16px">
            ${cart.map(it => `<div style="display:flex;justify-content:space-between;font-size:14px"><span class="muted" style="max-width:200px">${esc(it.name)} <span class="muted-3">×${it.qty.toLocaleString()}</span></span><b style="font-family:var(--f-mono);font-weight:500">${money(it.total)}</b></div>`).join("")}
          </div>
          <div class="divider"></div>
          <div class="sum-row" style="margin-top:12px"><span>Subtotal</span><b>${money(t.subtotal)}</b></div>
          ${offer && offerOK ? `<div class="sum-row" style="color:var(--success)"><span>${esc(offer.code)} (−${offer.pct}%)</span><b style="color:var(--success)">−${money(t.discount)}</b></div>` : ""}
          ${offer && !offerOK ? `<div class="sum-row" style="color:var(--text-3)"><span>${esc(offer.code)} <span style="font-size:11px">corporate</span></span><b style="font-size:12px;font-weight:500">on-account only</b></div>` : ""}
          <div class="sum-row"><span>Delivery</span><b>${t.delivery ? money(t.delivery) : "Free"}</b></div>
          <div class="sum-row"><span>VAT (16%)</span><b>${money(t.vat)}</b></div>
          <div class="sum-row total"><span>Total</span><b>${money(t.total)}</b></div>
          <button class="btn btn-gold btn-block btn-lg magnetic" data-action="place-order" style="margin-top:18px" data-cursor>
            ${co.payment === "account" ? "Place Order" : "Pay " + money(t.total)} ${ic("arrow-right")}</button>
          <div class="note" style="margin-top:14px;justify-content:center">${ic("lock")} Secure checkout · sandbox demo — no real charge</div>
        </div>
      </div>
    </div>
  </section>`;
}
function restoreCheckoutInputs() {/* values rendered inline via value=; nothing else needed */}

function validateCheckout() {
  const co = state.checkout, miss = [];
  if (!co.company.trim()) miss.push("co.company");
  if (!co.contact.trim()) miss.push("co.contact");
  if (!co.email.trim() || !/^\S+@\S+\.\S+$/.test(co.email)) miss.push("co.email");
  if (!co.phone.trim()) miss.push("co.phone");
  if (co.delivery !== "pickup" && !co.address.trim()) miss.push("co.address");
  $$("[data-field^='co.']").forEach(el => el.classList.remove("bad"));
  miss.forEach(f => { const el = $(`[data-field='${f}']`); if (el) el.classList.add("bad"); });
  return miss;
}
async function placeOrder() {
  const miss = validateCheckout();
  if (miss.length) { toast("Please fill in the required fields", "err"); const f = $(`[data-field='${miss[0]}']`); if (f) f.focus(); return; }
  const co = state.checkout;
  const btn = $("[data-action='place-order']"); if (btn) { btn.setAttribute("disabled", ""); }
  // 1) create the order on the server (pending for gateway methods; recomputes all prices)
  const offer = state.pendingOffer;
  const payload = {
    items: cart.map(it => ({ productId: it.productId, qty: it.qty, opts: it.opts,
      pantone: it.pantone, instructions: it.instructions, nda: it.nda, am: it.am,
      artworkFiles: (it.artworkFiles || []).map(f => ({ id: f.id })) })),
    offerCode: offer ? offer.code : null, deliveryId: co.delivery,
    customer: { company: co.company, contact: co.contact, email: co.email, phone: co.phone, pin: co.pin, po: co.po, address: co.address },
    payment: { method: co.payment },
  };
  let order;
  try { order = await api("/api/orders", { method: "POST", body: payload }); }
  catch (e) { if (btn) btn.removeAttribute("disabled"); toast("Couldn't place order — is the server running?", "err"); return; }
  state.orderCache[order.id] = order; state.lastOrder = order.id; addMyOrder(order);
  cart = []; saveCart(); state.pendingOffer = null; state.checkout = null;
  // 2) take payment
  startPayment(order, co.mpesaPhone || co.phone);
}
function startPayment(order, phone) {
  if (order.payment.method === "account") { toast("Order " + order.id + " placed · pro-forma emailed", "ok"); return go("#/order/" + order.id); }
  if (order.payment.method === "mpesa") return mpesaModal(order, phone);
  if (order.payment.method === "card") return cardStart(order);
  go("#/order/" + order.id);
}
/* ---- M-Pesa ---- */
function mpesaModal(order, phone) {
  openModal(`
    <div class="modal-head"><h3>M-Pesa payment</h3><button class="modal-x" data-action="close-modal">${ic("x")}</button></div>
    <div class="modal-body mpesa-sim">
      <div class="mpesa-phone">${ic("smartphone")}</div>
      <h3 class="h3" id="mp-title">Pay ${money(order.totals.total)}</h3>
      <p class="muted" id="mp-sub" style="margin-top:8px">We'll send an STK push to <b>${esc(phone)}</b>. Enter your M-Pesa PIN on your phone to approve.</p>
      <div id="mp-action" style="margin-top:22px"><button class="btn btn-cyan btn-block" data-action="mpesa-push" data-id="${order.id}" data-phone="${esc(phone)}" data-cursor>${ic("smartphone")} Send STK Push</button></div>
      <p class="note" style="justify-content:center;margin-top:14px" id="mp-note">${ic("info")} Sandbox mode unless live M-Pesa keys are set</p>
    </div>`);
}
async function mpesaPush(orderId, phone) {
  $("#mp-action").innerHTML = `<div class="spin"></div>`;
  $("#mp-title").textContent = "Sending request…";
  let r;
  try { r = await api("/api/payments/mpesa/stk", { method: "POST", body: { orderId, phone } }); }
  catch (e) { $("#mp-title").textContent = "Couldn't reach M-Pesa"; $("#mp-sub").textContent = e.message || "Try again."; $("#mp-action").innerHTML = `<button class="btn btn-cyan btn-block" data-action="mpesa-push" data-id="${orderId}" data-phone="${esc(phone)}" data-cursor>Retry</button>`; refreshIcons(); return; }
  if (r.mode === "paid") { closeModal(); return go("#/order/" + orderId); }
  if (r.mode === "sim") {
    $("#mp-title").textContent = "Waiting for confirmation…";
    $("#mp-sub").innerHTML = "Sandbox — approving automatically.";
    try { await api("/api/payments/confirm", { method: "POST", body: { orderId } }); } catch (e) {}
    setTimeout(() => { closeModal(); go("#/order/" + orderId); }, 1800);
    return;
  }
  // live: STK sent — poll for the callback result
  $("#mp-title").textContent = "Check your phone";
  $("#mp-sub").innerHTML = "Enter your M-Pesa PIN to approve <b>" + money(state.orderCache[orderId] ? state.orderCache[orderId].totals.total : 0) + "</b>.";
  pollPayment(orderId, () => { closeModal(); go("#/order/" + orderId); }, (st) => {
    $("#mp-title").textContent = st === "failed" ? "Payment failed" : "Still waiting…";
    $("#mp-sub").textContent = st === "failed" ? "The request was cancelled or timed out." : "You can close this and complete payment from the order page.";
    $("#mp-action").innerHTML = `<button class="btn btn-ghost btn-block" data-action="close-modal" data-cursor>Close</button>`; refreshIcons();
  });
}
/* ---- Card (Pesapal hosted checkout) ---- */
async function cardStart(order) {
  openModal(`<div class="modal-head"><h3>Card payment</h3><button class="modal-x" data-action="close-modal">${ic("x")}</button></div>
    <div class="modal-body" id="cc-body"><div class="spin"></div><p class="center muted" style="margin-top:10px">Setting up secure checkout…</p></div>`);
  let r;
  try { r = await api("/api/payments/card/create", { method: "POST", body: { orderId: order.id } }); }
  catch (e) { $("#cc-body").innerHTML = `<p class="center">${esc(e.message || "Checkout failed")}</p><button class="btn btn-ghost btn-block" data-action="close-modal" style="margin-top:14px">Close</button>`; return; }
  if (r.mode === "paid") { closeModal(); return go("#/order/" + order.id); }
  if (r.mode === "live" && r.redirectUrl) { window.location.href = r.redirectUrl; return; }   // hand off to Pesapal
  cardSimForm(order); // sandbox
}
function cardSimForm(order) {
  $("#cc-body").innerHTML = `
    <div class="field" style="margin-bottom:14px"><label class="gl">Card number</label><input type="text" id="cc-num" placeholder="4242 4242 4242 4242" maxlength="19" /></div>
    <div class="grid2" style="margin-bottom:14px">
      <div class="field"><label class="gl">Expiry</label><input type="text" id="cc-exp" placeholder="MM/YY" maxlength="5" /></div>
      <div class="field"><label class="gl">CVC</label><input type="text" id="cc-cvc" placeholder="123" maxlength="4" /></div></div>
    <div class="field"><label class="gl">Name on card</label><input type="text" id="cc-name" placeholder="J. Mwangi" /></div>
    <div id="cc-action" style="margin-top:20px"><button class="btn btn-primary btn-block" data-action="card-pay" data-id="${order.id}" data-cursor>${ic("lock")} Pay ${money(order.totals.total)}</button></div>
    <p class="note" style="justify-content:center;margin-top:14px">${ic("info")} Sandbox — any value works. No real charge.</p>`;
  refreshIcons(); initEffects();
}
async function cardPay(orderId) {
  const num = ($("#cc-num").value || "").replace(/\s/g, "");
  if (num.length < 12) { toast("Enter a card number (e.g. 4242…)", "err"); return; }
  $("#cc-action").innerHTML = `<div class="spin"></div>`;
  try { await api("/api/payments/confirm", { method: "POST", body: { orderId } }); } catch (e) {}
  setTimeout(() => { closeModal(); go("#/order/" + orderId); }, 1400);
}
/* ---- status polling ---- */
function pollPayment(orderId, onPaid, onStop, tries) {
  tries = tries || 0;
  api("/api/payments/status/" + orderId).then(s => {
    if (s.state === "paid") { if (state.orderCache[orderId]) state.orderCache[orderId].payment.state = "paid"; return onPaid && onPaid(); }
    if (s.state === "failed") return onStop && onStop("failed");
    if (tries >= 20) return onStop && onStop("timeout");      // ~60s
    setTimeout(() => pollPayment(orderId, onPaid, onStop, tries + 1), 3000);
  }).catch(() => { if (tries >= 20) onStop && onStop("timeout"); else setTimeout(() => pollPayment(orderId, onPaid, onStop, tries + 1), 3000); });
}
function myOrders() { try { return JSON.parse(localStorage.getItem("pk_myorders")) || []; } catch (e) { return []; } }
function addMyOrder(o) { const l = myOrders().filter(x => x.id !== o.id); l.unshift({ id: o.id, at: o.createdAt, total: o.totals.total }); localStorage.setItem("pk_myorders", JSON.stringify(l.slice(0, 8))); }
async function payNow(orderId) {
  let order = state.orderCache[orderId]; if (!order) order = await ensureOrder(orderId);
  if (order) startPayment(order, order.customer.phone);
}

/* ---------------------------------------------------------- *
 *  PAGE — ORDER CONFIRM / TRACK
 * ---------------------------------------------------------- */
function orderTimeline(order) {
  const curIx = ORDER_STAGES.indexOf(order.status);
  if (order.status === "Cancelled") {
    return `<div class="tl-step done"><div class="tl-dot">${ic("x")}</div><div class="tl-body"><b>Cancelled</b><span>This order was cancelled.</span></div></div>`;
  }
  if (order.payment.state === "pending") {
    return `<div class="tl-step cur"><div class="tl-dot">${ic("wallet")}</div><div class="tl-body"><b>Awaiting payment</b><span>Complete payment to send this order to our team.</span></div></div>`
      + ORDER_STAGES.map(s => `<div class="tl-step"><div class="tl-dot">${ic(STAGE_ICON[s] || "circle")}</div><div class="tl-body"><b>${s}</b><span class="muted-3">Pending payment</span></div></div>`).join("");
  }
  return ORDER_STAGES.map((s, i) => {
    const cls = i < curIx ? "done" : i === curIx ? "cur" : "";
    const sub = { Received: "Received by our team", "In Proof": "Digital proof being prepared", Ongoing: "In production on the press", Ready: "Ready for pickup / dispatch", Delivered: "Completed" }[s];
    return `<div class="tl-step ${cls}"><div class="tl-dot">${ic(i <= curIx ? "check" : STAGE_ICON[s] || "circle")}</div>
      <div class="tl-body"><b>${s}</b><span>${sub}</span></div></div>`;
  }).join("");
}
function pageOrder(id) {
  const order = state.orderCache[(id || "").split("?")[0].toUpperCase()];
  if (!order) return emptyState("search", "Order not found", "We couldn't find that order reference. Check the code and try again.", "Track an order", "#/track");
  const justPlaced = state.lastOrder === order.id;
  const pending = order.payment.state === "pending";
  const totalLabel = pending ? "Total due" : order.payment.state === "invoice" ? "To be invoiced" : "Total paid";
  let header;
  if (pending) {
    header = `<div class="confirm-hero" style="margin-bottom:36px">
      <div class="confirm-check" style="background:rgba(227,169,27,.14);color:var(--warn)">${ic("wallet")}</div>
      <h1 class="h1">Almost there — complete payment</h1>
      <p class="lead" style="margin-top:10px">Order <b class="mono">${order.id}</b> is reserved. Pay <b>${money(order.totals.total)}</b> by ${order.payment.method === "mpesa" ? "M-Pesa" : "card"} to send it to our team.</p>
      <div style="margin-top:22px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <button class="btn btn-gold btn-lg magnetic" data-action="pay-now" data-id="${order.id}" data-cursor>${ic("wallet")} Complete Payment</button>
        <span class="pill-info" id="pay-watch">${ic("loader")} Watching for payment…</span>
      </div></div>`;
  } else if (justPlaced) {
    header = `<div class="confirm-hero" style="margin-bottom:40px">
        <div class="confirm-check">${ic("check")}</div>
        <h1 class="h1">Order confirmed</h1>
        <p class="lead" style="margin-top:10px">Thanks${order.customer.contact ? ", " + esc(order.customer.contact.split(" ")[0]) : ""}. ${order.payment.state === "invoice" ? "A pro-forma invoice is on its way to" : "We'll prepare a digital proof and email it to"} <b>${esc(order.customer.email)}</b>.</p>
        <div class="order-ref" style="margin-top:18px">${ic("hash")} ${order.id}</div>
      </div>`;
  } else {
    header = `<a class="btn-link" href="#/track" data-cursor style="margin-bottom:14px">${ic("arrow-left")} Track another order</a><h1 class="h1" style="margin-bottom:6px">Order ${order.id}</h1><p class="muted" style="margin-bottom:24px">Placed ${fmtDate(order.createdAt)} · ${esc(order.payment.status)}</p>`;
  }
  return `
  <section class="sect-sm" style="padding-top:54px">
    <div class="wrap-narrow">
      ${header}
      <div class="layout-2">
        <div class="card card-pad">
          <h3 class="h3" style="margin-bottom:20px">Status</h3>
          <div class="timeline">${orderTimeline(order)}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:20px">
          <div class="card card-pad">
            <h3 class="h3" style="margin-bottom:14px">Items</h3>
            ${order.items.map(it => `<div style="padding:10px 0;border-bottom:1px solid var(--line)">
              <b style="display:block">${esc(it.name)}</b>
              <span class="muted" style="font-size:13px">${it.qty.toLocaleString()} ${esc(it.unit)} · ${esc(it.specsText)}</span>
              <div style="display:flex;justify-content:space-between;margin-top:4px"><span class="muted-3" style="font-size:12px">ready in ${it.lead === 0 ? "today" : it.lead + " day(s)"}</span><b class="mono">${money(it.total)}</b></div>
            </div>`).join("")}
            <div class="sum-row total" style="border:none;margin-top:10px;padding-top:6px"><span>${totalLabel}</span><b>${money(order.totals.total)}</b></div>
          </div>
          <div class="card card-pad">
            <h3 class="h3" style="margin-bottom:12px">Delivery</h3>
            <p style="font-size:14.5px"><b>${esc(order.customer.company)}</b><br/>${esc(order.customer.contact)} · ${esc(order.customer.phone)}<br/>${esc(order.customer.delivery)}${order.customer.address ? "<br/>" + esc(order.customer.address) : ""}</p>
          </div>
        </div>
      </div>
      <div class="center" style="margin-top:34px"><a class="btn btn-primary" href="#/products" data-cursor>Place Another Order</a></div>
    </div>
  </section>`;
}
function pageTrack(arg) {
  const recent = myOrders().slice(0, 5);
  return `
  <section class="sect-sm" style="padding-top:60px">
    <div class="wrap-narrow">
      <div class="center" style="margin-bottom:30px"><span class="eyebrow">Track</span><h1 class="h-display">Where's my order?</h1>
      <p class="lead" style="margin-top:10px">Enter your reference (e.g. PK-${new Date().getFullYear()}-1043) to see live status.</p></div>
      <div class="card card-pad" style="display:flex;gap:10px">
        <input type="text" id="track-input" placeholder="PK-${new Date().getFullYear()}-XXXX" style="flex:1;padding:14px;border:1px solid var(--line-2);border-radius:var(--r-sm);outline:none;font-family:var(--f-mono);text-transform:uppercase" />
        <button class="btn btn-primary" data-action="track-go" data-cursor>${ic("search")} Track</button>
      </div>
      ${recent.length ? `<div style="margin-top:30px"><p class="muted" style="font-size:13px;margin-bottom:12px">Recent orders on this device:</p>
        <div style="display:flex;flex-direction:column;gap:8px">
        ${recent.map(o => `<a class="card card-i" data-action="go" data-to="#/order/${o.id}" data-cursor style="padding:14px 18px;display:flex;justify-content:space-between;align-items:center">
          <span><b class="mono">${o.id}</b> <span class="muted" style="font-size:13px">· ${fmtDate(o.at)}</span></span>
          <span class="btn-link">View ${ic("arrow-right")}</span></a>`).join("")}</div></div>` : ""}
    </div>
  </section>`;
}

/* ---------------------------------------------------------- *
 *  PAGE — MEDIA STUDIO (Agency intake / lead capture)
 * ---------------------------------------------------------- */
const MEDIA_HERO = {
  base:      { eb: "The Agency · Media Studio", h: "A studio without walls.", sub: "We don't keep a fixed studio — we deploy specialists to your brand and book the right space to your budget. Photography, video, social, web, marketing and design, one team." },
  photo:     { eb: "The Agency · Photography", h: "Photography that sells the product.", sub: "Product, brand, food and event photography — our specialists come to you, or we book a space to suit the shoot and your budget." },
  video:     { eb: "The Agency · Videography", h: "Stories that move — and convert.", sub: "Brand films, reels and TV-ready ad spots, scripted to delivered. We bring the crew and book the location to fit your budget." },
  social:    { eb: "The Agency · Social Media", h: "Always-on content, handled.", sub: "Content calendars, community management and reporting — a steady drumbeat that keeps your brand in the feed." },
  web:       { eb: "The Agency · Web Development", h: "Fast, on-brand websites.", sub: "Sites and storefronts built to load fast, look sharp and convert — the same craft we bring to the press." },
  marketing: { eb: "The Agency · Digital Marketing", h: "Campaigns that perform.", sub: "Performance campaigns across search, social and email — measured, optimised and reported on, not guessed at." },
  design:    { eb: "The Agency · Graphic Design", h: "Brand systems with craft.", sub: "Logos, brand systems and campaign creative — design that works as hard on screen as it does in print." },
};
function mediaPackages() { return S.products.filter(p => p.cat === "Media Packages"); }
function packageCard(p, i) {
  const feats = Array.isArray(p.features) ? p.features : [];
  return `<div class="card pkg ${p.accent} tilt reveal" data-d="${i % 3}" data-cursor>
    <div class="lift">
      <div class="pkg-ico">${ic(p.icon || "camera")}</div>
      <h3>${esc(p.name)}</h3>
      <p class="muted" style="font-size:14px;margin-top:6px">${esc(p.blurb)}</p>
      <ul class="pkg-feat">${feats.map(f => `<li>${ic("check")}<span>${esc(f)}</span></li>`).join("")}</ul>
      <div class="pkg-price">${money(p.basePrice)} <small>+ VAT</small></div>
      <div class="pkg-note">${ic("shield-check")} Pay online to lock your slot</div>
      <button class="btn btn-primary btn-block magnetic" data-action="book-package" data-pid="${p.id}" data-cursor>${ic("calendar-check")} Book &amp; Pay</button>
    </div>
  </div>`;
}
function pageMedia() {
  const c = MEDIA_HERO[state.mediaService] || MEDIA_HERO.base;
  const pks = mediaPackages();
  return `
  <section class="media-hero">
    <div class="hero-halftone" aria-hidden="true"></div>
    <div class="wrap-narrow center" style="position:relative;z-index:1;padding:18px 24px">
      <span class="eyebrow on-dark" id="mh-eb">${ic("camera")} ${esc(c.eb)}</span>
      <h1 class="h-display" id="mh-h" style="color:#fff;margin-top:12px">${esc(c.h)}</h1>
      <p class="lead" id="mh-sub" style="color:#b9c6d2;margin:18px auto 0;max-width:620px">${esc(c.sub)}</p>
      <div class="hero-cta" style="margin-top:28px">
        <button class="btn btn-gold btn-lg magnetic" data-action="scroll-to" data-target="media-packages" data-cursor>${ic("zap")} See Packages</button>
        <button class="btn btn-ghost on-dark btn-lg" data-action="scroll-to" data-target="media-survey" data-cursor>${ic("clipboard-list")} Social-ready Survey</button>
      </div>
    </div>
  </section>

  <!-- PACKAGES — fixed price, pay upfront -->
  <section class="sect" id="media-packages">
    <div class="wrap">
      <div class="sect-head center reveal"><span class="eyebrow mg">Set packages · pay to book</span>
        <h2 class="h1">Fixed scope, fixed price.</h2>
        <p class="lead" style="margin-top:12px">Skip the back-and-forth. Pick a package and pay online to lock your slot — clear scope, clear cost, work starts on confirmation. Need something custom? Send a brief below.</p></div>
      <div class="pkg-grid">
        ${pks.length ? pks.map((p, i) => packageCard(p, i)).join("") : `<p class="muted center" style="grid-column:1/-1;padding:30px">Packages appear here with the server running (<span class="mono">node server.js</span>).</p>`}
      </div>
    </div>
  </section>

  <!-- CUSTOM BRIEF + WHY -->
  <section class="sect" style="background:var(--surface)">
    <div class="wrap">
      <div class="layout-2">
        <div class="card card-pad" id="media-form">
          <h3 class="h3" style="margin-bottom:6px">Custom project brief</h3>
          <p class="muted" style="font-size:14px;margin-bottom:20px">Something bespoke or bigger? Tell us about it — we'll come back with a creative direction, timeline and quote.</p>
          <label class="gl" style="display:block;font-family:var(--f-cond);text-transform:uppercase;letter-spacing:.1em;font-size:12px;color:var(--text-2);margin-bottom:10px">Service <span style="color:var(--magenta)">*</span></label>
          <div class="opt-row" style="margin-bottom:20px">
            ${AGENCY.map(a => `<button class="opt ${state.mediaService === a.id ? "on" : ""}" data-action="media-svc" data-v="${a.id}" data-cursor>${ic(a.icon)} ${a.name}</button>`).join("")}
          </div>
          <div class="grid2" style="margin-bottom:16px">
            <div class="field"><label class="gl">Company <span style="color:var(--magenta)">*</span></label><input type="text" data-mfield="company" placeholder="Acme Holdings Ltd" /></div>
            <div class="field"><label class="gl">Your name <span style="color:var(--magenta)">*</span></label><input type="text" data-mfield="name" placeholder="Jane Mwangi" /></div>
          </div>
          <div class="grid2" style="margin-bottom:16px">
            <div class="field"><label class="gl">Email <span style="color:var(--magenta)">*</span></label><input type="email" data-mfield="email" placeholder="jane@acme.co.ke" /></div>
            <div class="field"><label class="gl">Phone</label><input type="tel" data-mfield="phone" placeholder="+254 7XX XXX XXX" /></div>
          </div>
          <div class="grid2" style="margin-bottom:16px">
            <div class="field"><label class="gl">Budget range</label><select data-mfield="budget">
              <option value="">Select…</option><option>Under KSh 100k</option><option>KSh 100k – 500k</option><option>KSh 500k – 2M</option><option>KSh 2M+</option></select></div>
            <div class="field"><label class="gl">Timeline</label><select data-mfield="timeline">
              <option value="">Select…</option><option>ASAP / this week</option><option>2–4 weeks</option><option>1–3 months</option><option>Ongoing retainer</option></select></div>
          </div>
          <div class="field" style="margin-bottom:20px"><label class="gl">Project brief <span style="color:var(--magenta)">*</span></label><textarea data-mfield="brief" placeholder="What are we making, for whom, and what does success look like?"></textarea></div>
          <button class="btn btn-gold btn-block btn-lg magnetic" data-action="submit-media" data-cursor>${ic("send")} Send Brief</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:18px">
          <div class="card card-pad">
            <h3 class="h3" style="margin-bottom:14px">Why brands book us</h3>
            <div class="feature-list" style="margin-top:0">
              ${[["users-round", "Specialists, deployed", "We bring the right people to your brand — no fixed-studio overhead passed on to you"], ["map-pin", "Space to your budget", "Need a location or studio for a shoot? We book one that fits the brief and the budget"], ["printer", "Print + screen in sync", "One brand on every surface — the press and the agency, one team"], ["shield-check", "Pay to book, no surprises", "Set packages and upfront payment, so scope and cost are clear from day one"]].map(([i, t, d]) =>
                `<div class="fi"><span class="dot" style="background:rgba(236,0,140,.1);color:var(--magenta-ink)">${ic(i)}</span><div><b>${t}</b><span>${d}</span></div></div>`).join("")}
            </div>
          </div>
          <div class="card card-pad" style="background:var(--navy-800);color:#fff;border:none">
            <span class="eyebrow on-dark">What we make</span>
            <p style="color:#cdd6de;margin-top:10px;font-size:15px">Brand films, product shoots, social campaigns and full websites for retail, hospitality and corporate clients across Nairobi and beyond.</p>
            <div class="tag-strip" style="margin-top:14px">${["Photography", "Video", "Social", "Web", "Design", "Marketing"].map(t => `<span class="badge" style="background:rgba(255,255,255,.12);color:#fff">${t}</span>`).join("")}</div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- SOCIAL-READINESS SURVEY -->
  <section class="sect" style="padding-top:0" id="media-survey">
    <div class="wrap-narrow">
      <div class="sect-head center reveal"><span class="eyebrow cy">Social-ready survey</span>
        <h2 class="h1">Get your brand social-ready.</h2>
        <p class="lead" style="margin-top:12px">Two minutes, mostly taps. Give us enough that our team — or anyone — could run your socials from day one. Finish it and you're registered.</p></div>
      <div class="card card-pad survey" id="survey-card">${surveyBody()}</div>
    </div>
  </section>`;
}
function setMediaService(id) {
  state.mediaService = id;
  $$("[data-action='media-svc']").forEach(b => b.classList.toggle("on", b.dataset.v === id));
  const c = MEDIA_HERO[id] || MEDIA_HERO.base;
  const eb = $("#mh-eb"), h = $("#mh-h"), sub = $("#mh-sub");
  if (eb) eb.innerHTML = ic("camera") + " " + esc(c.eb);
  if (h) h.textContent = c.h;
  if (sub) sub.textContent = c.sub;
  refreshIcons();
}
function bookPackage(pid) {
  const p = productById(pid);
  if (!p) { toast("Package unavailable — is the server running?", "err"); return; }
  state.cfg = initCfg(pid); state.cfg.qty = p.minQty || 1;
  cart.push(cartItemFromCfg()); saveCart();
  $("#site-header").innerHTML = headerHTML(parseRoute()); refreshIcons();
  toast(p.name + " added — pay to confirm your booking", "ok");
  go("#/checkout");
}

/* ---- social-readiness survey ---- */
const SURVEY_INDUSTRY = ["Retail", "Hospitality", "Corporate", "Real estate", "Health", "Education", "Fashion", "Food & bev", "NGO", "Other"];
const SURVEY_TONE = ["Professional", "Bold", "Playful", "Minimal", "Luxe", "Warm"];
const SURVEY_PLATFORMS = ["Instagram", "Facebook", "TikTok", "LinkedIn", "X (Twitter)", "YouTube", "WhatsApp"];
const SURVEY_GOAL = ["Awareness", "Sales / leads", "Community", "Recruiting"];
const SURVEY_FREQ = ["3×/week", "Daily", "Weekly", "Campaign bursts"];
function ensureSurvey() { if (!state.survey) state.survey = { step: 0, done: false, ready: false, leadId: "", a: { tone: [], platforms: [] }, uploads: [] }; return state.survey; }
function renderSurvey() { const el = $("#survey-card"); if (el) { el.innerHTML = surveyBody(); refreshIcons(); initEffects(); } }
function surveyChips(label, key, opts, multi, req) {
  const a = ensureSurvey().a, sel = a[key];
  const on = v => multi ? (Array.isArray(sel) && sel.includes(v)) : sel === v;
  return `<div class="opt-group"><label class="gl">${esc(label)}${req ? ' <span class="req">*</span>' : ""}</label>
    <div class="opt-row chiprow">${opts.map(v => `<button class="chip ${on(v) ? "on" : ""}" data-action="survey-chip" data-key="${key}" data-val="${esc(v)}" data-multi="${multi ? 1 : 0}" data-cursor>${esc(v)}</button>`).join("")}</div></div>`;
}
function surveyBody() {
  const s = ensureSurvey();
  if (s.done) return surveyResult();
  const a = s.a, steps = ["Your brand", "Brand kit", "The plan"];
  const prog = `<div class="survey-steps">${steps.map((t, i) => `<div class="ss ${i < s.step ? "done" : i === s.step ? "cur" : ""}"><span class="n">${i < s.step ? ic("check") : i + 1}</span><span class="t">${t}</span></div>`).join("")}</div>`;
  let body = "";
  if (s.step === 0) {
    body = `<div class="grid2"><div class="field"><label class="gl">Brand / company <span class="req">*</span></label><input type="text" data-sfield="brand" value="${esc(a.brand || "")}" placeholder="Acme Holdings" /></div>
      <div class="field"><label class="gl">Your name <span class="req">*</span></label><input type="text" data-sfield="name" value="${esc(a.name || "")}" placeholder="Jane Mwangi" /></div></div>
      <div class="grid2" style="margin-top:14px"><div class="field"><label class="gl">Email <span class="req">*</span></label><input type="email" data-sfield="email" value="${esc(a.email || "")}" placeholder="jane@acme.co.ke" /></div>
      <div class="field"><label class="gl">Website / handle</label><input type="text" data-sfield="website" value="${esc(a.website || "")}" placeholder="@acme · acme.co.ke" /></div></div>
      ${surveyChips("Industry", "industry", SURVEY_INDUSTRY, false, false)}`;
  } else if (s.step === 1) {
    body = `<div class="opt-group"><label class="gl">Brand assets ${ic("upload-cloud")}</label>
      ${s.uploads.length ? `<div class="file-list">${s.uploads.map(f => `<div class="file-row"><span class="fi">${ic("file-check")}</span><div class="fn"><b>${esc(f.name)}</b><span>${fmtBytes(f.size)} · uploaded</span></div><button class="file-x" data-action="survey-rm" data-id="${f.id}" data-cursor aria-label="Remove">${ic("x")}</button></div>`).join("")}</div>` : ""}
      <div class="dropzone ${s.uploads.length ? "has" : ""}" data-action="survey-pick" data-cursor>${ic("upload-cloud")}<p style="margin-top:8px">${s.uploads.length ? "Add another file" : "Upload your logo, brand kit or a few sample posts"} — PNG, JPG, PDF, AI, ZIP</p></div>
      <input type="file" id="survey-file" style="display:none" accept=".pdf,.ai,.png,.jpg,.jpeg,.svg,.zip" multiple />
      <div class="hint">A logo or brand kit means we can start straight away — and it counts toward getting registered.</div></div>
      ${surveyChips("Brand tone — pick any", "tone", SURVEY_TONE, true, false)}
      <div class="field" style="margin-top:14px"><label class="gl">Who's the audience? <span class="req">*</span></label><textarea data-sfield="audience" placeholder="e.g. Nairobi professionals, 25–40, into wellness and value.">${esc(a.audience || "")}</textarea></div>`;
  } else {
    body = `${surveyChips("Where should we post?", "platforms", SURVEY_PLATFORMS, true, true)}
      ${surveyChips("Main goal", "goal", SURVEY_GOAL, false, false)}
      ${surveyChips("Posting frequency", "freq", SURVEY_FREQ, false, false)}
      <div class="hint" style="margin-top:6px">${ic("info")} Finish to get a registration verdict and a brand brief our team can run with.</div>`;
  }
  const back = s.step > 0 ? `<button class="btn btn-ghost" data-action="survey-back" data-cursor>${ic("arrow-left")} Back</button>` : `<span></span>`;
  const next = s.step < 2 ? `<button class="btn btn-primary" data-action="survey-next" data-cursor>Next ${ic("arrow-right")}</button>` : `<button class="btn btn-gold magnetic" data-action="survey-submit" data-cursor>${ic("check")} Finish &amp; Register</button>`;
  return prog + `<div class="survey-fields">${body}</div><div class="survey-nav">${back}${next}</div>`;
}
function surveyResult() {
  const s = state.survey, a = s.a, ready = s.ready;
  const recap = [["Brand", a.brand], ["Audience", a.audience], ["Platforms", (a.platforms || []).join(", ")], ["Tone", (a.tone || []).join(", ")], ["Goal", a.goal], ["Frequency", a.freq], ["Assets", s.uploads.map(f => f.name).join(", ")]].filter(x => x[1]);
  return `<div class="center" style="padding:10px 4px">
    <div class="confirm-check"${ready ? "" : ' style="background:rgba(227,169,27,.14);color:var(--warn)"'}>${ic(ready ? "badge-check" : "phone-call")}</div>
    <h2 class="h2">${ready ? "You're registered." : "Almost there."}</h2>
    <p class="lead" style="margin-top:10px;max-width:520px;margin-inline:auto">${ready
      ? `Thanks ${esc((a.name || "").split(" ")[0])} — we've got what we need to run <b>${esc(a.brand || "your brand")}</b>'s socials. We'll reach out to <b>${esc(a.email)}</b> to kick off.`
      : `Thanks ${esc((a.name || "").split(" ")[0])} — your answers are saved. A couple of essentials are missing (a logo/site or audience detail), so we'll set up a short onboarding call before going live.`}</p>
    <div class="survey-recap">${recap.map(([k, v]) => `<div class="rr"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div>
    ${s.leadId ? `<div class="order-ref" style="margin-top:16px">${ic("hash")} ${esc(s.leadId)}</div>` : ""}
    <div style="margin-top:22px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
      <button class="btn btn-primary" data-action="scroll-to" data-target="media-packages" data-cursor>See packages</button>
      <button class="btn btn-ghost" data-action="survey-reset" data-cursor>Start over</button>
    </div>
  </div>`;
}
function surveyChip(key, val, multi) {
  const a = ensureSurvey().a;
  if (multi) { const arr = a[key] || (a[key] = []); const ix = arr.indexOf(val); if (ix >= 0) arr.splice(ix, 1); else arr.push(val); }
  else a[key] = a[key] === val ? null : val;
  renderSurvey();
}
function surveyNext() {
  const s = ensureSurvey(), a = s.a;
  if (s.step === 0) {
    if (!a.brand || !a.name || !/^\S+@\S+\.\S+$/.test(a.email || "")) { toast("Add brand, name and a valid email", "err"); return; }
  } else if (s.step === 1) {
    if (!a.audience || !a.audience.trim()) { toast("Tell us who the audience is", "err"); return; }
  }
  s.step = Math.min(2, s.step + 1); renderSurvey();
  const el = $("#media-survey"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}
function surveyBack() { const s = ensureSurvey(); s.step = Math.max(0, s.step - 1); renderSurvey(); }
async function surveyUpload(files) {
  const s = ensureSurvey();
  for (const f of Array.from(files)) {
    if (f.size > 25 * 1048576) { toast(f.name + " is over 25MB", "err"); continue; }
    try { const data = await readAsDataURL(f); const rec = await api("/api/upload", { method: "POST", body: { name: f.name, type: f.type, data } }); s.uploads.push(rec); }
    catch (e) { toast("Upload failed — is the server running?", "err"); }
  }
  renderSurvey();
}
async function surveySubmit() {
  const s = ensureSurvey(), a = s.a;
  if (!(a.platforms && a.platforms.length)) { toast("Pick at least one platform", "err"); return; }
  s.ready = !!(a.brand && a.name && a.email && a.audience && a.platforms.length && (s.uploads.length || a.website));
  const brief = [
    "SOCIAL-READINESS SURVEY",
    "Brand: " + (a.brand || "—"),
    "Website / handles: " + (a.website || "—"),
    "Industry: " + (a.industry || "—"),
    "Audience: " + (a.audience || "—"),
    "Tone: " + ((a.tone || []).join(", ") || "—"),
    "Platforms: " + ((a.platforms || []).join(", ") || "—"),
    "Main goal: " + (a.goal || "—"),
    "Posting frequency: " + (a.freq || "—"),
    "Brand assets uploaded: " + (s.uploads.map(f => f.name).join(", ") || "none"),
    "Verdict: " + (s.ready ? "REGISTERED — ready to run" : "Needs onboarding call"),
  ].join("\n");
  let lead;
  try { lead = await api("/api/leads", { method: "POST", body: { service: "Social readiness — " + (a.brand || "brand"), name: a.name, company: a.brand || "—", email: a.email, phone: a.phone || "", timeline: a.freq || "", brief } }); }
  catch (e) { toast("Couldn't submit — is the server running?", "err"); return; }
  s.leadId = lead.id; s.done = true; renderSurvey();
  toast(s.ready ? "You're registered ✓" : "Survey received", "ok");
}
function surveyReset() { state.survey = null; renderSurvey(); }
async function submitMedia() {
  if (!state.mediaService) { toast("Pick a service", "err"); return; }
  const get = k => { const el = $(`[data-mfield='${k}']`); return el ? el.value.trim() : ""; };
  const company = get("company"), name = get("name"), email = get("email"), brief = get("brief");
  const bad = [];
  ["company", "name", "email", "brief"].forEach(k => { const el = $(`[data-mfield='${k}']`); if (el) { el.classList.toggle("bad", !el.value.trim()); if (!el.value.trim()) bad.push(k); } });
  if (!/^\S+@\S+\.\S+$/.test(email)) { const el = $("[data-mfield='email']"); if (el) el.classList.add("bad"); bad.push("email"); }
  if (bad.length) { toast("Fill in the required fields", "err"); return; }
  const svc = AGENCY.find(a => a.id === state.mediaService);
  let lead;
  try { lead = await api("/api/leads", { method: "POST", body: { service: svc.name, name, company, email, phone: get("phone"), budget: get("budget"), timeline: get("timeline"), brief } }); }
  catch (e) { toast("Couldn't send — is the server running?", "err"); return; }
  $("#media-form").innerHTML = `<div class="center" style="padding:30px 10px">
    <div class="confirm-check">${ic("check")}</div>
    <h2 class="h2">Brief received</h2>
    <p class="lead" style="margin-top:10px">Thanks ${esc(name.split(" ")[0])}. Our producer will reach out to <b>${esc(email)}</b> shortly.</p>
    <div class="order-ref" style="margin-top:16px">${ic("hash")} ${lead.id}</div>
    <div style="margin-top:24px"><a class="btn btn-primary" data-action="go" data-to="#/" data-cursor>Back home</a></div>
  </div>`;
  refreshIcons(); state.mediaService = null;
  toast("Brief sent — ref " + lead.id, "ok");
}

/* ---------------------------------------------------------- *
 *  PAGE — OFFERS
 * ---------------------------------------------------------- */
function pageOffers() {
  const offers = S.offers.filter(o => o.active);
  return `
  <section class="sect-sm" style="padding-top:60px">
    <div class="wrap">
      <div class="sect-head center"><span class="eyebrow mg">Special offers</span><h1 class="h-display">Sharper prices,<br/>same craft.</h1>
      <p class="lead" style="margin-top:14px">Apply a code at checkout — or tap one below to add it to your cart.</p></div>
      ${offers.length ? `<div class="offer-grid">
        ${offers.map((o, i) => `<div class="card offer ${o.tone} tilt reveal" data-d="${i % 3}" data-cursor>
          <div class="glow"></div>
          <div class="lift"><div class="pct">${o.pct}<span style="font-size:.4em">% off</span></div>
          <h3>${esc(o.title)}</h3><p>${esc(o.desc)}</p>
          ${o.corporate ? `<div style="margin:10px 0 0"><span class="badge" style="background:rgba(255,255,255,.14);color:#fff">${ic("building-2")} Corporate accounts only</span></div>` : ""}
          <div class="code" data-action="use-offer" data-code="${esc(o.code)}" data-cursor>${ic("badge-percent")} ${esc(o.code)} ${ic("copy")}</div></div>
        </div>`).join("")}
      </div>` : emptyStateInline("badge-percent", "No active offers", "Check back soon for new deals.")}
      <div class="center" style="margin-top:40px"><a class="btn btn-primary btn-lg magnetic" href="#/products" data-cursor>Browse Products ${ic("arrow-right")}</a></div>
    </div>
  </section>`;
}

/* ---------------------------------------------------------- *
 *  PAGE — ABOUT
 * ---------------------------------------------------------- */
function pageAbout() {
  const values = [
    ["award", "Professionalism", "Every assignment handled to the highest specification appropriate for the brief."],
    ["heart-handshake", "Loyalty", "Long-term partnerships built on consistency and trust, not one-off jobs."],
    ["badge-check", "Commitment", "We uphold the needs of our clients — challenging brief or tight time-frame alike."],
    ["layers", "One-stop", "Prepress, printing, finishing and binding — and a creative agency — under one roof."],
  ];
  return `
  <section style="background:linear-gradient(135deg,var(--navy-900),var(--navy-700));color:#fff" class="sect">
    <div class="wrap-narrow center">
      <img src="assets/logo-seal-white.png" style="width:96px;height:96px;margin:0 auto 22px" class="reveal" alt="Print Knight seal" />
      <span class="eyebrow on-dark reveal" data-d="1">Westlands · Nairobi, Kenya</span>
      <h1 class="h-display reveal" data-d="2" style="color:#fff;margin-top:12px">Printing in Kenya,<br/>done right.</h1>
      <p class="lead reveal" data-d="3" style="color:#b9c6d2;margin:20px auto 0;max-width:640px">Print Knight is a printing company in Kenya offering the full range of print services to clients across many different industry sectors — a one-stop shop for all your printing requirements.</p>
    </div>
  </section>
  <section class="sect">
    <div class="wrap">
      <div class="split">
        <div class="card svc cy card-pad tilt reveal"><div class="lift"><div class="ico">${ic("printer")}</div><h3 class="h3">The Press</h3>
          <p style="margin-top:8px">Offset, digital and large-format printing. Specialty finishing — foil, emboss, die-cut, spot-UV. Branding, design and promotional items. If it can be printed, we print it.</p></div></div>
        <div class="card svc mg card-pad tilt reveal" data-d="2"><div class="lift"><div class="ico">${ic("camera")}</div><h3 class="h3">The Agency</h3>
          <p style="margin-top:8px">A creative studio without walls — photography, videography, social media, digital marketing, graphic design and web. We deploy specialists to your brand and book the right space to your budget when a shoot calls for one.</p></div></div>
      </div>

      <div class="about-prose reveal" style="margin-top:64px">
        <p>We are a one-stop shop for all your printing requirements; our customised solutions are tailored specifically to your individual needs, ensuring the best results every time throughout the prepress, printing, finishing and binding process.</p>
        <p>At Print Knight, we believe in creating value for our customers who are looking for the highest quality of printing in Kenya. Our strong reputation is built on the successful delivery of all assignments, no matter how challenging the brief or how tight the time-frame. From business cards to corporate brochures, we collaborate with the customer to understand their requirements fully and to provide the optimal results using the highest specifications appropriate for their budget.</p>
        <p>We pride ourselves on professionalism, loyalty and a commitment to upholding the needs of our clients, making Print Knight the premier destination for printing in Kenya.</p>
      </div>

      <div class="value-grid reveal" style="margin-top:56px">
        ${values.map(([i, t, d], ix) => `<div class="card card-pad value-card tilt" data-d="${ix % 3}" data-cursor><div class="lift"><span class="vico">${ic(i)}</span><b>${t}</b><span>${d}</span></div></div>`).join("")}
      </div>
    </div>
  </section>
  <section class="sect-sm">
    <div class="wrap">
      <div class="card reveal" style="background:var(--navy-800);color:#fff;padding:48px;display:flex;align-items:center;justify-content:space-between;gap:30px;flex-wrap:wrap;border:none">
        <div><h2 class="h2" style="color:#fff">Need to print it right?</h2><p style="color:#b9c6d2;margin-top:8px;font-size:17px">Think Print Knight.</p></div>
        <div style="display:flex;gap:12px;flex-wrap:wrap"><a class="btn btn-gold btn-lg magnetic" href="#/products" data-cursor>Start an Order</a><a class="btn btn-ghost on-dark btn-lg" href="#/contact" data-cursor>Talk to us</a></div>
      </div>
    </div>
  </section>`;
}

/* ---------------------------------------------------------- *
 *  PAGE — CONTACT
 * ---------------------------------------------------------- */
function pageContact() {
  return `
  <section class="sect-sm" style="padding-top:60px">
    <div class="wrap">
      <div class="sect-head center"><span class="eyebrow">Contact</span><h1 class="h-display">Let's talk.</h1>
      <p class="lead" style="margin-top:12px">Visit us at Le'Mac Tower in Westlands, or send a message and we'll get right back to you.</p></div>
      <div class="layout-2">
        <div class="card card-pad" id="contact-form">
          <h3 class="h3" style="margin-bottom:18px">Send a message</h3>
          <div class="grid2" style="margin-bottom:16px">
            <div class="field"><label class="gl">Name <span style="color:var(--magenta)">*</span></label><input type="text" data-cfield="name" placeholder="Your name" /></div>
            <div class="field"><label class="gl">Email <span style="color:var(--magenta)">*</span></label><input type="email" data-cfield="email" placeholder="you@company.com" /></div>
          </div>
          <div class="field" style="margin-bottom:16px"><label class="gl">Phone</label><input type="tel" data-cfield="phone" placeholder="+254 7XX XXX XXX" /></div>
          <div class="field" style="margin-bottom:20px"><label class="gl">Message <span style="color:var(--magenta)">*</span></label><textarea data-cfield="brief" placeholder="How can we help?"></textarea></div>
          <button class="btn btn-primary btn-block btn-lg magnetic" data-action="submit-contact" data-cursor>${ic("send")} Send Message</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:16px">
          ${[["map-pin", "Visit", "First Floor, Le'Mac Tower<br/>Church Road, off Waiyaki Way<br/>Westlands, Nairobi, Kenya"], ["phone", "Call &amp; WhatsApp", `<a href="tel:+254723791591">+254 723 791 591</a>`], ["mail", "Email", `<a href="mailto:info@printknight.co.ke">info@printknight.co.ke</a>`], ["inbox", "Post", "P.O. Box 47451–00100<br/>Nairobi, Kenya"]].map(([i, t, d]) =>
            `<div class="card card-pad" style="display:flex;gap:16px;align-items:flex-start"><span class="dot" style="flex:0 0 auto;width:44px;height:44px;border-radius:12px;background:rgba(212,165,32,.14);color:var(--gold-ink);display:flex;align-items:center;justify-content:center">${ic(i)}</span>
            <div><b style="display:block;font-size:16px;color:var(--navy-900)">${t}</b><span class="muted" style="font-size:14.5px">${d}</span></div></div>`).join("")}
          <a class="card map-card" href="https://www.google.com/maps/search/?api=1&query=Le%27Mac+Tower+Church+Road+Westlands+Nairobi" target="_blank" rel="noopener" style="overflow:hidden;height:200px;background:linear-gradient(135deg,var(--navy-800),var(--navy-600));display:flex;align-items:center;justify-content:center;color:#fff;position:relative" data-cursor>
            <div class="hero-grid" style="opacity:.4"></div>
            <div style="position:relative;text-align:center">${ic("map-pin")}<p class="mono" style="margin-top:8px;color:#cdd6de">Le'Mac Tower · Westlands</p><span class="badge" style="margin-top:10px;background:rgba(255,255,255,.14);color:#fff">${ic("external-link")} Open in Maps</span></div>
          </a>
        </div>
      </div>
    </div>
  </section>`;
}
async function submitContact() {
  const get = k => { const el = $(`[data-cfield='${k}']`); return el ? el.value.trim() : ""; };
  const bad = [];
  ["name", "email", "brief"].forEach(k => { const el = $(`[data-cfield='${k}']`); if (el) { const v = !el.value.trim(); el.classList.toggle("bad", v); if (v) bad.push(k); } });
  if (bad.length) { toast("Fill in the required fields", "err"); return; }
  try { await api("/api/leads", { method: "POST", body: { service: "General enquiry", name: get("name"), company: "—", email: get("email"), phone: get("phone"), brief: get("brief") } }); }
  catch (e) { toast("Couldn't send — is the server running?", "err"); return; }
  $("#contact-form").innerHTML = `<div class="center" style="padding:30px 10px"><div class="confirm-check">${ic("check")}</div>
    <h2 class="h2">Message sent</h2><p class="lead" style="margin-top:10px">Thanks — we'll be in touch shortly.</p>
    <div style="margin-top:22px"><a class="btn btn-primary" data-action="go" data-to="#/" data-cursor>Back home</a></div></div>`;
  refreshIcons(); toast("Message sent", "ok");
}

/* ---------------------------------------------------------- *
 *  PAGE — ADMIN / RECEIVER PANEL
 * ---------------------------------------------------------- */
function isAdminAuthed() { return !!token(); }
function pageAdmin(r) {
  if (!isAdminAuthed()) return adminLogin();
  const sub = r.arg || state.admin || "dashboard";
  state.admin = sub;
  const newOrders = S.orders.filter(o => o.status === "Received").length;
  const newLeads = S.leads.filter(l => l.status === "New").length;
  const nav = [
    ["dashboard", "layout-dashboard", "Dashboard", 0],
    ["orders", "clipboard-list", "Orders", newOrders],
    ["earnings", "trending-up", "Earnings", 0],
    ["products", "box", "Products", 0],
    ["offers", "badge-percent", "Offers", 0],
    ["leads", "camera", "Media Leads", newLeads],
    ["settings", "settings", "Settings", 0],
  ];
  return `
  <div class="admin">
    <aside class="admin-side">
      <div class="who"><img src="assets/logo-seal-white.png" alt="" /><div><b>RECEIVER</b><span>Print Knight Ltd</span></div></div>
      <nav class="admin-nav">
        ${nav.map(([k, i, l, c]) => `<a class="${sub === k ? "active" : ""}" data-action="admin-nav" data-sub="${k}" data-cursor>${ic(i)} <span>${l}</span>${c ? `<span class="cnt">${c}</span>` : ""}</a>`).join("")}
        <a data-action="admin-logout" data-cursor style="margin-top:20px;color:#7d8c98">${ic("log-out")} <span>Sign out</span></a>
        <a data-action="go" data-to="#/" data-cursor style="color:#7d8c98">${ic("arrow-left")} <span>View site</span></a>
      </nav>
    </aside>
    <main class="admin-main">${adminView(sub)}</main>
  </div>`;
}
function adminLogin() {
  return `
  <section class="sect" style="min-height:calc(100vh - 70px);display:flex;align-items:center">
    <div class="wrap-narrow" style="max-width:420px">
      <div class="card card-pad" style="box-shadow:var(--e3)">
        <div style="text-align:center;margin-bottom:24px"><img src="assets/logo-seal-navy.png" style="width:56px;height:56px;margin:0 auto 14px" alt="" />
        <h1 class="h2">Sign in</h1><p class="muted" style="margin-top:6px">Enter your credentials to continue.</p></div>
        <div class="field" style="margin-bottom:14px"><label class="gl">Username</label>
          <input type="text" id="admin-user" placeholder="username" autocomplete="username" autocapitalize="off" /></div>
        <div class="field" style="margin-bottom:18px"><label class="gl">PIN</label>
          <input type="password" id="admin-pin" placeholder="••••" autocomplete="current-password" style="letter-spacing:.4em;font-family:var(--f-mono)" maxlength="12" /></div>
        <button class="btn btn-primary btn-block btn-lg" data-action="admin-login" data-cursor>${ic("log-in")} Sign in</button>
        <p class="note" style="margin-top:14px;justify-content:center">${ic("shield-check")} Authorised staff only</p>
      </div>
    </div>
  </section>`;
}
function statusPill(s) {
  const map = { "Awaiting payment": "wn", Received: "in", "In Proof": "wn", Ongoing: "mg", Ready: "gd", Delivered: "su", Cancelled: "er",
    New: "in", Contacted: "cy", "Proposal Sent": "wn", Booked: "su", Closed: "nu" };
  return `<span class="statpill badge solid ${map[s] || "nu"}">${esc(s)}</span>`;
}
function isPaidOrder(o) { return o.status !== "Cancelled" && o.status !== "Awaiting payment"; }
function adminView(sub) {
  if (sub === "dashboard") return adminDashboard();
  if (sub === "orders") return adminOrders();
  if (sub === "earnings") return adminEarnings();
  if (sub === "products") return adminProducts();
  if (sub === "offers") return adminOffers();
  if (sub === "leads") return adminLeads();
  if (sub === "settings") return adminSettings();
  return adminDashboard();
}
function adminDashboard() {
  const revenue = S.orders.filter(isPaidOrder).reduce((s, o) => s + o.totals.total, 0);
  const open = S.orders.filter(o => isPaidOrder(o) && o.status !== "Delivered").length;
  const kpis = [
    ["circle-dollar-sign", money(revenue), "Total revenue", S.orders.length + " orders"],
    ["clipboard-list", open, "Open orders", "in production"],
    ["inbox", S.orders.filter(o => o.status === "Received").length, "Awaiting action", "newly received"],
    ["camera", S.leads.filter(l => l.status === "New").length, "New media leads", "to follow up"],
  ];
  return `
  <div class="admin-head"><h1>Dashboard</h1><span class="muted">${fmtDate(Date.now())}</span></div>
  <div class="kpis">
    ${kpis.map(([i, v, l, d]) => `<div class="card kpi"><div class="kl">${ic(i)} ${l}</div><div class="kv">${v}</div><div class="kd">${d}</div></div>`).join("")}
  </div>
  <div class="admin-section-h"><h3>Recent orders</h3><a class="btn-link" data-action="admin-nav" data-sub="orders" data-cursor>View all ${ic("arrow-right")}</a></div>
  ${S.orders.length ? ordersTable(S.orders.slice(0, 6)) : emptyStateInline("clipboard-list", "No orders yet", "Orders placed on the site appear here in real time. Try placing one!")}
  <div class="admin-section-h" style="margin-top:34px"><h3>Recent media leads</h3><a class="btn-link" data-action="admin-nav" data-sub="leads" data-cursor>View all ${ic("arrow-right")}</a></div>
  ${S.leads.length ? leadsTable(S.leads.slice(0, 5)) : emptyStateInline("camera", "No leads yet", "Media studio briefs appear here.")}`;
}
function ordersTable(orders) {
  return `<table class="tbl"><thead><tr><th>Order</th><th>Company</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>
    ${orders.map(o => `<tr class="click" data-action="admin-order" data-id="${o.id}" data-cursor>
      <td><span class="oid">${o.id}</span><div class="muted-3" style="font-size:11px">${fmtDate(o.createdAt)}</div></td>
      <td><b>${esc(o.customer.company)}</b><div class="muted" style="font-size:12px">${esc(o.customer.contact)}</div></td>
      <td>${o.items.length} job${o.items.length > 1 ? "s" : ""}</td>
      <td class="mono">${money(o.totals.total)}</td>
      <td><span style="font-size:12.5px">${esc(o.payment.status)}</span></td>
      <td>${statusPill(o.status)}</td></tr>`).join("")}
  </tbody></table>`;
}
function adminOrders() {
  return `<div class="admin-head"><h1>Orders</h1><span class="muted">${S.orders.length} total</span></div>
    ${S.orders.length ? ordersTable(S.orders) : emptyStateInline("clipboard-list", "No orders yet", "Place an order from the storefront to see it here.")}`;
}
function adminEarnings() {
  const paid = S.orders.filter(isPaidOrder);
  const revenue = paid.reduce((s, o) => s + o.totals.total, 0);
  const vat = paid.reduce((s, o) => s + (o.totals.vat || 0), 0);
  const aov = paid.length ? revenue / paid.length : 0;
  const now = new Date();
  const thisMonth = paid.filter(o => { const d = new Date(o.createdAt); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).reduce((s, o) => s + o.totals.total, 0);
  // last 6 months series
  const months = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ key: d.getFullYear() + "-" + d.getMonth(), label: d.toLocaleString("en", { month: "short" }), total: 0 }); }
  paid.forEach(o => { const d = new Date(o.createdAt); const k = d.getFullYear() + "-" + d.getMonth(); const m = months.find(x => x.key === k); if (m) m.total += o.totals.total; });
  const max = Math.max(1, ...months.map(m => m.total));
  // by payment method
  const byPay = {}; paid.forEach(o => { const k = (o.payment && o.payment.method) || "other"; byPay[k] = (byPay[k] || 0) + o.totals.total; });
  const payLabel = { mpesa: "M-Pesa", card: "Card", account: "On account", other: "Other" };
  // top products by revenue
  const byProd = {}; paid.forEach(o => o.items.forEach(it => { byProd[it.name] = (byProd[it.name] || 0) + it.total; }));
  const topProd = Object.entries(byProd).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const kpis = [
    ["circle-dollar-sign", money(revenue), "Total revenue", paid.length + " paid orders"],
    ["calendar", money(thisMonth), "This month", now.toLocaleString("en", { month: "long" })],
    ["receipt", money(aov), "Avg order value", "per order"],
    ["badge-percent", money(vat), "VAT collected", "16% remittable"],
  ];
  const chartW = 560, chartH = 200, pad = 28, bw = (chartW - pad * 2) / months.length;
  const bars = months.map((m, i) => {
    const h = (m.total / max) * (chartH - pad * 2);
    const x = pad + i * bw + bw * 0.18, y = chartH - pad - h, w = bw * 0.64;
    return `<g>
      <rect x="${x}" y="${y}" width="${w}" height="${Math.max(2, h)}" rx="6" fill="url(#barg)"></rect>
      <text x="${x + w / 2}" y="${chartH - pad + 16}" text-anchor="middle" font-size="11" fill="#7d7668" font-family="Oswald,sans-serif">${m.label}</text>
      ${m.total ? `<text x="${x + w / 2}" y="${y - 7}" text-anchor="middle" font-size="10" fill="#0c2132" font-family="JetBrains Mono,monospace">${Math.round(m.total / 1000)}k</text>` : ""}
    </g>`;
  }).join("");
  return `
  <div class="admin-head"><h1>Earnings</h1><span class="muted">Live · ${fmtDate(Date.now())}</span></div>
  <div class="kpis">
    ${kpis.map(([i, v, l, d]) => `<div class="card kpi"><div class="kl">${ic(i)} ${l}</div><div class="kv">${v}</div><div class="kd">${d}</div></div>`).join("")}
  </div>
  <div style="display:grid;grid-template-columns:1.4fr 1fr;gap:18px;margin-bottom:18px">
    <div class="card card-pad">
      <div class="admin-section-h"><h3>Revenue — last 6 months</h3></div>
      ${revenue ? `<svg viewBox="0 0 ${chartW} ${chartH}" style="width:100%;height:auto" role="img" aria-label="Revenue chart">
        <defs><linearGradient id="barg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4a520"/><stop offset="1" stop-color="#a87f12"/></linearGradient></defs>
        <line x1="${pad}" y1="${chartH - pad}" x2="${chartW - pad}" y2="${chartH - pad}" stroke="#e8e3d9"/>
        ${bars}
      </svg>` : emptyStateInline("trending-up", "No revenue yet", "Completed orders will chart here.")}
    </div>
    <div class="card card-pad">
      <div class="admin-section-h"><h3>By payment method</h3></div>
      ${Object.keys(byPay).length ? Object.entries(byPay).sort((a, b) => b[1] - a[1]).map(([k, v]) => {
        const pct = revenue ? Math.round(v / revenue * 100) : 0;
        return `<div style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:5px"><b>${payLabel[k] || k}</b><span class="mono">${money(v)}</span></div>
          <div style="height:8px;background:var(--paper-2);border-radius:6px;overflow:hidden"><div style="height:100%;width:${pct}%;background:linear-gradient(90deg,var(--cyan),var(--navy-600));border-radius:6px"></div></div></div>`;
      }).join("") : `<p class="muted">No data yet.</p>`}
    </div>
  </div>
  <div class="card card-pad">
    <div class="admin-section-h"><h3>Top products by revenue</h3></div>
    ${topProd.length ? `<table class="tbl" style="box-shadow:none"><thead><tr><th>Product</th><th>Revenue</th><th>Share</th></tr></thead><tbody>
      ${topProd.map(([n, v]) => `<tr><td><b>${esc(n)}</b></td><td class="mono">${money(v)}</td><td>${revenue ? Math.round(v / revenue * 100) : 0}%</td></tr>`).join("")}
    </tbody></table>` : `<p class="muted">No sales yet.</p>`}
  </div>`;
}
function adminOrderModal(id) {
  const o = S.orders.find(x => x.id === id);
  if (!o) return;
  const next = ORDER_STAGES[ORDER_STAGES.indexOf(o.status) + 1];
  openModal(`
    <div class="modal-head"><div><h3>${o.id}</h3><span class="muted" style="font-size:13px">${fmtTime(o.createdAt)}</span></div><button class="modal-x" data-action="close-modal">${ic("x")}</button></div>
    <div class="modal-body">
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:18px;flex-wrap:wrap">${statusPill(o.status)}
        <span class="badge nu">${esc(o.payment.status)}</span>${o.offer ? `<span class="badge gd">${esc(o.offer.code)} −${o.offer.pct}%</span>` : ""}${o.customer.po ? `<span class="badge cy">PO ${esc(o.customer.po)}</span>` : ""}</div>
      <div class="grid2" style="margin-bottom:18px">
        <div><div class="gl" style="font-family:var(--f-cond);text-transform:uppercase;letter-spacing:.1em;font-size:11px;color:var(--text-3);margin-bottom:4px">Client</div>
          <b>${esc(o.customer.company)}</b><div class="muted" style="font-size:13.5px">${esc(o.customer.contact)}<br/>${esc(o.customer.email)}<br/>${esc(o.customer.phone)}${o.customer.pin ? "<br/>PIN: " + esc(o.customer.pin) : ""}</div></div>
        <div><div class="gl" style="font-family:var(--f-cond);text-transform:uppercase;letter-spacing:.1em;font-size:11px;color:var(--text-3);margin-bottom:4px">Delivery</div>
          <b>${esc(o.customer.delivery)}</b><div class="muted" style="font-size:13.5px">${esc(o.customer.address || "—")}</div></div>
      </div>
      <div class="gl" style="font-family:var(--f-cond);text-transform:uppercase;letter-spacing:.1em;font-size:11px;color:var(--text-3);margin-bottom:8px">Job specifications</div>
      ${o.items.map(it => `<div style="padding:12px;border:1px solid var(--line);border-radius:var(--r-sm);margin-bottom:8px">
        <div style="display:flex;justify-content:space-between"><b>${esc(it.name)}</b><b class="mono">${money(it.total)}</b></div>
        <div class="muted" style="font-size:13px;margin-top:4px">${it.qty.toLocaleString()} ${esc(it.unit)} · ${esc(it.specsText)}</div>
        ${it.pantone ? `<div class="muted" style="font-size:12.5px;margin-top:3px">${ic("palette")} Pantone: ${esc(it.pantone)}</div>` : ""}
        ${it.instructions ? `<div class="muted" style="font-size:12.5px;margin-top:3px">${ic("info")} ${esc(it.instructions)}</div>` : ""}
        ${(it.artworkFiles || []).length ? `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px">${it.artworkFiles.map(f => `<button class="btn btn-ghost btn-sm" data-action="dl-file" data-id="${f.id}" data-name="${esc(f.name)}" data-cursor>${ic("download")} ${esc(f.name)} <span class="muted-3" style="font-size:11px">· ${fmtBytes(f.size)}</span></button>`).join("")}</div>` : `<div class="muted-3" style="font-size:12px;margin-top:4px">${ic("paperclip")} No artwork uploaded — design team to set up</div>`}
        <div class="tag-strip" style="margin-top:8px">${it.nda ? '<span class="badge mg">NDA</span>' : ""}${it.am ? '<span class="badge gd">Dedicated manager</span>' : ""}<span class="badge nu">${esc(it.proof || "")}</span></div>
      </div>`).join("")}
      <div class="sum-row total" style="border:none;padding-top:8px"><span>Order total</span><b>${money(o.totals.total)}</b></div>
      <div class="gl" style="font-family:var(--f-cond);text-transform:uppercase;letter-spacing:.1em;font-size:11px;color:var(--text-3);margin:14px 0 8px">${ic("mail")} Automated emails (${(o.emails || []).length})</div>
      ${(o.emails || []).length ? (o.emails || []).map(em => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;padding:7px 0;border-bottom:1px solid var(--line)">
        <span>${ic(em.status === "sent" ? "check-circle-2" : em.status === "error" ? "alert-circle" : "mail")} ${esc(em.subject)}</span>
        <span class="badge ${em.status === "sent" ? "su" : em.status === "error" ? "mg" : "nu"}" style="white-space:nowrap">${em.status === "sent" ? "Sent" : em.status === "error" ? "Failed" : "Logged"} · ${fmtTime(em.at)}</span>
      </div>`).join("") : `<p class="muted" style="font-size:13px">No emails yet.</p>`}
      <div class="note" style="margin-top:8px">${ic("info")} Sent to ${esc(o.customer.email)} on placement and every status change.</div>
    </div>
    <div class="modal-foot" style="justify-content:space-between">
      <select id="order-status" style="padding:11px 14px;border:1px solid var(--line-2);border-radius:var(--r-sm);font-family:var(--f-cond);font-size:14px">
        ${ORDER_STAGES.concat(["Cancelled"]).map(s => `<option ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}
      </select>
      <div style="display:flex;gap:10px">
        ${next ? `<button class="btn btn-ghost btn-sm" data-action="order-advance" data-id="${o.id}" data-cursor>${ic("arrow-right")} Mark ${next}</button>` : ""}
        <button class="btn btn-primary btn-sm" data-action="order-save-status" data-id="${o.id}" data-cursor>${ic("check")} Update Status</button>
      </div>
    </div>`, { wide: true });
}
function adminProducts() {
  return `<div class="admin-head"><h1>Products</h1><button class="btn btn-primary" data-action="prod-new" data-cursor>${ic("plus")} New Product</button></div>
    <div class="adm-prod">
      ${S.products.map(p => `<div class="p">
        ${p.image ? `<div class="pthumb"><img src="${esc(p.image)}" alt="" loading="lazy" /></div>` : ""}
        <div class="top"><div><div class="c">${esc(p.cat)}</div><h4>${esc(p.name)}</h4></div><span class="badge ${p.accent === "yl" ? "yl" : p.accent === "mg" ? "mg" : p.accent === "cy" ? "cy" : p.accent === "gd" ? "gd" : "nv"}">${esc(p.unit)}</span></div>
        <div class="pr">from ${money(p.basePrice)} <span style="font-size:12px;color:var(--text-3)">/ ${esc(p.unit.replace(/s$/, ""))}</span></div>
        <div class="muted" style="font-size:13px;margin-top:6px">${p.stocks.length} stocks · ${p.finishes.length} finishes · min ${p.minQty.toLocaleString()}</div>
        <div class="acts"><button class="btn btn-ghost btn-sm" data-action="prod-edit" data-id="${p.id}" data-cursor>${ic("pencil")} Edit</button>
        <button class="btn btn-quiet btn-sm" data-action="prod-del" data-id="${p.id}" data-cursor style="color:var(--error)">${ic("trash-2")} Delete</button></div>
      </div>`).join("")}
    </div>`;
}
function prodImgPreviewHTML() {
  const img = state.prodImg;
  return `<div class="ph">${img ? `<img src="${esc(img)}" alt="" />` : ic("image")}</div>
    <div class="pe-img-acts">
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" data-action="prod-img-pick" data-cursor>${ic("upload-cloud")} ${img ? "Replace" : "Upload"} image</button>
        ${img ? `<button class="btn btn-quiet btn-sm" data-action="prod-img-remove" data-cursor style="color:var(--error)">${ic("trash-2")} Remove</button>` : ""}
      </div>
      <div class="hint" style="margin-top:6px">PNG, JPG, SVG, WEBP or GIF · max 8MB · shown on the storefront card &amp; configurator. No image falls back to the accent icon.</div>
    </div>`;
}
function updateProdImgPreview() { const el = $("#pe-image-preview"); if (el) { el.innerHTML = prodImgPreviewHTML(); refreshIcons(); } }
function productEditModal(id) {
  const p = id ? productById(id) : null;
  const v = (x) => p ? esc(p[x]) : "";
  state.prodImg = p ? (p.image || "") : "";
  openModal(`
    <div class="modal-head"><h3>${p ? "Edit" : "New"} product</h3><button class="modal-x" data-action="close-modal">${ic("x")}</button></div>
    <div class="modal-body">
      <div class="grid2" style="margin-bottom:14px">
        <div class="field"><label class="gl">Name *</label><input type="text" id="pe-name" value="${v("name")}" placeholder="Business Cards" /></div>
        <div class="field"><label class="gl">Category</label><input type="text" id="pe-cat" value="${v("cat")}" placeholder="Company Stationery" /></div>
      </div>
      <div class="field" style="margin-bottom:14px"><label class="gl">Short description</label><textarea id="pe-blurb" placeholder="One punchy line about the product">${v("blurb")}</textarea></div>
      <div class="field" style="margin-bottom:14px"><label class="gl">Product image</label>
        <div class="pe-img" id="pe-image-preview">${prodImgPreviewHTML()}</div>
        <input type="file" id="pe-image-input" style="display:none" accept=".png,.jpg,.jpeg,.svg,.webp,.gif" />
      </div>
      <div class="grid3" style="margin-bottom:14px">
        <div class="field"><label class="gl">Base price (KSh)</label><input type="number" id="pe-price" value="${p ? p.basePrice : ""}" placeholder="9" /></div>
        <div class="field"><label class="gl">Min qty</label><input type="number" id="pe-min" value="${p ? p.minQty : ""}" placeholder="100" /></div>
        <div class="field"><label class="gl">Unit</label><input type="text" id="pe-unit" value="${v("unit")}" placeholder="cards" /></div>
      </div>
      <div class="grid2" style="margin-bottom:14px">
        <div class="field"><label class="gl">Setup fee (KSh)</label><input type="number" id="pe-setup" value="${p ? p.setup : 0}" placeholder="0" /></div>
        <div class="field"><label class="gl">Lead time (days)</label><input type="number" id="pe-lead" value="${p ? p.leadDays : 4}" placeholder="4" /></div>
      </div>
      <div class="grid2">
        <div class="field"><label class="gl">Accent colour</label><select id="pe-accent">${ACCENTS.map(a => `<option value="${a}" ${p && p.accent === a ? "selected" : ""}>${{ nv: "Navy", cy: "Cyan", mg: "Magenta", yl: "Yellow", gd: "Gold" }[a]}</option>`).join("")}</select></div>
        <div class="field"><label class="gl">Step</label><input type="number" id="pe-step" value="${p ? p.step : 50}" placeholder="50" /></div>
      </div>
      <p class="note" style="margin-top:14px">${ic("info")} Stocks &amp; finishes from the seed catalogue are preserved on edit.</p>
    </div>
    <div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal" data-cursor>Cancel</button>
      <button class="btn btn-primary" data-action="prod-save" data-id="${id || ""}" data-cursor>${ic("check")} Save Product</button></div>`);
}
function adminOffers() {
  return `<div class="admin-head"><h1>Offers</h1><button class="btn btn-primary" data-action="offer-new" data-cursor>${ic("plus")} New Offer</button></div>
    <table class="tbl"><thead><tr><th>Title</th><th>Code</th><th>Discount</th><th>Status</th><th></th></tr></thead><tbody>
      ${S.offers.map(o => `<tr>
        <td><b>${esc(o.title)}</b><div class="muted" style="font-size:12.5px;max-width:340px">${esc(o.desc)}</div></td>
        <td class="mono">${esc(o.code)}${o.corporate ? `<div><span class="badge nu" style="font-size:10px;margin-top:4px">${ic("building-2")} Corporate only</span></div>` : ""}</td><td><b>${o.pct}%</b></td>
        <td><span class="badge solid ${o.active ? "su" : "nu"}">${o.active ? "Active" : "Off"}</span></td>
        <td style="text-align:right;white-space:nowrap">
          <button class="btn btn-quiet btn-sm" data-action="offer-toggle" data-id="${o.id}" data-cursor>${o.active ? "Disable" : "Enable"}</button>
          <button class="btn btn-ghost btn-sm" data-action="offer-edit" data-id="${o.id}" data-cursor>${ic("pencil")}</button>
          <button class="btn btn-quiet btn-sm" data-action="offer-del" data-id="${o.id}" data-cursor style="color:var(--error)">${ic("trash-2")}</button>
        </td></tr>`).join("")}
    </tbody></table>`;
}
function offerEditModal(id) {
  const o = id ? S.offers.find(x => x.id === id) : null;
  openModal(`
    <div class="modal-head"><h3>${o ? "Edit" : "New"} offer</h3><button class="modal-x" data-action="close-modal">${ic("x")}</button></div>
    <div class="modal-body">
      <div class="field" style="margin-bottom:14px"><label class="gl">Title *</label><input type="text" id="oe-title" value="${o ? esc(o.title) : ""}" placeholder="Launch your brand" /></div>
      <div class="field" style="margin-bottom:14px"><label class="gl">Description</label><textarea id="oe-desc" placeholder="What the offer covers">${o ? esc(o.desc) : ""}</textarea></div>
      <div class="grid3">
        <div class="field"><label class="gl">Code *</label><input type="text" id="oe-code" value="${o ? esc(o.code) : ""}" placeholder="KNIGHT15" style="text-transform:uppercase" /></div>
        <div class="field"><label class="gl">Discount %</label><input type="number" id="oe-pct" value="${o ? o.pct : ""}" placeholder="15" /></div>
        <div class="field"><label class="gl">Style</label><select id="oe-tone"><option value="" ${o && o.tone === "" ? "selected" : ""}>Navy</option><option value="alt" ${o && o.tone === "alt" ? "selected" : ""}>Magenta</option><option value="alt2" ${o && o.tone === "alt2" ? "selected" : ""}>Cyan</option></select></div>
      </div>
      <label style="display:flex;align-items:flex-start;gap:10px;margin-top:16px;cursor:pointer">
        <input type="checkbox" id="oe-corp" ${o && o.corporate ? "checked" : ""} style="width:18px;height:18px;margin-top:2px" />
        <span><b>Corporate accounts only</b><br/><span class="muted" style="font-size:12.5px">Discount applies only when the customer pays on account (Net 30). Retail M-Pesa/card orders can't use it.</span></span>
      </label>
    </div>
    <div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal" data-cursor>Cancel</button>
      <button class="btn btn-primary" data-action="offer-save" data-id="${id || ""}" data-cursor>${ic("check")} Save Offer</button></div>`);
}
function leadsTable(leads) {
  return `<table class="tbl"><thead><tr><th>Ref</th><th>Service</th><th>Client</th><th>Budget</th><th>Status</th></tr></thead><tbody>
    ${leads.map(l => `<tr class="click" data-action="admin-lead" data-id="${l.id}" data-cursor>
      <td><span class="oid">${l.id}</span><div class="muted-3" style="font-size:11px">${fmtDate(l.createdAt)}</div></td>
      <td><b>${esc(l.service)}</b></td>
      <td>${esc(l.company)}<div class="muted" style="font-size:12px">${esc(l.name)}</div></td>
      <td style="font-size:13px">${esc(l.budget || "—")}</td>
      <td>${statusPill(l.status)}</td></tr>`).join("")}
  </tbody></table>`;
}
function adminLeads() {
  return `<div class="admin-head"><h1>Media Leads</h1><span class="muted">${S.leads.length} total</span></div>
    ${S.leads.length ? leadsTable(S.leads) : emptyStateInline("camera", "No media leads", "Studio briefs and contact messages land here.")}`;
}
function adminLeadModal(id) {
  const l = S.leads.find(x => x.id === id);
  if (!l) return;
  openModal(`
    <div class="modal-head"><div><h3>${l.id}</h3><span class="muted" style="font-size:13px">${fmtTime(l.createdAt)}</span></div><button class="modal-x" data-action="close-modal">${ic("x")}</button></div>
    <div class="modal-body">
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:18px;flex-wrap:wrap">${statusPill(l.status)}<span class="badge mg">${esc(l.service)}</span></div>
      <div class="grid2" style="margin-bottom:16px">
        <div><div class="gl" style="font-family:var(--f-cond);text-transform:uppercase;font-size:11px;color:var(--text-3);letter-spacing:.1em;margin-bottom:4px">Client</div><b>${esc(l.company)}</b><div class="muted" style="font-size:13.5px">${esc(l.name)}<br/>${esc(l.email)}<br/>${esc(l.phone || "—")}</div></div>
        <div><div class="gl" style="font-family:var(--f-cond);text-transform:uppercase;font-size:11px;color:var(--text-3);letter-spacing:.1em;margin-bottom:4px">Scope</div><b>${esc(l.budget || "Budget TBD")}</b><div class="muted" style="font-size:13.5px">${esc(l.timeline || "Timeline TBD")}</div></div>
      </div>
      <div class="gl" style="font-family:var(--f-cond);text-transform:uppercase;font-size:11px;color:var(--text-3);letter-spacing:.1em;margin-bottom:6px">Brief</div>
      <p style="font-size:14.5px;background:var(--surface-2);padding:14px;border-radius:var(--r-sm)">${esc(l.brief)}</p>
    </div>
    <div class="modal-foot" style="justify-content:space-between">
      <select id="lead-status" style="padding:11px 14px;border:1px solid var(--line-2);border-radius:var(--r-sm);font-family:var(--f-cond);font-size:14px">
        ${LEAD_STAGES.map(s => `<option ${l.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>
      <div style="display:flex;gap:10px">
        <a class="btn btn-ghost btn-sm" href="mailto:${esc(l.email)}" data-cursor>${ic("mail")} Email</a>
        <button class="btn btn-primary btn-sm" data-action="lead-save-status" data-id="${l.id}" data-cursor>${ic("check")} Update</button>
      </div>
    </div>`, { wide: true });
}
function adminSettings() {
  const a = S.audit || [];
  const actionLabel = { "auth.ok": "Signed in", "auth.fail": "Failed sign-in", "auth.blocked": "Sign-in blocked", "order.create": "New order", "order.status": "Order status", "lead.create": "New lead", "lead.status": "Lead status", "product.create": "Product added", "product.update": "Product edited", "product.delete": "Product deleted", "product.image": "Product image uploaded", "offer.create": "Offer created", "offer.update": "Offer edited", "offer.delete": "Offer deleted", "offer.blocked": "Corporate offer blocked", "data.reset": "Data reset" };
  const tone = ac => ac.startsWith("auth.fail") || ac.startsWith("auth.blocked") || ac.indexOf("delete") >= 0 ? "mg" : ac === "auth.ok" || ac.indexOf("create") >= 0 ? "su" : "nu";
  return `<div class="admin-head"><h1>Settings</h1></div>
    <div class="adm-prod" style="margin-bottom:18px">
      <div class="card card-pad"><h3 class="h3" style="margin-bottom:8px">Data</h3>
        <p class="muted" style="font-size:14px;margin-bottom:16px">Reset products, offers, orders, leads &amp; files to the seed catalogue. Your sign-in stays valid.</p>
        <button class="btn btn-ghost" data-action="reset-demo" data-cursor style="color:var(--error)">${ic("trash-2")} Reset data</button></div>
      <div class="card card-pad"><h3 class="h3" style="margin-bottom:8px">Storefront</h3>
        <p class="muted" style="font-size:14px;margin-bottom:16px">Orders, leads &amp; uploaded artwork are persisted on the server (<span class="mono">data/db.json</span>) and sync instantly with this panel.</p>
        <a class="btn btn-primary" data-action="go" data-to="#/" data-cursor>${ic("arrow-left")} Open storefront</a></div>
      <div class="card card-pad"><h3 class="h3" style="margin-bottom:8px">Access</h3>
        <p class="muted" style="font-size:14px;margin-bottom:16px">Server-side username + PIN with brute-force lockout. Prices are recomputed server-side, so client totals can't be tampered with.</p>
        <button class="btn btn-quiet" data-action="admin-logout" data-cursor>${ic("log-out")} Sign out</button></div>
    </div>
    <div class="card card-pad">
      <div class="admin-section-h"><h3>${ic("scroll-text")} Activity log</h3><span class="muted" style="font-size:13px">last ${a.length}</span></div>
      ${a.length ? `<table class="tbl" style="box-shadow:none"><thead><tr><th>When</th><th>Event</th><th>Detail</th><th>IP</th></tr></thead><tbody>
        ${a.map(x => `<tr><td class="muted" style="font-size:12.5px;white-space:nowrap">${fmtTime(x.at)}</td>
          <td><span class="badge ${tone(x.action)}">${esc(actionLabel[x.action] || x.action)}</span></td>
          <td style="font-size:13px">${esc(x.detail || "—")}</td><td class="mono muted-3" style="font-size:11.5px">${esc(x.ip || "")}</td></tr>`).join("")}
      </tbody></table>` : `<p class="muted">No activity yet.</p>`}
    </div>`;
}

/* ---------------------------------------------------------- *
 *  SHARED EMPTY STATES + NOT FOUND
 * ---------------------------------------------------------- */
function emptyState(icon, title, body, btnLabel, btnHref) {
  return `<section class="sect"><div class="wrap"><div class="empty"><div class="ei">${ic(icon)}</div>
    <h3 class="h2">${esc(title)}</h3><p class="lead" style="margin-top:6px">${esc(body)}</p>
    ${btnLabel ? `<a class="btn btn-primary btn-lg magnetic" href="${btnHref}" style="margin-top:24px" data-cursor>${esc(btnLabel)} ${ic("arrow-right")}</a>` : ""}</div></div></section>`;
}
function emptyStateInline(icon, title, body) {
  return `<div class="empty" style="padding:50px 20px"><div class="ei">${ic(icon)}</div><h3 class="h3">${esc(title)}</h3><p>${esc(body)}</p></div>`;
}
function pageNotFound() { return emptyState("compass", "Page not found", "That page took a wrong turn.", "Back home", "#/"); }

/* ---------------------------------------------------------- *
 *  ACTION DISPATCH (click delegation)
 * ---------------------------------------------------------- */
function handleAction(action, d, el) {
  switch (action) {
    case "go": go(d.to); break;
    case "toggle-nav": toggleNav(); break;
    case "toggle-theme": toggleTheme(); break;
    case "close-modal": closeModal(); break;
    case "view-image": openImageViewer(d.src, d.name, d.pid); break;
    case "close-viewer": closeViewer(); break;

    /* products */
    case "set-cat": state.cat = d.cat; render(); break;

    /* configurator */
    case "cfg-opt": state.cfg[d.key] = parseInt(d.ix, 10); render(); break;
    case "cfg-sides": state.cfg.sides = d.v; render(); break;
    case "cfg-turn": state.cfg.turn = d.v; render(); break;
    case "cfg-proof": state.cfg.proof = d.v; render(); break;
    case "cfg-flag": state.cfg[d.flag] = !state.cfg[d.flag]; render(); break;
    case "qty": adjustQty(parseInt(d.dir, 10)); break;
    case "qty-set": state.cfg.qty = parseInt(d.q, 10); render(); break;
    case "pick-file": $("#file-input").click(); break;
    case "rm-file": state.cfg.artworkFiles = (state.cfg.artworkFiles || []).filter(f => f.id !== d.id); render(); break;
    case "dl-file": downloadFile(d.id, d.name); break;
    case "add-cart": addToCart(); toast("Added to cart", "ok"); break;
    case "buy-now": addToCart(); go("#/checkout"); break;

    /* cart / checkout */
    case "cart-remove": cart = cart.filter(i => i.uid !== d.uid); saveCart(); render(); toast("Removed", "info"); break;
    case "apply-promo": applyPromo($("#promo").value); break;
    case "use-offer": useOffer(d.code); break;
    case "set-delivery": state.checkout.delivery = d.v; render(); break;
    case "set-pay": state.checkout.payment = d.v; render(); break;
    case "place-order": placeOrder(); break;
    case "mpesa-push": mpesaPush(d.id, d.phone); break;
    case "card-pay": cardPay(d.id); break;
    case "pay-now": payNow(d.id); break;
    case "track-go": { const v = ($("#track-input").value || "").trim().toUpperCase(); if (v) go("#/order/" + v); else toast("Enter an order reference", "err"); break; }

    /* media / contact */
    case "media-svc": setMediaService(d.v); break;
    case "submit-media": submitMedia(); break;
    case "submit-contact": submitContact(); break;
    case "book-package": bookPackage(d.pid); break;
    case "scroll-to": { const t = document.getElementById(d.target); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); break; }
    case "survey-chip": surveyChip(d.key, d.val, d.multi === "1"); break;
    case "survey-next": surveyNext(); break;
    case "survey-back": surveyBack(); break;
    case "survey-pick": { const i = $("#survey-file"); if (i) i.click(); break; }
    case "survey-rm": { const s = ensureSurvey(); s.uploads = s.uploads.filter(f => f.id !== d.id); renderSurvey(); break; }
    case "survey-submit": surveySubmit(); break;
    case "survey-reset": surveyReset(); break;

    /* admin */
    case "admin-login": adminLogin2(); break;
    case "admin-logout": setToken(""); S.orders = []; S.leads = []; go("#/signin"); break;
    case "admin-nav": state.admin = d.sub; location.hash = "#/signin/" + d.sub; if (parseRoute().name === "signin") render(); break;
    case "admin-order": adminOrderModal(d.id); break;
    case "order-advance": advanceOrder(d.id); break;
    case "order-save-status": saveOrderStatus(d.id); break;
    case "admin-lead": adminLeadModal(d.id); break;
    case "lead-save-status": saveLeadStatus(d.id); break;
    case "prod-new": productEditModal(null); break;
    case "prod-edit": productEditModal(d.id); break;
    case "prod-del": delProduct(d.id); break;
    case "prod-save": saveProduct(d.id); break;
    case "prod-img-pick": { const i = $("#pe-image-input"); if (i) i.click(); break; }
    case "prod-img-remove": state.prodImg = ""; updateProdImgPreview(); break;
    case "offer-new": offerEditModal(null); break;
    case "offer-edit": offerEditModal(d.id); break;
    case "offer-toggle": toggleOffer(d.id); break;
    case "offer-del": delOffer(d.id); break;
    case "offer-save": saveOffer(d.id); break;
    case "reset-demo": if (confirm("Reset all demo data to defaults? This clears orders, leads and edits.")) doReset(); break;
  }
}
function adjustQty(dir) {
  const p = productById(state.cfg.productId);
  let q = state.cfg.qty + dir * p.step;
  q = Math.max(p.minQty, q);
  state.cfg.qty = q; render();
}
function applyPromo(code) {
  code = (code || "").trim().toUpperCase();
  const o = S.offers.find(x => x.active && x.code.toUpperCase() === code);
  if (o) { state.pendingOffer = o; toast(o.corporate ? o.code + " added — applies on on-account (corporate) checkout" : o.code + " applied — " + o.pct + "% off", o.corporate ? "info" : "ok"); render(); }
  else { toast("Invalid or inactive code", "err"); }
}
function useOffer(code) {
  if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
  const o = S.offers.find(x => x.active && x.code === code);
  if (o) { state.pendingOffer = o; toast(o.corporate ? code + " added — valid on on-account orders only" : (cart.length ? code + " applied to cart" : code + " copied — added for checkout"), o.corporate ? "info" : "ok"); }
  go(cart.length ? "#/cart" : "#/products");
}
async function adminLogin2() {
  const user = ($("#admin-user") ? $("#admin-user").value : "").trim();
  const pin = ($("#admin-pin").value || "").trim();
  try {
    const r = await api("/api/auth", { method: "POST", body: { user, pin } });
    setToken(r.token); toast("Welcome back", "ok"); await render();
  } catch (e) {
    toast(e.message || "Invalid username or PIN", "err");
    ["admin-user", "admin-pin"].forEach(i => { const el = $("#" + i); if (el) el.classList.add("bad"); });
    const p = $("#admin-pin"); if (p) { p.value = ""; p.focus(); }
  }
}
async function patchOrderStatus(id, status) {
  let updated;
  try { updated = await api("/api/orders/" + id, { method: "PATCH", body: { status } }); }
  catch (e) { toast("Update failed", "err"); return; }
  const ix = S.orders.findIndex(o => o.id === id); if (ix >= 0) S.orders[ix] = updated;
  await render(); adminOrderModal(id);
  const last = (updated.emails || [])[0];
  toast("Status → " + status + (last ? (last.status === "sent" ? " · email sent" : " · email logged") : ""), "ok");
}
function advanceOrder(id) {
  const o = S.orders.find(x => x.id === id); if (!o) return;
  const ix = ORDER_STAGES.indexOf(o.status);
  if (ix < ORDER_STAGES.length - 1) patchOrderStatus(id, ORDER_STAGES[ix + 1]);
}
function saveOrderStatus(id) {
  const o = S.orders.find(x => x.id === id); if (!o) return;
  const v = $("#order-status").value;
  if (v === o.status) { toast("No change", "info"); return; }
  patchOrderStatus(id, v);
}
async function saveLeadStatus(id) {
  const v = $("#lead-status").value;
  let updated;
  try { updated = await api("/api/leads/" + id, { method: "PATCH", body: { status: v } }); }
  catch (e) { toast("Update failed", "err"); return; }
  const ix = S.leads.findIndex(l => l.id === id); if (ix >= 0) S.leads[ix] = updated;
  await render(); toast("Lead updated", "ok");
}
async function saveProduct(id) {
  const g = i => { const el = $("#" + i); return el ? el.value.trim() : ""; };
  const name = g("pe-name");
  if (!name) { toast("Name is required", "err"); return; }
  const data = { name, cat: g("pe-cat") || "General", blurb: g("pe-blurb") || "Quality print, done right.",
    basePrice: +g("pe-price") || 10, minQty: +g("pe-min") || 1, unit: g("pe-unit") || "units",
    setup: +g("pe-setup") || 0, leadDays: +g("pe-lead") || 4, accent: $("#pe-accent").value, step: +g("pe-step") || 1,
    image: state.prodImg || "" };
  try {
    if (id) { const up = await api("/api/products/" + id, { method: "PATCH", body: data }); const ix = S.products.findIndex(p => p.id === id); if (ix >= 0) S.products[ix] = up; toast("Product updated", "ok"); }
    else {
      const np = P("p" + Date.now().toString(36), data.cat, data.name, data.accent, data.blurb,
        { basePrice: data.basePrice, minQty: data.minQty, step: data.step, unit: data.unit, setup: data.setup, leadDays: data.leadDays, icon: "package", image: data.image, qtyPresets: [data.minQty, data.minQty * 2, data.minQty * 5] });
      await api("/api/products", { method: "POST", body: np }); S.products.push(np); toast("Product added", "ok");
    }
  } catch (e) { toast("Save failed", "err"); return; }
  closeModal(); await render();
}
async function delProduct(id) {
  if (!confirm("Delete this product?")) return;
  try { await api("/api/products/" + id, { method: "DELETE" }); } catch (e) { toast("Delete failed", "err"); return; }
  S.products = S.products.filter(p => p.id !== id); await render(); toast("Product deleted", "info");
}
async function saveOffer(id) {
  const g = i => { const el = $("#" + i); return el ? el.value.trim() : ""; };
  const title = g("oe-title"), code = g("oe-code").toUpperCase();
  if (!title || !code) { toast("Title and code are required", "err"); return; }
  const data = { title, desc: g("oe-desc"), code, pct: +g("oe-pct") || 10, tone: $("#oe-tone").value, corporate: !!($("#oe-corp") && $("#oe-corp").checked) };
  try {
    if (id) { const up = await api("/api/offers/" + id, { method: "PATCH", body: data }); const ix = S.offers.findIndex(o => o.id === id); if (ix >= 0) S.offers[ix] = up; toast("Offer updated", "ok"); }
    else { const no = Object.assign({ id: "of" + Date.now().toString(36), active: true }, data); await api("/api/offers", { method: "POST", body: no }); S.offers.push(no); toast("Offer created", "ok"); }
  } catch (e) { toast("Save failed", "err"); return; }
  closeModal(); await render();
}
async function toggleOffer(id) {
  const o = S.offers.find(x => x.id === id); if (!o) return;
  try { await api("/api/offers/" + id, { method: "PATCH", body: { active: !o.active } }); } catch (e) { toast("Failed", "err"); return; }
  o.active = !o.active; await render();
}
async function delOffer(id) {
  if (!confirm("Delete this offer?")) return;
  try { await api("/api/offers/" + id, { method: "DELETE" }); } catch (e) { toast("Delete failed", "err"); return; }
  S.offers = S.offers.filter(o => o.id !== id); await render(); toast("Offer deleted", "info");
}
async function doReset() {
  try { await api("/api/reset", { method: "POST" }); } catch (e) { toast("Reset failed", "err"); return; }
  await loadStore(); try { await ensureAdminData(); } catch (e) {}
  await render(); toast("Demo data reset", "ok");
}

/* ---------------------------------------------------------- *
 *  FIELD INPUT DISPATCH (input/change delegation)
 * ---------------------------------------------------------- */
function handleInput(e) {
  const el = e.target;
  if (el.dataset.field) {
    const f = el.dataset.field;
    if (f === "search") { state.search = el.value; const g = $("#prod-grid"); if (g) { g.innerHTML = productListHTML(); refreshIcons(); initEffects(); } }
    else if (f === "qty") { let v = parseInt(el.value, 10); const p = productById(state.cfg.productId); if (!isNaN(v)) { state.cfg.qty = v; updatePricePanel(); } }
    else if (f.indexOf("co.") === 0) { state.checkout[f.slice(3)] = el.value; }
    else if (f === "pantone") { state.cfg.pantone = el.value; }
    else if (f === "instructions") { state.cfg.instructions = el.value; }
  }
  else if (el.dataset.sfield) { ensureSurvey().a[el.dataset.sfield] = el.value; }
}
function handleChange(e) {
  const el = e.target;
  if (el.id === "file-input" && el.files && el.files.length) {
    uploadArtwork(Array.from(el.files));
  }
  if (el.id === "pe-image-input" && el.files && el.files[0]) {
    uploadProductImage(el.files[0]); el.value = "";
  }
  if (el.id === "survey-file" && el.files && el.files.length) {
    surveyUpload(el.files); el.value = "";
  }
  if (el.dataset.field === "qty") { // clamp on blur/change
    const p = productById(state.cfg.productId);
    let v = parseInt(el.value, 10);
    if (isNaN(v) || v < p.minQty) v = p.minQty;
    state.cfg.qty = v; render();
  }
}

/* ---------------------------------------------------------- *
 *  INTERACTIVE EFFECTS — cursor, magnetic, tilt, reveal, hero
 * ---------------------------------------------------------- */
let revealObs = null;
const fine = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
const reduce = window.matchMedia("(prefers-reduced-motion:reduce)").matches;

function initCursor() {
  if (!fine) return;
  document.body.classList.add("cursor-on");
  const dot = $("#cursor-dot"), ring = $("#cursor-ring");
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  addEventListener("mousemove", e => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`; }, { passive: true });
  (function loop() { rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18; ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`; requestAnimationFrame(loop); })();
  addEventListener("mousedown", () => ring.classList.add("press"));
  addEventListener("mouseup", () => ring.classList.remove("press"));
  document.addEventListener("mouseover", e => {
    const t = e.target.closest("[data-cursor],a,button,input,textarea,select,.opt,.tile,.chip,.card-i");
    ring.classList.toggle("hot", !!t);
    // dark backgrounds → light ring
    const dark = e.target.closest(".hero,#site-footer,.admin-side,.nav,.offer,[style*='navy']");
    ring.classList.toggle("dark", !!dark);
  });
}
function initMagnetic() {
  if (!fine || reduce) return;
  $$(".magnetic").forEach(el => {
    if (el.dataset.mag) return; el.dataset.mag = "1";
    el.addEventListener("mousemove", e => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * 0.25}px,${y * 0.35}px)`;
    });
    el.addEventListener("mouseleave", () => { el.style.transform = ""; });
  });
}
function initTilt() {
  if (!fine || reduce) return;
  $$(".tilt").forEach(el => {
    if (el.dataset.tilt) return; el.dataset.tilt = "1";
    el.addEventListener("mousemove", e => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateX(${-py * 6}deg) rotateY(${px * 8}deg) translateY(-4px)`;
    });
    el.addEventListener("mouseleave", () => { el.style.transform = ""; });
  });
}
function initReveal() {
  if (reduce) { $$(".reveal").forEach(el => el.classList.add("in")); return; }
  if (!revealObs) revealObs = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); revealObs.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal:not(.in)").forEach(el => revealObs.observe(el));
}
function initHero() {
  const hero = $("#hero"); if (!hero || hero.dataset.heroInit) return;
  hero.dataset.heroInit = "1";
  const ghosts = $$(".hero-ghost", hero);
  if (!ghosts.length) return;
  const dirs = [[-1, -0.55], [1, 0.7], [0.15, -1]];   // C, M, Y plate drift directions
  const INTRO = 1600;                                  // ms for plates to pull into register
  let tx = 0, ty = 0, cx = 0, cy = 0;
  if (fine && !reduce) {
    hero.addEventListener("mousemove", e => { const r = hero.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; }, { passive: true });
    hero.addEventListener("mouseleave", () => { tx = 0; ty = 0; });
  }
  const t0 = performance.now();
  (function loop(now) {
    if (!hero.isConnected) return;                       // stop once navigated away
    const e = now - t0;
    let intro = reduce ? 0 : (e < INTRO ? 1 - e / INTRO : 0);
    intro *= intro;                                      // ease-in finish → snaps cleanly into register
    cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07;
    const idle = reduce ? 0 : Math.sin(e / 1500) * 1.4;
    ghosts.forEach((g, i) => {
      const d = dirs[i], spread = idle + intro * 64;
      g.style.transform = `translate(${(cx * 18 + d[0] * spread).toFixed(2)}px,${(cy * 18 + d[1] * spread).toFixed(2)}px)`;
    });
    requestAnimationFrame(loop);
  })(t0);
}
function initEffects() { initMagnetic(); initTilt(); initReveal(); initHero(); }

let ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    const sc = window.scrollY;
    const h = document.documentElement.scrollHeight - innerHeight;
    const prog = $("#scroll-progress"); if (prog) prog.style.width = (h > 0 ? (sc / h) * 100 : 0) + "%";
    // ambient orbs drift
    $$(".orb").forEach((o, i) => { o.style.transform = `translateY(${sc * (0.04 + i * 0.02)}px)`; });
    // hero scroll choreography
    const hero = $(".hero");
    if (hero && !reduce) {
      const hh = hero.offsetHeight - innerHeight;
      const p = Math.max(0, Math.min(1, sc / (hh || 1)));
      const content = $(".hero-content"), seal = $(".hero-seal");
      if (content) { content.style.transform = `translateY(${p * -60}px) scale(${1 - p * 0.12})`; content.style.opacity = String(1 - p * 1.1); }
      if (seal) { seal.style.transform = `translate(-50%,-50%) scale(${1 + p * 0.6}) rotate(${p * 22}deg)`; seal.style.opacity = String(0.08 + p * 0.05); }
    }
    ticking = false;
  });
}

/* ---------------------------------------------------------- *
 *  INIT
 * ---------------------------------------------------------- */
async function init() {
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-action]");
    if (el) {
      const a = el.dataset.action;
      if (a === "modal-bg") { if (e.target === el) closeModal(); }   // backdrop only — never swallow/prevent clicks on dialog contents (e.g. file inputs)
      else if (a === "viewer-bg") { if (e.target === el) closeViewer(); }   // image viewer backdrop
      else { if (a !== "go" || el.tagName !== "A") e.preventDefault(); handleAction(a, el.dataset, el); }
    }
    // close mobile nav when clicking a nav link
    if (state.mobileNav && e.target.closest(".nav-links a")) { closeNav(); }
  });
  document.addEventListener("input", handleInput);
  document.addEventListener("change", handleChange);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeViewer(); closeModal(); }
    if (e.key === "Enter" && ($("#admin-pin") === document.activeElement || $("#admin-user") === document.activeElement)) adminLogin2();
    if (e.key === "Enter" && $("#track-input") === document.activeElement) { const v = $("#track-input").value.trim().toUpperCase(); if (v) go("#/order/" + v); }
  });
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("hashchange", render);
  initTheme();
  initCursor();
  await loadStore();
  if (state.backendDown) toast("Backend offline — run: node server.js", "info");
  await render();
  onScroll();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
