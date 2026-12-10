/* -------------------------------------------------------------------------- */
/*                                  layout.js                                 */
/* -------------------------------------------------------------------------- */
/*     The keyboard layout, and the example set shown on the first visit.     */
/*         Key codes follow KeyboardEvent.code, except OSLeft (Win).          */
/* -------------------------------------------------------------------------- */

"use strict";

/* The order here is the order modifiers appear in layer ids and names. */
const MODIFIERS = [
  { id: "win", name: "Win", code: "OSLeft" },
  { id: "ctrl", name: "Ctrl", code: "ControlLeft" },
  { id: "alt", name: "Alt", code: "AltLeft" },
  { id: "shift", name: "Shift", code: "ShiftLeft" },
];

/* Main block: [code, legend, extra classes]. null is an empty key sized gap. */
const letters = (text) => [...text].map((c) => ["Key" + c, c]);
const fKeys = (from, to) =>
  Array.from({ length: to - from + 1 }, (_, i) => ["F" + (from + i), "F" + (from + i)]);

const MAIN_ROWS = [
  [["Escape", "ESC"], null, ...fKeys(1, 3), ["F4", "F4", "gap-after"], ...fKeys(5, 8),
    ["F9", "F9", "gap-before"], ...fKeys(10, 12)],
  [], // Narrow spacer row below the function keys.
  [["Backquote", "`"], ...[..."1234567890"].map((d) => ["Digit" + d, d]), ["Minus", "-"], ["Equal", "="],
    ["Backspace", "BACKSPACE", "text-end key--5"]],
  [["Tab", "TAB", "key--3"], ...letters("QWERTYUIOP"), ["BracketLeft", "[ {"], ["BracketRight", "] }"],
    ["Backslash", "\\ |", "text-center key--3"]],
  [["CapsLock", "CAPSLOCK", "key--4"], ...letters("ASDFGHJKL"), ["Semicolon", "; :"], ["Quote", "' \""],
    ["Enter", "ENTER", "text-end key--6"]],
  [["ShiftLeft", "SHIFT", "key--6"], ...letters("ZXCVBNM"), ["Comma", ", <"], ["Period", ". >"],
    ["Slash", "/ ?"], ["ShiftRight", "SHIFT", "text-end key--7"]],
  [["ControlLeft", "CTRL", "text-center key--2"], ["OSLeft", "WIN", "text-center key--2"],
    ["AltLeft", "ALT", "text-center key--2"], ["Space", "", "key--8"], ["AltRight", "ALT", "text-center key--2"],
    ["Function", "FN", "text-center key--2"], ["ContextMenu", "MENU", "text-center key--2"],
    ["ControlRight", "CTRL", "text-center key--2"]],
];

/* Grid blocks: [code, legend, column, row, column span, row span].          */
/* Rows line up with MAIN_ROWS: 1 is the function row, 2 the spacer.         */
const NAV_KEYS = [
  ["PrintScreen", "PRTSC", 1, 1], ["ScrollLock", "SCRLK", 2, 1], ["Pause", "PAUSE", 3, 1],
  ["Insert", "INS", 1, 3], ["Home", "HOME", 2, 3], ["PageUp", "PGUP", 3, 3],
  ["Delete", "DEL", 1, 4], ["End", "END", 2, 4], ["PageDown", "PGDN", 3, 4],
  ["ArrowUp", "△", 2, 6],
  ["ArrowLeft", "◁", 1, 7], ["ArrowDown", "▽", 2, 7], ["ArrowRight", "▷", 3, 7],
];

const NUMPAD_KEYS = [
  ["NumLock", "NUM", 1, 3], ["NumpadDivide", "/", 2, 3], ["NumpadMultiply", "*", 3, 3], ["NumpadSubtract", "-", 4, 3],
  ["Numpad7", "7", 1, 4], ["Numpad8", "8", 2, 4], ["Numpad9", "9", 3, 4], ["NumpadAdd", "+", 4, 4, 1, 2],
  ["Numpad4", "4", 1, 5], ["Numpad5", "5", 2, 5], ["Numpad6", "6", 3, 5],
  ["Numpad1", "1", 1, 6], ["Numpad2", "2", 2, 6], ["Numpad3", "3", 3, 6], ["NumpadEnter", "ENTER", 4, 6, 1, 2],
  ["Numpad0", "0", 1, 7, 2, 1], ["NumpadDecimal", ".", 3, 7],
];

/* Default legend of every key, by code. */
const KEY_LEGENDS = new Map(
  [...MAIN_ROWS.flat().filter(Boolean), ...NAV_KEYS, ...NUMPAD_KEYS].map(([code, legend]) => [code, legend])
);

/* --------------------------------- Example -------------------------------- */
/* Compact form: { code: [text, colour] }. */
const exampleLayer = (keys) =>
  Object.fromEntries(Object.entries(keys).map(([code, [text, colour]]) => [code, { text, colour }]));

const EXAMPLE_ITEMS = [
  { type: "section", title: "Program open hotkeys" },
  {
    type: "keyboard", title: "Open programs and folders", numpad: true,
    layers: {
      "win": exampleLayer({ Backquote: ["WSL Ubuntu", "blue"] }),
      "win+shift": exampleLayer({
        F5: ["E:\\", "green"], F6: ["G:\\", "green"], F7: ["C:\\", "green"], F8: ["F:\\", "green"],
        KeyQ: ["GOG", "blue"], KeyW: ["MS Word", "blue"], KeyT: ["Sublime Text 3", "blue"],
        KeyY: ["YouTube", "blue"], KeyU: ["Duolingo", "blue"], KeyI: ["LinkedIn", "blue"],
        KeyO: ["OneNote", "blue"], KeyP: ["Google Photos", "blue"], KeyA: ["MSI Afterburn", "blue"],
        KeyS: ["Snipping Tool", "navy"], KeyD: ["Discord", "blue"], KeyF: ["MS Teams", "blue"],
        KeyG: ["Gmail", "blue"], KeyH: ["Google Calendar", "blue"], KeyJ: ["Download Folder", "green"],
        KeyK: ["OneDrive Personal", "green"], KeyL: ["OneDrive University", "green"],
        Semicolon: ["Outlook University", "blue"], KeyZ: ["Google Chrome", "blue"],
        KeyC: ["Search Selected", "orange"], KeyV: ["VSCode", "blue"], KeyB: ["GitHub", "blue"],
        KeyN: ["Netflix", "blue"], KeyM: ["Google Maps", "blue"],
      }),
      "win+ctrl+shift": exampleLayer({
        F8: ["D:\\", "green"], KeyQ: ["Steam", "blue"], KeyW: ["Google Docs", "blue"],
        KeyE: ["MS Excel", "blue"], KeyU: ["Udemy", "blue"], KeyI: ["LinkedIn Learning", "blue"],
        KeyP: ["Power Point", "blue"], KeyD: ["My Document", "green"], KeyG: ["Google Drive", "blue"],
        KeyZ: ["Incognito Chrome", "blue"], KeyB: ["Refresh Graphics Drivers", "navy"],
      }),
    },
  },
  { type: "section", title: "Window manipulation hotkeys" },
  {
    type: "keyboard", title: "Window positions", numpad: false,
    layers: {
      "win+alt": exampleLayer({
        Insert: ["Left Third", "orange"], Delete: ["Top Third", "orange"], Home: ["Center Third", "orange"],
        End: ["Middle Third", "orange"], PageUp: ["Right Third", "orange"], PageDown: ["Bottom Third", "orange"],
      }),
      "win+ctrl+alt": exampleLayer({
        PrintScreen: ["Top Left", "orange"], Insert: ["Middle Left", "orange"], Delete: ["Bottom Left", "orange"],
        ScrollLock: ["Top Center", "orange"], Home: ["Middle Center", "orange"], End: ["Bottom Center", "orange"],
        Pause: ["Top Right", "orange"], PageUp: ["Middle Right", "orange"], PageDown: ["Bottom Right", "orange"],
      }),
    },
  },
  {
    type: "shortcuts", title: "Key sequences",
    rows: [
      { keys: "Ctrl + K, Ctrl + C", action: "Comment selected lines" },
      { keys: "Ctrl + K, Ctrl + U", action: "Uncomment selected lines" },
    ],
  },
];
