# 2026-12-16 — A cleaner download window, with the model's details

The window that opens before Fine detail's and the face model's downloads was a wall of text: every file's licence and
address, the requirements as long sentences, the disk shortfall said twice and the models folder's full path. The
owner chose a new layout from four mock-ups (a checklist, meters, a spec sheet and tiles): the checklist, with a tab
for what the model is.

## What the window shows now

- **A line on what the model does**, then its name, maker, size and precision in one line: "✦ Kandinsky ImageSR 2.0
  by Kandinsky Lab [4B] [8-bit]".
- **Overview and Model details**, two tabs across the window's width.
  - **Overview** is a checklist in a box, "What it needs": Download (size and site), then for Fine detail the disk, a
    PC's graphics card, the memory and the speed. Each row has an icon (a tick where this computer has enough, a
    cross where it falls short, a warning where a card's memory cannot be read) and, at its end, a tag saying what
    this computer has, in words and a tone ("Only 9.7 GB free" in the failure tone, "This Mac: 16 GB" in the success
    tone). A shortfall is marked only while the engine refuses the install.
  - **One line under the box** says why it cannot be installed here, in the failure tone with its icon: briefly where
    the rows show the figures, in the engine's own words otherwise. For a full disk it offers **Choose Folder…**,
    which opens Preferences on the Models page.
  - **Model details** lists the model, its maker, its parameters, its decoder, the precision RePixel keeps it in and
    the one it was published in, how it works, its scales, the files' licences and what the publisher says of its
    training data.
- **Files and licences** are folded away, and open beside the box when the terms must be accepted (the face model).

The icons are drawn in the theme's text colour; the tone is the tags', since app code takes colours from the theme only
through the interface kit's components. Coloured status circles, as in the mock-up, would be a component of their own
in craft-libs.

## The model's facts

`repixel-inference` has `model_facts`: for Fine detail and the face model, what each is, written from the
publishers' pages and RePixel's own notes (`docs/design/kandinsky-imagesr.md`, `docs/model-support.md`). The other
models download in one click and have none. The engine adds them to `models.terms` as `facts`, so the CLI and
automation see what the window shows: `repixel-cli models terms fine-detail` prints them first.

## Checks

- `cargo xtask ci` on the Mac: fmt, clippy, and 263 of 264 tests passed. The one that failed,
  `the_runner_passes_the_shared_engine_conformance_suite` in `repixel-upscale-diffusion` (which this change does not
  touch), timed out waiting for the graphics card's first run while the app and another session's tests used it; run
  alone it passed in 28 s. The steps after the tests ran separately and passed: the xtask tests, `egui-fork`,
  `layers`.
- The window tests: Fine detail's window names the model, keeps its details on their own tab, shows them when the tab
  is picked (about 4 billion parameters, 8-bit weights) and closes on Cancel; the face model's terms still show open
  beside the box that accepts them.
- Looked at by the owner in the app on the Mac, with a scratch AI store and a full disk. Not tried: a PC (the graphics
  card row), a disk with room, and the face model's window.
