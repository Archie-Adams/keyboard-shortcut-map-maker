/* -------------------------------------------------------------------------- */
/*                                  model.js                                  */
/* -------------------------------------------------------------------------- */
/*      The document: what is autosaved, undone, saved to HTML and loaded.    */
/*                                                                            */
/*  { app, version, filename, items: [ item ] }                               */
/*    section   { id, type, title }                                           */
/*    keyboard  { id, type, title, numpad, legends: { code: string },         */
/*                layers: { layerId: { code: { text, colour, image } } } }    */
/*    shortcuts { id, type, title, rows: [ { keys, action, image?, auto? } ], */
/*                keyboardId?, autoTitle? }                                   */
/*  A list with a keyboardId was made from that keyboard: its "auto" rows are */
/*  replaced when it is updated, other rows are kept.                         */
/*  A layer id is "" (no modifiers) or modifier ids joined, e.g. "ctrl+alt". */
/* -------------------------------------------------------------------------- */

"use strict";

const APP_ID = "keyboard-shortcut-map-maker";
const DOC_VERSION = 2;
const COLOURS = ["coral", "blue", "navy", "green", "orange"];

/* Old files labelled the up and down arrow keys with these codes. */
const LEGACY_CODES = { Numpad3: "ArrowUp", ArrowUp: "ArrowDown" };

const newId = () => Math.random().toString(36).slice(2, 10);

/* --------------------------------- Layers --------------------------------- */
const layerId = (mods) => MODIFIERS.filter((m) => mods.includes(m.id)).map((m) => m.id).join("+");
const layerMods = (id) => (id ? id.split("+") : []);
const layerName = (id) =>
  layerMods(id).map((mod) => MODIFIERS.find((m) => m.id === mod).name).join(" + ");

/* Layers holding at least one key, fewest modifiers first. */
function usedLayers(keyboard) {
  return Object.keys(keyboard.layers)
    .filter((id) => Object.keys(keyboard.layers[id]).length > 0)
    .sort((a, b) => layerMods(a).length - layerMods(b).length || a.localeCompare(b));
}

function getEntry(keyboard, layer, code) {
  return keyboard.layers[layer]?.[code] ?? {};
}

/* Merge changes into a key, dropping entries and layers that end up empty. */
function setEntry(keyboard, layer, code, changes) {
  const entry = { ...getEntry(keyboard, layer, code), ...changes };
  for (const field of ["text", "colour", "image"]) {
    if (!entry[field]) delete entry[field];
  }
  const keys = (keyboard.layers[layer] ??= {});
  if (Object.keys(entry).length > 0) keys[code] = entry;
  else delete keys[code];
  if (Object.keys(keys).length === 0) delete keyboard.layers[layer];
}

/* ------------------------------ Shortcut lists ---------------------------- */
/* Keycap legends that do not read well in a shortcut. */
const KEY_NAMES = { Space: "Space", ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right" };

/* How a key is called in a shortcut, e.g. "Q", "[" or "Num 7". */
function keyName(keyboard, code) {
  const name = keyboard.legends[code] ?? KEY_NAMES[code] ?? KEY_LEGENDS.get(code).split(" ")[0];
  return code.startsWith("Numpad") ? "Num " + name : name;
}

/* Rows are always built here, so that equal rows compare equal as JSON. */
const shortcutRow = (raw) => ({
  keys: asText(raw?.keys),
  action: asText(raw?.action),
  ...(isImage(raw?.image) && { image: raw.image }),
  ...(raw?.auto === true && { auto: true }),
});

/* One row for each drawn key with a text or an image, by layer then position. */
function shortcutRows(keyboard) {
  const undrawn = new Set(keyboard.numpad ? [] : NUMPAD_KEYS.map(([code]) => code));
  const codes = [...KEY_LEGENDS.keys()].filter((code) => !undrawn.has(code));
  return usedLayers(keyboard).flatMap((layer) => codes.flatMap((code) => {
    const { text, image } = getEntry(keyboard, layer, code);
    if (!text && !image) return [];
    const keys = [layerName(layer), keyName(keyboard, code)].filter(Boolean).join(" + ");
    return [shortcutRow({ keys, action: text, image, auto: true })];
  }));
}

/* ------------------------------ Constructors ------------------------------ */
const createSection = (title = "Section divider") => ({ id: newId(), type: "section", title });
const createKeyboard = (title = "Keyboard") =>
  ({ id: newId(), type: "keyboard", title, numpad: true, legends: {}, layers: {} });
const createShortcutList = (title = "Shortcut list") =>
  ({ id: newId(), type: "shortcuts", title, rows: [{ keys: "", action: "" }] });

/* -------------------------------- Validation ------------------------------ */
/* Loaded files may come from anyone, so only known, well typed data is kept. */
const asText = (value, max = 500) => (typeof value === "string" ? value.slice(0, max) : "");
const isColour = (value) => COLOURS.includes(value) || /^#[0-9a-f]{6}$/i.test(value);
const isId = (value) => typeof value === "string" && /^[a-z0-9]{1,16}$/.test(value);
const isImage = (value) =>
  typeof value === "string" && /^data:image\/(png|jpeg|gif|webp|svg\+xml)[;,]/.test(value);

function sanitizeKeyboard(raw) {
  const keyboard = createKeyboard(asText(raw.title));
  keyboard.numpad = raw.numpad === true;

  for (const [code, legend] of Object.entries(raw.legends ?? {})) {
    if (KEY_LEGENDS.has(code) && asText(legend)) keyboard.legends[code] = asText(legend, 20);
  }
  for (const [layer, keys] of Object.entries(raw.layers ?? {})) {
    if (layerId(layerMods(layer)) !== layer) continue;
    for (const [code, entry] of Object.entries(keys ?? {})) {
      if (!KEY_LEGENDS.has(code)) continue;
      setEntry(keyboard, layer, code, {
        text: asText(entry?.text),
        colour: isColour(entry?.colour) ? entry.colour : "",
        image: isImage(entry?.image) ? entry.image : "",
      });
    }
  }
  return keyboard;
}

function sanitizeItem(raw) {
  let item;
  if (raw?.type === "section") item = createSection(asText(raw.title));
  else if (raw?.type === "keyboard") item = sanitizeKeyboard(raw);
  else if (raw?.type === "shortcuts") {
    item = createShortcutList(asText(raw.title));
    item.rows = (Array.isArray(raw.rows) ? raw.rows : []).map(shortcutRow);
  } else return null;

  if (isId(raw.id)) item.id = raw.id;
  if (item.type === "shortcuts" && isId(raw.keyboardId)) {
    item.keyboardId = raw.keyboardId;
    item.autoTitle = asText(raw.autoTitle);
  }
  return item;
}

const createDoc = (filename, items) => ({ app: APP_ID, version: DOC_VERSION, filename, items });

function sanitizeDoc(raw) {
  if (!Array.isArray(raw?.items)) throw new Error("Not a keyboard map.");
  const items = raw.items.map(sanitizeItem).filter(Boolean);
  const ids = new Set();
  for (const item of items) {
    if (ids.has(item.id)) item.id = newId();
    ids.add(item.id);
  }
  return createDoc(asText(raw.filename, 120) || "New-Set", items);
}

const exampleDoc = () => sanitizeDoc({ filename: "Example", items: structuredClone(EXAMPLE_ITEMS) });

/* ------------------------------- File loading ----------------------------- */
/* Files saved before version 2 hold the data only as page markup. */
function parseLegacyPage(page) {
  const table = page.querySelector("#KeyboardTable");
  if (!table) throw new Error("Not a keyboard map.");

  const clean = (node) => (node?.textContent ?? "").replace(/^✎/, "").replace(/\s+/g, " ").trim();

  const items = [...table.children].map((li) => {
    if (!li.querySelector(".keyboard")) return createSection(clean(li.querySelector("h2")));

    const keyboard = createKeyboard(clean(li.querySelector("h3")));
    keyboard.numpad = false;
    for (const key of li.querySelectorAll(".keyboard [data-key]")) {
      const raw = key.dataset.key;
      const code = Object.hasOwn(LEGACY_CODES, raw) ? LEGACY_CODES[raw] : raw;
      if (!KEY_LEGENDS.has(code)) continue;

      const text = clean(key.querySelector(".userText"));
      const colour = COLOURS.find((c) => key.classList.contains("key--colour--" + c));
      /* Some keys appear twice (e.g. Escape), so never overwrite with nothing. */
      if (text) setEntry(keyboard, "", code, { text });
      if (colour) setEntry(keyboard, "", code, { colour });
    }
    return keyboard;
  });

  const filename = clean(page.querySelector("#loadedFileHeader")).replace(/\.html$/i, "");
  return createDoc(filename || "Loaded-Set", items);
}

/* DOMParser never runs scripts or loads resources from the file being read. */
function parseSavedFile(text) {
  const page = new DOMParser().parseFromString(text, "text/html");
  const data = page.querySelector("script#ksmm-data");
  return data ? sanitizeDoc(JSON.parse(data.textContent)) : parseLegacyPage(page);
}
