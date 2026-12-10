# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static, client-side tool for drawing keyboard shortcut maps. Plain HTML, CSS and JavaScript, with no framework, build step, bundler, linter or tests (`npm test` is a placeholder that always fails). The upstream project, Archie-Adams/keyboard-shortcut-map-maker, is published with GitHub Pages directly from the repository files.

## Running it

Serve the folder over HTTP. "Save to HTML" `fetch`es the CSS files, which does not work from `file://`.

```sh
python -m http.server 8000
```

Then open http://localhost:8000 and check changes by hand. The app autosaves to `localStorage` (key `ksmm-document`), so clear that to see the built-in example again.

`node_modules/` (dom-to-image, file-saver) is committed on purpose: `index.html` loads scripts straight from it, and `.nojekyll` lets GitHub Pages serve it. Commit it along with any dependency change.

## Architecture

Classic scripts sharing one global scope, loaded with `defer` in this order:

| File | Role |
| --- | --- |
| `layout.js` | Key positions and default legends, modifiers, the example set |
| `model.js` | Document shape, layers, validation, reading saved files |
| `render.js` | Document to DOM |
| `main.js` | State, history, events, key dialog, outputs |

**The document object is the data model**, described at the top of `model.js`. The DOM is only a view of it. Every edit goes through `change()` in `main.js`, which provides undo and autosave, followed by `refreshItem(id)` or `render()`. Which layer a keyboard shows (`activeLayers`) is view state and is not saved.

**One renderer serves the editor and all outputs.** `renderKeyboard()` draws the editor, and `renderOutput()` uses it for saved HTML, PNG and print, drawing one keyboard per layer in use. A visual change made there reaches all of them. Keep editing controls in `renderItem()`, so that they never appear in output.

**Shortcut lists** with a `keyboardId` are made by "Add Shortcut List" (`updateShortcutLists()`), one per keyboard. Updating replaces only the rows marked `auto` and keeps hand-added ones. Build rows with `shortcutRow()`: change detection compares JSON, so property order matters.

**Saved files must keep loading.** A file saved by the app is a static snapshot plus the document as JSON in `<script id="ksmm-data">`. Files from before version 2 have only markup, which `parseLegacyPage()` reads. Loaded files are untrusted: parse them only with `DOMParser`, pass data through `sanitizeDoc()` (add any new field there, or it is dropped on load and autosave restore), and add text to the page with `el()` or `textContent`, never `innerHTML`.

Key codes follow `KeyboardEvent.code`, except `OSLeft` for the Win key. Old files used `Numpad3` and `ArrowUp` for the up and down arrows, hence `LEGACY_CODES`.

## Styling constraints

- `* { font-size: 14px }` in `site.css` also applies to the root, so `1rem` is 14px. Key and keyboard dimensions depend on it.
- The grid rows of `.keyboard__grid` (navigation keys and number pad) must stay aligned with the flex rows of the main block.
- Saved files inline `site.css`, `keyboard.css`, `key-colours.css` and `print.css` (listed by name in `saveToHtml()`). Rules in `print.css` therefore sit inside `@media print`.
- Print zoom for keyboards, with and without a number pad, is fixed in `print.css` and needs updating if their widths change.

**Adding a key colour:** add it to `COLOURS` in `model.js`, a `.key--colour--x` rule in `key-colours.css`, and its buttons (paint bar, key dialog swatch and `.swatch--x` colour) in `index.html` and `site.css`.
