# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static, client-side tool for drawing keyboard shortcut maps. Plain HTML, CSS and jQuery, with no build step, bundler, linter or tests (`npm test` is a placeholder that always fails). The upstream project, Archie-Adams/keyboard-shortcut-map-maker, is published with GitHub Pages directly from the repository files.

## Running it

Serve the folder over HTTP. "Save to HTML" fetches the CSS files with `$.get`, which does not work from `file://`.

```sh
python -m http.server 8000
```

Then open http://localhost:8000 and check changes by hand. jQuery comes from the Google CDN, so the page needs network access.

`node_modules/` (dom-to-image, file-saver) is committed on purpose: `index.html` loads scripts straight from it, and `.nojekyll` lets GitHub Pages serve it. Commit it along with any dependency change.

## Architecture

All markup is in `index.html` and all behaviour in `main.js`.

**The DOM is the data model.** The only JS state is `activeColour`. Each `<li>` in `ol#KeyboardTable` is a keyboard or a section divider. A key's label is the text of its `.userText` span and its colour is a `key--colour--*` class. Saving serialises this markup and loading puts it back.

- List items are cloned and loaded at runtime, so `main.js` binds delegated `$(document).on(...)` handlers. The delete buttons and header menu use inline `onclick` attributes, so the functions they call must stay global.
- The keyboard layout is written out in full several times in `index.html`: once in `#template10Keyless` (cloned by "Add Keyboard") and again in each of the five example keyboards. A layout change has to be applied to every copy.

**Saved files depend on the current markup.** "Load from HTML" takes only the contents of `#KeyboardTable` and the text of `#loadedFileHeader` from the file, and runs them against the current CSS and JS. Renaming those IDs, or classes used inside a list item, breaks files people have already saved.

**Each output path strips the editing UI separately**, so check a new control or stylesheet against all of them:

- `saveToHtml()` inlines `site.css`, `keyboard.css` and `key-colours.css` (listed by name; `print.css` is not included) and adds `.hidden` to every `p` and every non-`.userText` `span` inside an `li`.
- `saveToPng()` hides the same elements on a temporary clone, which dom-to-image renders.
- Printing uses `print.css`, which hides by its own list of selectors.
- Loading a file removes `.hidden` from those `p` and `span` elements again.

**`.hidden` is defined twice, and stylesheet order matters.** `site.css` sets `display: none` and the later `keyboard.css` sets `visibility: hidden`. On a `.key`, the `display: flex` from `keyboard.css` overrides the former, so `class="key hidden"` is an invisible spacer that holds a gap in the layout. On other elements `.hidden` removes them entirely. Keep the order site, keyboard, key-colours, both in `<head>` and in `saveToHtml()`.

**Adding a key colour** takes three edits: a `.key--colour--x` rule in `key-colours.css`, a `.colourkey` button with `data-key="ColourX"` in `index.html` (its row has a fixed width, `.SixButtons`), and a `case` in the colour switch in `main.js`.

No code reads `data-key` on keyboard keys, and it is not a reliable key identifier: the up and down arrow keys are `Numpad3` and `ArrowUp`.
