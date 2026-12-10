![Website](https://img.shields.io/website?url=https%3A%2F%2Farchie-adams.github.io%2Fkeyboard-shortcut-map-maker%2F)
![GitHub](https://img.shields.io/github/license/archie-adams/keyboard-shortcut-map-maker)

## *Version 2 Coming soon!*

# Keyboard Shortcut Map Maker

This is a website tool for creating a visual map/image of keyboard shortcuts or keybindings.  

It originally started as a tool to generate help pages for my [ahk-scripts](https://github.com/Archie-Adams/ahk-scripts) project.  

Note: A single file version of the original website for easier local use can be found in the upstream [releases](https://github.com/Archie-Adams/keyboard-shortcut-map-maker/releases) page.  

---

### Features:
- Tenkeyless and full size keyboards, with an optional number pad on each.
- A layer for every combination of Win, Ctrl, Alt and Shift.
- Text, colour (preset or custom), image and label on every key.
- Shortcut lists written from each keyboard and updated on demand, with room for your own rows such as `Ctrl + K, Ctrl + C`.
- Adding, renaming, re-ordering and duplicating keyboards and sections.
- Automatic saving in the browser, with undo and redo.
- Saving and loading using html files, including files made with earlier versions.
- Saving to a png file.
- Styling for printing.

### Planned Features:
- Different keyboard layouts.
- Collapsable notes section for each keyboard.
- Collapsable sections.
- One HTML file version of the site.
- Keyboard control.

### Running locally

Serve the folder with any web server, for example `python -m http.server 8000`, then open http://localhost:8000.

&nbsp;

# [Live Site ↪](https://archie-adams.github.io/keyboard-shortcut-map-maker/)

# Images

![A keyboard with the key text being its keyboard shortcut function.](images/readmeimage.png "")  

# Dependencies

[dom-to-image](https://github.com/tsayen/dom-to-image)  
[file-saver](https://github.com/eligrey/FileSaver.js/)  

# Contributing

If you would like to improve upon this project and feel welcome to submit a pull request.  

# Acknowledgments
[Keyboard](https://github.com/guido732/mechanical-keyboard) inspiration: [Guido Torres](https://github.com/guido732)  
