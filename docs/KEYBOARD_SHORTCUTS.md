# Keyboard compatibility targets

Current menu bindings live in app/src/main/main.js:356–391. Dispatch is in app/src/renderer/app.js. These targets require Windows tests with real editor focus.

| Context | Priority checks |
|---|---|
| Word | Ctrl+Q removes paragraph formatting, Ctrl+Shift+S applies styles, Ctrl+Shift+E toggles tracking, Ctrl+Tab inserts a table tab, Ctrl+M indents, Ctrl+D opens Font |
| Excel | Ctrl+Q Quick Analysis, Ctrl+D Fill Down, F2 cell edit, F4 reference cycling during formula edit, F5 Go To |
| PowerPoint edit | Ctrl+M new slide, Ctrl+D duplicate object, F5 and Shift+F5 start slideshow |
| Slideshow | Ctrl+P pen, Esc exit, arrows navigate |
| PDF | Verify save, search, zoom and annotation history. Printing controls are hidden in pdf-host.js |
| Text | Check CodeMirror search, history and indentation maps in text.js:138–156 |
| Shell | Ctrl+O open, Ctrl+W close tab, Ctrl+Tab change tabs when unclaimed, Alt+Home home |

Current Ctrl+Q quits, Ctrl+Shift+S saves a copy and Ctrl+Shift+E exports PDF. These can intercept editor commands. Prioritize dialogs, IME, slideshow and focused editors before shell navigation. Test Ctrl+S, Ctrl+P, Ctrl+Z, Ctrl+Y and F12 for single dispatch, correct enabled state and no lost edits. Repeat with Urdu input. External editor bindings are unverified.
