# Darkwind 1.0.5 developer read check

Use the same JavaScript sample for each step. Ask one developer to try the steps and record what they read or struggled to see before sharing the measured contrast.

## Set up the editor

1. Copy the [JavaScript showcase from `v1.0.5`](https://github.com/BlakeCampbells/Darkwind/blob/v1.0.5/docs/showcase/theme-preview.js) to a new folder. Keep the filename `theme-preview.js` and leave its contents as written.
2. Open that folder in VS Code. Run **Profiles: Create a Temporary Profile**. Download the [published Darkwind 1.0.5 VSIX](https://marketplace.visualstudio.com/_apis/public/gallery/publishers/BlakeDev/vsextensions/darkwind/1.0.5/vspackage) and run **Extensions: Install from VSIX...**. Run **Preferences: Color Theme** and select **Darkwind**.
3. Use these profile settings. If Menlo is unavailable, keep the same font for all steps and record its name.

   ```json
   {
     "editor.fontFamily": "Menlo",
     "editor.fontSize": 15,
     "editor.occurrencesHighlight": "singleFile",
     "editor.semanticHighlighting.enabled": "configuredByTheme",
     "window.zoomLevel": 0
   }
   ```

4. Save this `jsconfig.json` next to the sample. It gives VS Code's built-in JavaScript checker a diagnostic to show while the sample stays fixed.

   ```json
   {
     "compilerOptions": {
       "checkJs": true,
       "noImplicitAny": true,
       "target": "ES2020"
     },
     "files": ["theme-preview.js"]
   }
   ```

## Give the developer these steps

1. Open `theme-preview.js`. Find a diagnostic in the editor and point to the underlined text.
2. Select part of the opening comment. Point to where the selection starts and ends. Read the selected words with focus in the editor.
3. Put the cursor at the start of line 9. Open **Find** with `Ctrl+F` (Windows/Linux) or `Cmd+F` (macOS). Search for `ThemePreview`. Use **Next Match** until the occurrence on line 26 is active. Read the highlighted identifier.
4. Close **Find** with `Esc`. Click inside `ThemePreview` on line 9 without selecting it. Read the highlighted occurrence on line 26 again.
5. Say which state, if any, slowed your reading and what made it harder.

## Record the result

- Date, VS Code version, operating system, font and size
- Diagnostic the developer found
- Selection edges the developer could follow and comment words they could read
- Whether the identifier was harder to read in the active Find match, the word highlight, both, or neither, with the developer's reason

## Facilitator reference

The diagnostic appears under `query` on line 16 (TS7006). The two highlight steps use the same occurrence of `ThemePreview` on line 26. The [release review](2026-11-28-darkwind-1.0.5.md) measured 5.37:1 for the selected comment, 2.68:1 for emerald on the active Find match fill, and 3.77:1 for emerald on the word highlight fill. Use the developer's observation before deciding whether to test a color change.
