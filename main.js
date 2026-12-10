/* -------------------------------------------------------------------------- */
/*                                   main.js                                  */
/* -------------------------------------------------------------------------- */
/*                            Author: Archie Adams                            */
/* -------------------------------------------------------------------------- */
/*        The editor: state, history, events, key dialog and the outputs.     */
/* -------------------------------------------------------------------------- */

"use strict";

const STORAGE_KEY = "ksmm-document";
const INTRO_KEY = "ksmm-hide-introduction";
const HISTORY_LIMIT = 50;
const IMAGE_SIZE = 128; // Longest side of a stored key image, in pixels.

const $ = (selector, root = document) => root.querySelector(selector);

let doc;
let paint = null;        // null, "none", a colour name or "custom".
let stored = true;       // False when the browser could not autosave.
const activeLayers = {}; // Layer shown for each keyboard, by item id.
const undoStack = [];
const redoStack = [];

/* ---------------------------------- State --------------------------------- */
const itemById = (id) => doc.items.find((item) => item.id === id);

/* Unless chosen, show the plain layer, or else the fullest one. */
function layerOf(keyboard) {
  const size = (layer) => Object.keys(keyboard.layers[layer]).length;
  const used = usedLayers(keyboard);
  return (activeLayers[keyboard.id] ??=
    used.includes("") ? "" : [...used].sort((a, b) => size(b) - size(a))[0] ?? "");
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    stored = true;
  } catch {
    stored = false;
  }
  $("#status").textContent = stored ? "" :
    "This browser could not keep a copy of your work. Use “Save to HTML” before leaving.";
}

/* Every edit goes through here, so that it is undoable and autosaved. */
function change(mutate) {
  const before = JSON.stringify(doc);
  mutate();
  if (JSON.stringify(doc) === before) return false;
  undoStack.push(before);
  if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
  redoStack.length = 0;
  persist();
  updateHistoryButtons();
  return true;
}

function travel(from, to) {
  if (from.length === 0) return;
  to.push(JSON.stringify(doc));
  doc = JSON.parse(from.pop());
  persist();
  render();
}

const undo = () => travel(undoStack, redoStack);
const redo = () => travel(redoStack, undoStack);

function updateHistoryButtons() {
  $('[data-action="undo"]').disabled = undoStack.length === 0;
  $('[data-action="redo"]').disabled = redoStack.length === 0;
}

/* ------------------------------- Editor view ------------------------------ */
const iconButton = (action, icon, label) =>
  el("button", { type: "button", class: "iconButton", "data-item": action, title: label, "aria-label": label }, icon);

const titleButton = (item, tag) =>
  el(tag, {}, el("button", { type: "button", class: "editable", "data-item": "rename", title: "Rename" },
    item.title || "Untitled"));

function renderModifierBar(keyboard) {
  const active = layerOf(keyboard);
  const toggles = MODIFIERS.map((mod) => el("button", {
    type: "button", class: "toggle", "data-modifier": mod.id,
    "aria-pressed": String(layerMods(active).includes(mod.id)),
  }, mod.name));

  const chips = usedLayers(keyboard).map((layer) => el("button", {
    type: "button", class: "chip", "data-layer": layer, "aria-pressed": String(layer === active),
  }, `${layerName(layer) || "No modifiers"} (${Object.keys(keyboard.layers[layer]).length})`));

  return el("div", { class: "modifierBar" },
    el("span", { class: "barLabel" }, "Modifiers:"), ...toggles,
    chips.length > 0 && el("span", { class: "barLabel" }, "Layers in use:"), ...chips,
  );
}

function renderShortcutEditor(item) {
  const linked = Boolean(item.keyboardId && itemById(item.keyboardId));
  const rows = item.rows.map((row, index) => {
    const picture = row.image && el("img", { src: row.image, alt: "" });
    /* Rows taken from a keyboard are edited on the keyboard. */
    if (linked && row.auto) {
      return el("tr", { "data-row": index },
        el("td", {}, row.keys), el("td", {}, picture, row.action), el("td", {}));
    }
    return el("tr", { "data-row": index },
      el("td", {}, el("input", { type: "text", "data-field": "keys", value: row.keys,
        placeholder: "Ctrl + K, Ctrl + C", "aria-label": "Keys" })),
      el("td", {}, picture, el("input", { type: "text", "data-field": "action", value: row.action,
        placeholder: "What it does", "aria-label": "Action" })),
      el("td", {}, iconButton("remove-row", "✕", "Remove row")),
    );
  });
  return [
    el("table", { class: "shortcutTable" },
      el("thead", {}, el("tr", {}, el("th", {}, "Keys"), el("th", {}, "Action"), el("th", {}))),
      el("tbody", {}, ...rows)),
    el("button", { type: "button", class: "toggle", "data-item": "add-row" }, "Add row"),
    linked && el("p", { class: "hint" },
      "Filled from a keyboard: after changing its keys, press “Add Shortcut List” to update. " +
      "Rows you add here are kept."),
  ];
}

function renderItem(item) {
  const controls = el("div", { class: "itemControls" },
    item.type === "keyboard" && el("button", {
      type: "button", class: "toggle", "data-item": "numpad", "aria-pressed": String(item.numpad),
    }, "Number pad"),
    iconButton("up", "△", "Move up"),
    iconButton("down", "▽", "Move down"),
    iconButton("duplicate", "⧉", "Duplicate"),
    iconButton("delete", "🚮", "Delete"),
  );

  const head = el("div", { class: "itemHead" },
    titleButton(item, item.type === "section" ? "h2" : "h3"), controls);

  const body =
    item.type === "keyboard" ? [renderModifierBar(item), renderKeyboard(item, layerOf(item), true)] :
    item.type === "shortcuts" ? renderShortcutEditor(item) :
    [el("hr", { class: "sectionDivider" })];

  return el("li", { "data-id": item.id }, head, ...body);
}

/* Shrink keyboards that are wider than the page. */
function fitKeyboards() {
  const width = $("#KeyboardTable").clientWidth;
  for (const keyboard of document.querySelectorAll("#KeyboardTable .keyboard")) {
    keyboard.style.zoom = "";
    const natural = keyboard.offsetWidth;
    if (natural > width && width > 0) keyboard.style.zoom = width / natural;
  }
}

function render() {
  $("#loadedFileHeader").textContent = doc.filename + ".html";
  $("#KeyboardTable").replaceChildren(...doc.items.map(renderItem));
  fitKeyboards();
  updateHistoryButtons();
}

/* Redraw one item, keeping keyboard focus on the same control. */
function refreshItem(id) {
  const old = $(`#KeyboardTable > li[data-id="${id}"]`);
  const focused = old.contains(document.activeElement) ? document.activeElement : null;
  const attribute = focused &&
    ["data-code", "data-modifier", "data-layer", "data-item"].find((name) => focused.hasAttribute(name));

  const fresh = renderItem(itemById(id));
  old.replaceWith(fresh);
  fitKeyboards();
  if (attribute) $(`[${attribute}="${focused.getAttribute(attribute)}"]`, fresh)?.focus({ preventScroll: true });
}

/* ------------------------------- Key editing ------------------------------ */
const dialog = $("#keyEditor");
let editing = null; // { id, layer, code, image }

function showPreview(image) {
  editing.image = image;
  $("#imagePreview").hidden = !image;
  if (image) $("#imagePreview").src = image;
  else $("#imagePreview").removeAttribute("src");
  $("#removeImage").disabled = !image;
}

function openEditor(keyboard, code) {
  const layer = layerOf(keyboard);
  const entry = getEntry(keyboard, layer, code);
  editing = { id: keyboard.id, layer, code };

  const legend = keyboard.legends[code] ?? KEY_LEGENDS.get(code);
  $("#keyEditorTitle").textContent =
    [layerName(layer), keyName(keyboard, code)].filter(Boolean).join(" + ");
  $("#keyText").value = entry.text ?? "";
  $("#keyLegend").value = legend;

  const custom = entry.colour?.startsWith("#");
  if (custom) $("#keyColour").value = entry.colour;
  const choice = custom ? "custom" : entry.colour ?? "";
  $(`input[name="colour"][value="${choice}"]`).checked = true;

  $("#imageInput").value = "";
  showPreview(entry.image ?? "");
  dialog.showModal();
  $("#keyText").select();
}

function closeEditor() {
  const { id, code } = editing;
  dialog.close();
  editing = null;
  $(`#KeyboardTable > li[data-id="${id}"] [data-code="${code}"]`)?.focus({ preventScroll: true });
}

function saveKey() {
  const { id, layer, code, image } = editing;
  const choice = $('input[name="colour"]:checked').value;
  const legend = $("#keyLegend").value;

  const changed = change(() => {
    const keyboard = itemById(id);
    setEntry(keyboard, layer, code, {
      text: $("#keyText").value.trim(),
      colour: choice === "custom" ? $("#keyColour").value : choice,
      image,
    });
    if (legend && legend !== KEY_LEGENDS.get(code)) keyboard.legends[code] = legend;
    else delete keyboard.legends[code];
  });
  if (changed) refreshItem(id);
  closeEditor();
}

/* Scale an image file down and return it as a data URL, so it travels with the document. */
async function readKeyImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const width = image.naturalWidth || IMAGE_SIZE;
    const height = image.naturalHeight || IMAGE_SIZE;
    let scale = IMAGE_SIZE / Math.max(width, height);
    if (file.type !== "image/svg+xml") scale = Math.min(1, scale);

    const canvas = el("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

const imageFile = (files) => [...(files ?? [])].find((file) => file.type.startsWith("image/"));

async function loadImage(file, use) {
  try {
    use(await readKeyImage(file));
  } catch {
    alert("That image could not be read.");
  }
}

/* The editor may have been closed or reused while the image was loading. */
function setDialogImage(file) {
  const target = editing;
  loadImage(file, (image) => { if (editing === target) showPreview(image); });
}

$("#keyForm").addEventListener("submit", (event) => {
  event.preventDefault();
  saveKey();
});
$("#keyText").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    saveKey();
  }
});
$("#cancelKey").addEventListener("click", closeEditor);
$("#clearKey").addEventListener("click", () => {
  $("#keyText").value = "";
  $('input[name="colour"][value=""]').checked = true;
  $("#keyLegend").value = KEY_LEGENDS.get(editing.code);
  showPreview("");
  saveKey();
});
$("#keyColour").addEventListener("input", () => { $('input[name="colour"][value="custom"]').checked = true; });
$("#imageInput").addEventListener("change", (event) => {
  const file = imageFile(event.target.files);
  if (file) setDialogImage(file);
});
$("#removeImage").addEventListener("click", () => {
  $("#imageInput").value = "";
  showPreview("");
});
dialog.addEventListener("paste", (event) => {
  const file = imageFile(event.clipboardData?.files);
  if (file) {
    event.preventDefault();
    setDialogImage(file);
  }
});
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeEditor();
});

/* -------------------------------- Painting -------------------------------- */
function setPaint(colour) {
  paint = colour;
  for (const button of document.querySelectorAll("[data-colour]")) {
    button.setAttribute("aria-pressed", String(button.dataset.colour === paint));
  }
  document.body.classList.toggle("painting", paint !== null);
}

function paintKey(keyboard, code) {
  const colour = paint === "none" ? "" : paint === "custom" ? $("#paintColour").value : paint;
  const layer = layerOf(keyboard);
  if (change(() => setEntry(keyboard, layer, code, { colour }))) refreshItem(keyboard.id);
}

/* ------------------------------- Item actions ----------------------------- */
function rename(item) {
  const title = prompt("Please enter a new name.", item.title);
  if (title !== null && change(() => { item.title = title.trim(); })) refreshItem(item.id);
}

function moveItem(item, step) {
  const from = doc.items.indexOf(item);
  const to = from + step;
  if (to < 0 || to >= doc.items.length) return;
  change(() => doc.items.splice(to, 0, ...doc.items.splice(from, 1)));
  render();
  $(`li[data-id="${item.id}"] [data-item="${step < 0 ? "up" : "down"}"]`).focus();
}

function duplicateItem(item) {
  const copy = structuredClone(item);
  copy.id = newId();
  copy.title = `${item.title} (copy)`;
  delete copy.keyboardId; // A copied list is edited by hand.
  delete copy.autoTitle;
  if (item.id in activeLayers) activeLayers[copy.id] = activeLayers[item.id];
  change(() => doc.items.splice(doc.items.indexOf(item) + 1, 0, copy));
  render();
}

function deleteItem(item) {
  if (!confirm(`Delete “${item.title || "Untitled"}”?`)) return;
  change(() => doc.items.splice(doc.items.indexOf(item), 1));
  render();
}

function addItem(item) {
  change(() => doc.items.push(item));
  render();
  $(`#KeyboardTable > li[data-id="${item.id}"]`).scrollIntoView({ block: "nearest" });
}

const itemActions = {
  rename,
  up: (item) => moveItem(item, -1),
  down: (item) => moveItem(item, 1),
  duplicate: duplicateItem,
  delete: deleteItem,
  numpad: (item) => {
    change(() => { item.numpad = !item.numpad; });
    refreshItem(item.id);
  },
  "add-row": (item) => {
    change(() => item.rows.push({ keys: "", action: "" }));
    refreshItem(item.id);
    $(`li[data-id="${item.id}"] tbody tr:last-child input`).focus();
  },
  "remove-row": (item, button) => {
    change(() => item.rows.splice(Number(button.closest("tr").dataset.row), 1));
    refreshItem(item.id);
  },
};

$("#KeyboardTable").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const item = itemById(button.closest("li").dataset.id);
  const { code, modifier, layer, item: action } = button.dataset;

  if (code !== undefined) {
    if (paint === null) openEditor(item, code);
    else paintKey(item, code);
  } else if (modifier !== undefined) {
    const mods = layerMods(layerOf(item));
    activeLayers[item.id] = layerId(mods.includes(modifier) ?
      mods.filter((m) => m !== modifier) : [...mods, modifier]);
    refreshItem(item.id);
  } else if (layer !== undefined) {
    activeLayers[item.id] = layer;
    refreshItem(item.id);
  } else if (action) {
    itemActions[action](item, button);
  }
});

/* Shortcut list cells are saved as they are left, without redrawing. */
$("#KeyboardTable").addEventListener("change", (event) => {
  const { field } = event.target.dataset;
  if (!field) return;
  const item = itemById(event.target.closest("li").dataset.id);
  const row = Number(event.target.closest("tr").dataset.row);
  change(() => { item.rows[row][field] = event.target.value; });
});

/* Dropping an image file on a key puts it on that key. */
const keyUnder = (event) =>
  event.dataTransfer.types.includes("Files") && event.target.closest("#KeyboardTable .key");

document.addEventListener("dragover", (event) => {
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault(); // Also stops the browser opening a file dropped outside a key.
  event.dataTransfer.dropEffect = keyUnder(event) || dialog.open ? "copy" : "none";
});

document.addEventListener("drop", (event) => {
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  const file = imageFile(event.dataTransfer.files);
  if (!file) return;
  if (dialog.open) {
    setDialogImage(file);
    return;
  }
  const key = keyUnder(event);
  if (!key) return;
  const { id } = key.closest("li").dataset;
  const layer = layerOf(itemById(id));
  const { code } = key.dataset;
  loadImage(file, (image) => {
    const keyboard = itemById(id);
    if (keyboard && change(() => setEntry(keyboard, layer, code, { image }))) refreshItem(id);
  });
});

/* ------------------------------ Shortcut lists ---------------------------- */
let noticeTimer;
function notify(message) {
  $("#notice").textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $("#notice").textContent = ""; }, 5000);
}

/* Make or refresh the list of every keyboard. */
function updateShortcutLists() {
  const added = [];
  const updated = [];
  change(() => {
    for (const keyboard of doc.items.filter((item) => item.type === "keyboard")) {
      const rows = shortcutRows(keyboard);
      const title = `${keyboard.title || "Keyboard"} — shortcuts`;
      const lists = doc.items.filter((item) => item.keyboardId === keyboard.id);

      if (lists.length === 0 && rows.length > 0) {
        const list = { ...createShortcutList(title), rows, keyboardId: keyboard.id, autoTitle: title };
        doc.items.splice(doc.items.indexOf(keyboard) + 1, 0, list);
        added.push(list.id);
      }
      for (const list of lists) {
        const before = JSON.stringify(list);
        list.rows = [...rows, ...list.rows.filter((row) => !row.auto)];
        if (list.title === list.autoTitle) list.title = list.autoTitle = title; // Unless renamed.
        if (JSON.stringify(list) !== before) updated.push(list.id);
      }
    }
  });

  const counts = [added.length && `${added.length} added`, updated.length && `${updated.length} updated`]
    .filter(Boolean);
  const anyList = doc.items.some((item) => item.keyboardId && itemById(item.keyboardId));
  notify(counts.length ? `Shortcut lists: ${counts.join(", ")}.` :
    anyList ? "Shortcut lists are already up to date." :
    "No shortcuts yet: give some keys a text or an image first.");

  const [first] = [...added, ...updated];
  if (first) {
    render();
    $(`#KeyboardTable > li[data-id="${first}"]`).scrollIntoView({ block: "start" });
  }
}

/* --------------------------------- Outputs -------------------------------- */
const fileName = (extension) => (doc.filename.replace(/[\\/:*?"<>|]+/g, "-") || "New-Set") + extension;

const outputPage = () => [
  el("h1", {}, "Keyboard Shortcut Map Maker"),
  el("h2", { id: "loadedFileHeader" }, doc.filename + ".html"),
];

async function saveToHtml() {
  let styles;
  try {
    styles = await Promise.all(["site.css", "keyboard.css", "key-colours.css", "print.css"].map(async (path) => {
      const response = await fetch(path);
      if (!response.ok) throw new Error(path);
      return response.text();
    }));
  } catch {
    alert("The style sheets could not be read. Open the site through a web server (not as a local file) to save.");
    return;
  }

  const page = document.implementation.createHTMLDocument(doc.filename + ".html");
  page.documentElement.lang = "en-GB";
  page.head.prepend(
    el("meta", { charset: "UTF-8" }),
    el("meta", { name: "viewport", content: "width=device-width, initial-scale=1.0" }),
  );
  page.head.append(...styles.map((css) => el("style", {}, css)));
  page.body.className = "export";
  const [heading, name] = outputPage();
  page.body.append(el("header", {}, heading, name), el("main", { class: "bodyStyle" }, renderOutput(doc)));

  /* The editable copy. "<" is escaped so that no text can close the script. */
  const data = el("script", { type: "application/json", id: "ksmm-data" });
  data.textContent = JSON.stringify(doc).replace(/</g, "\\u003c");
  page.body.append(data);

  const comment = "<!-- This file was made using Keyboard Shortcut Map Maker. Load it in the app to edit it. -->";
  const html = `<!DOCTYPE html>\n${comment}\n${page.documentElement.outerHTML}\n`;
  saveAs(new Blob([html], { type: "text/html;charset=utf-8" }), fileName(".html"));
}

async function saveToPng() {
  const sheet = el("div", { class: "export sheet" }, ...outputPage(), renderOutput(doc));
  const holder = el("div", { class: "offscreen" }, sheet);
  document.body.append(holder);
  try {
    await Promise.all([...sheet.querySelectorAll("img")].map((image) => image.decode().catch(() => {})));
    const { offsetWidth: width, offsetHeight: height } = sheet;
    const scale = Math.min(2, 16000 / Math.max(width, height)); // Browsers limit canvas size.
    const blob = await domtoimage.toBlob(sheet, {
      bgcolor: "#ffffff",
      width: width * scale,
      height: height * scale,
      style: { transform: `scale(${scale})`, transformOrigin: "top left", width: width + "px" },
    });
    saveAs(blob, fileName(".png"));
  } catch {
    alert("The image could not be made.");
  } finally {
    holder.remove();
  }
}

const leaveField = () => {
  if (document.activeElement?.dataset.field) document.activeElement.blur();
};

function preparePrint() {
  leaveField();
  $("#printArea")?.remove();
  document.body.append(el("div", { id: "printArea", class: "export" }, ...outputPage(), renderOutput(doc)));
}

window.addEventListener("beforeprint", preparePrint);
window.addEventListener("afterprint", () => $("#printArea")?.remove());

/* ------------------------------- Page actions ----------------------------- */
function replaceDoc(next) {
  change(() => { doc = next; });
  render();
}

$("#inputfile").addEventListener("change", async (event) => {
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  try {
    replaceDoc(parseSavedFile(await file.text()));
  } catch {
    alert("That file is not a Keyboard Shortcut Map Maker file.");
  }
  input.value = ""; // So that choosing the same file again loads it again.
});

const pageActions = {
  load: () => $("#inputfile").click(),
  new: () => {
    if (!confirm("Start a new set? You can bring the current one back with Undo.")) return;
    replaceDoc(createDoc("New-Set", [createKeyboard()]));
  },
  "save-html": saveToHtml,
  "save-png": saveToPng,
  print: () => window.print(),
  undo,
  redo,
  "add-section": () => addItem(createSection()),
  "add-keyboard": () => addItem(createKeyboard()),
  "add-shortcuts": updateShortcutLists,
  top: () => window.scrollTo({ top: 0 }),
};

document.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action) pageActions[action]();
});

for (const button of document.querySelectorAll("[data-colour]")) {
  button.addEventListener("click", () =>
    setPaint(paint === button.dataset.colour ? null : button.dataset.colour));
}

function tintCustomButton() {
  const button = $('[data-colour="custom"]');
  button.style.setProperty("--key-colour", $("#paintColour").value);
  button.style.setProperty("--key-text", textColourFor($("#paintColour").value));
}
$("#paintColour").addEventListener("input", () => {
  tintCustomButton();
  setPaint("custom");
});
tintCustomButton();

$("#loadedFileHeader").addEventListener("click", () => {
  const name = prompt("Please enter a new filename.", doc.filename);
  const filename = name?.trim().replace(/\.html$/i, "");
  if (filename && change(() => { doc.filename = filename; })) render();
});

document.addEventListener("keydown", (event) => {
  if (dialog.open || event.target.closest?.("input, textarea")) return;
  const key = event.key.toLowerCase();
  if (key === "escape") {
    setPaint(null);
  } else if ((event.ctrlKey || event.metaKey) && (key === "z" || key === "y")) {
    event.preventDefault();
    if (key === "y" || event.shiftKey) redo();
    else undo();
  }
});

function showIntroduction(show) {
  $("#introduction").classList.toggle("hidden", !show);
  $("#open-introduction").classList.toggle("hidden", show);
}
function rememberIntroduction(show) {
  showIntroduction(show);
  try { localStorage.setItem(INTRO_KEY, show ? "" : "1"); } catch { /* Only a preference. */ }
}
$("#close-introduction").addEventListener("click", () => rememberIntroduction(false));
$("#open-introduction").addEventListener("click", () => rememberIntroduction(true));

window.addEventListener("resize", fitKeyboards);

/* Work is autosaved, so only warn when that was not possible. */
window.addEventListener("beforeunload", (event) => {
  leaveField();
  if (!stored) event.preventDefault();
});

/* ---------------------------------- Start --------------------------------- */
function restore() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return sanitizeDoc(JSON.parse(saved));
  } catch {
    /* Storage unavailable or unreadable: start from the example. */
  }
  return exampleDoc();
}

doc = restore();
try { showIntroduction(!localStorage.getItem(INTRO_KEY)); } catch { /* Keep it shown. */ }
render();
