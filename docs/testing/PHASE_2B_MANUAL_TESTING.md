# Phase 2B | Try a verified Office copy on Windows

Use the Windows development checkout with its existing Node, Electron, viewer dependencies and PDF.js prepared per [setup](../DEVELOPMENT_SETUP.md). Use only disposable files on a local NTFS drive. Close other LocalStudio instances first. The packaged app cannot enable this experiment.

## Prepare samples in Command Prompt

Start CMD in the repository root (the folder containing AGENTS.md). Paste these lines individually. Keep this CMD window open. If the new folder already exists, choose another name before copying. The copy command asks before any replacement. Answer N if prompted.

```cmd
set "ROOT=%CD%"
set "TRIAL=%ROOT%\test-out\Office trial %RANDOM%-%RANDOM%"
mkdir "%TRIAL%"
for %E in (docx xlsx pptx) do copy /-Y "%ROOT%\test-files\generated\complex.%E" "%TRIAL%\Sample.%E"
for %E in (docx xlsx pptx) do certutil -hashfile "%TRIAL%\Sample.%E" SHA256
echo %TRIAL%
```

Note all three hashes and the printed folder path. Use File Explorer to rename Sample.docx to "نمونہ Sample.docx" if testing Urdu paths. This changes only the trial filename. Restore the name before the final hash commands.

## Launch the experiment

```cmd
cd /d "%ROOT%\app"
set "LOCALSTUDIO_TEST="
set "LOCALSTUDIO_OFFICE_DEV=1"
npm.cmd start
```

On Home click **Open Office Document · Experimental**. Paste the trial folder path into the Open dialog address bar. The ordinary Open file button intentionally excludes Office. Cancel once to confirm you return to Home.

## Edit, save and reopen

1. Choose the Word sample. Replace the first text field with **Hello & welcome <review> — اردو میں خوش آمدید**. Check the Unsaved indicator. Choose Save As, inspect the before/after text, and cancel. Your changes should remain. Close and choose Keep editing to check the warning.
2. Choose Save As again. Select **Verify and save a new copy…**. Use a new name in the trial folder, for example Word-edited.docx. Wait for **Verified new copy**. Close the panel, open the saved file with the experimental button and check the exact text including punctuation. Close it.
3. Choose Sample.xlsx. Replace a Sheet 1 inline text cell such as Region with **علاقہ**. Save to Budget-edited.xlsx and reopen. Check the cell. The automated tests compare formula content. This interface does not calculate formulas or display a full grid.
4. Choose Sample.pptx. Change a Slide 1 title. Save to Presentation-edited.pptx and reopen. Check the title. The automated tests compare untouched slides and media. This is a text editor without slide layout.
5. Try an existing destination using only disposable files. If Windows asks about replacement, cancel. The broker also refuses an existing name even if the native prompt is accepted. Try a mismatched extension and expect rejection if the picker returns it unchanged. Never use a personal document.
6. Close the application. If you renamed the trial Word source, restore Sample.docx first. Run the following in the same CMD window.

```cmd
cd /d "%ROOT%"
for %E in (docx xlsx pptx) do certutil -hashfile "%TRIAL%\Sample.%E" SHA256
for %E in (docx xlsx pptx) do fc /b "%ROOT%\test-files\generated\complex.%E" "%TRIAL%\Sample.%E"
dir "%TRIAL%"
set "LOCALSTUDIO_OFFICE_DEV="
cd /d "%ROOT%\app"
npm.cmd start
```

Each source hash must match its original value and all binary comparisons should report no differences. Look for three separately named outputs. The experimental button should be absent on normal launch. Close the normal app before running tests.

## Automated checks from app

```cmd
npm.cmd run lint
npm.cmd run test:windows -- tests/16-office-windows.spec.mjs tests/17-office-workflow.spec.mjs
```

Use a desktop session. No external Office program is required. Do not use a failed or unverified output. Unexpected shutdown can leave a private working folder containing a source copy. The next experimental launch reports leftover folders without deleting them. No automatic recovery of edits is provided.
