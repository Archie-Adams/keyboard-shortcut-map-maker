/* -------------------------------------------------------------------------- */
/*                                  render.js                                 */
/* -------------------------------------------------------------------------- */
/*  Builds DOM from the document. The editor and every output (saved HTML,    */
/*  PNG, print) draw keyboards with renderKeyboard(), so they cannot differ.  */
/* -------------------------------------------------------------------------- */

"use strict";

/* Create an element. Strings are always added as text, never as HTML. */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (name === "class") node.className = value;
    else node.setAttribute(name, value === true ? "" : value);
  }
  node.append(...children.filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

/* Readable text colour for a custom key colour. */
function textColourFor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#06112e" : "#f7f6f4";
}

/* ---------------------------------- Keys ---------------------------------- */
function renderKey(keyboard, layer, [code, legend], extraClass, interactive) {
  const entry = getEntry(keyboard, layer, code);
  const shownLegend = keyboard.legends[code] ?? legend;
  const modifier = MODIFIERS.find((m) => m.code === code);
  const held = modifier && layerMods(layer).includes(modifier.id);

  const classes = ["key", extraClass];
  if (entry.colour?.startsWith("#")) classes.push("key--colour--custom");
  else if (entry.colour) classes.push("key--colour--" + entry.colour);
  else if (held) classes.push("key--colour--coral");

  const key = el(interactive ? "button" : "div", {
    class: classes.filter(Boolean).join(" "),
    type: interactive ? "button" : null,
    "data-code": code,
    title: interactive ? entry.text || null : null,
    "aria-label": interactive ? [shownLegend || code, entry.text].filter(Boolean).join(": ") : null,
  },
    el("span", { class: "legend" }, shownLegend),
    entry.image && el("img", { class: "keyImage", src: entry.image, alt: "" }),
    el("span", { class: "userText" }, entry.text ?? ""),
  );

  if (entry.colour?.startsWith("#")) {
    key.style.setProperty("--key-colour", entry.colour);
    key.style.setProperty("--key-text", textColourFor(entry.colour));
  }
  return key;
}

/* -------------------------------- Keyboards ------------------------------- */
function renderMainBlock(keyboard, layer, interactive) {
  const rows = MAIN_ROWS.map((row) => {
    if (row.length === 0) return el("div", { class: "keyboard__row keyboard__row--spacer" });
    return el("div", { class: "keyboard__row" }, ...row.map((spec) =>
      spec ? renderKey(keyboard, layer, spec, spec[2], interactive) : el("div", { class: "key-gap" })
    ));
  });
  return el("div", { class: "keyboard__section" }, ...rows);
}

function renderGridBlock(keyboard, layer, specs, className, interactive) {
  const keys = specs.map((spec) => {
    const [, , column, row, columnSpan = 1, rowSpan = 1] = spec;
    const key = renderKey(keyboard, layer, spec, columnSpan > 1 || rowSpan > 1 ? "text-center" : "", interactive);
    key.style.gridColumn = `${column} / span ${columnSpan}`;
    key.style.gridRow = `${row} / span ${rowSpan}`;
    return key;
  });
  return el("div", { class: "keyboard__section keyboard__grid " + className }, ...keys);
}

function renderKeyboard(keyboard, layer, interactive) {
  const corners = ["bl", "tl", "tr", "br"].map((c) =>
    el("div", { class: "keyboard__corner keyboard__corner--" + c }));
  return el("div", { class: "keyboard" + (keyboard.numpad ? " has-numpad" : "") },
    ...corners,
    renderMainBlock(keyboard, layer, interactive),
    renderGridBlock(keyboard, layer, NAV_KEYS, "keyboard__grid--nav", interactive),
    keyboard.numpad && renderGridBlock(keyboard, layer, NUMPAD_KEYS, "keyboard__grid--numpad", interactive),
  );
}

/* ----------------------------- Read only output --------------------------- */
function renderShortcutTable(item) {
  const rows = item.rows.filter((row) => row.keys || row.action || row.image);
  return el("table", { class: "shortcutTable" },
    el("thead", {}, el("tr", {}, el("th", {}, "Keys"), el("th", {}, "Action"))),
    el("tbody", {}, ...rows.map((row) => el("tr", {},
      el("td", {}, row.keys),
      el("td", {}, row.image && el("img", { src: row.image, alt: "" }), row.action),
    ))),
  );
}

/* Every layer in use is drawn, each titled with its modifiers. */
function renderOutputItem(item) {
  if (item.type === "section") {
    return [el("li", {}, el("h2", {}, item.title), el("hr", { class: "sectionDivider" }))];
  }
  if (item.type === "shortcuts") {
    return [el("li", {}, el("h3", {}, item.title), renderShortcutTable(item))];
  }
  const layers = usedLayers(item);
  return (layers.length ? layers : [""]).map((layer) =>
    el("li", {},
      el("h3", {}, [item.title, layerName(layer)].filter(Boolean).join(" — ")),
      renderKeyboard(item, layer, false),
    ));
}

const renderOutput = (doc) =>
  el("ol", { id: "KeyboardTable" }, ...doc.items.flatMap(renderOutputItem));
