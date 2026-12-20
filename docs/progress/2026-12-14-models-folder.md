# 2026-12-14 — Choose where models are installed

Many people asked to keep RePixel's models off a small system drive: Fine detail alone needs about 13 GB free while it
installs and keeps 4.2 GB. Models now go into a folder the person chooses, in Preferences → Models or with
`repixel-cli models folder DIR`; the page's Reset Section (or `--default`) goes back. The reasons for each choice below are
in [decision 0008](../decisions/0008-choosing-the-models-folder.md).

## What it does

- **One shared folder.** The setting is the shared AI layer's own folder for downloads (`FolderDesk` in
  craft-ai-integrations, kept in the shared store), so the other Craft apps and the launcher use the same folder,
  and a folder chosen in the launcher now applies to RePixel too. Nothing changed upstream: the pinned revision has
  everything used. With none chosen, models go where they always did: `models` beside the shared AI folder.
- **Everything follows it.** Downloads, `models install` and Install Model…, the free-disk checks before Fine
  detail's download and before its conversion, and the download window's "free on the disk that holds the models
  folder (…)" all use the chosen folder. A download or install reads it once, when it starts, and changing the folder
  is refused while a download runs. Models run from wherever they were installed, since the store keeps each model's
  full path.
- **Models already installed stay where they are and keep working.** Nothing is moved, copied or deleted.
  Preferences and `models folder` list the models used from another folder, with their sizes. Downloading or
  installing such a model again is refused with a sentence that says how to move it (delete it there, then download
  it again), so a 4 GB file is never kept twice without the person deciding it.
- **A chosen folder that is missing** (its drive not connected) stops downloads, installs and Fine detail's room check
  with a sentence, instead of being made again on the system disk.
- On a Windows PC whose card's memory cannot be read, the acceptance of that risk stays in the default folder, so a
  new folder does not ask again.

## Commands

- `models.folder` (query): `folder`, `default`, `chosen`, `missing`, and `elsewhere` (each model's name, folder and
  size).
- `models.set_folder` (`{"path": …}`, a full path; made when it is not there, and must take a file) and
  `models.reset_folder`, both reporting what `models.folder` does.
- `repixel-cli models folder [DIR | --default]`; a relative `DIR` is taken from the current folder.
- `models.terms` for Fine detail reports the folder whose disk it read (`needs.folder`).

## In the window

Preferences has a Models page: the folder field with Browse… (empty shows the default folder), one line saying what
the choice means, the models installed in other folders, and why a change was refused. Paths show the home folder as
`~`. The change happens on Apply or OK, like the other preferences; Enter in the field presses OK; Reset Section goes
back to the default. It is said through the live region ("Models download to …") and shown in the status bar.

Preferences itself was tidied in the same change:
- On a Mac the window has no title: its own close, minimise and zoom buttons sat over it. (The framework draws a
  dialog window's title where a Mac puts those buttons; leaving room for them belongs in craft-libs.)
- Shorter help: Default scale ("Used for each new session."), Photo model, Name suffix (with an example), and "Save
  results automatically".
- Export's Folder has a Browse… button instead of a bare text field; empty saves next to the original.

## Tests

- `inference` (unit): a chosen folder is shared by every client over the store and the default comes back, leaving
  the earlier folder's files alone; a missing chosen folder refuses downloads, installs and the room check and is not
  made again; Fine detail's room check reads the chosen folder (its disk, and a file already there is not fetched
  again, while one in the default folder is); places compare by folder, not by spelling.
- `inference` (integration, with the cached General checkpoints): a download lands in the chosen folder and runs from
  there (its cancel flag set, so it could not fetch from anywhere); a model installed before the change keeps working,
  is listed as used from another folder, and is neither downloaded nor installed a second time.
- `repixel-cli`: the folder is chosen, read back by the next run, and set back to the default.
- `ui-egui`: Preferences → Models shows the default folder and what a change means; a folder typed and applied (by
  keyboard) is where models go, and Reset Section brings the default back.

An existing test (`installing_again_moves_an_earlier_processor_choice_to_the_graphics_card`) first failed against the
guard against second copies, which then refused any file outside the folder in use; the guard now refuses only a copy
in another models folder, and the test passes unchanged.

## Checked on the Mac

- `cargo xtask ci`: fmt, clippy, the workspace tests (267, none failed), xtask tests, egui-fork and layers all pass.
  The integration tests above ran with the cached General checkpoints, not skipped.
- `repixel-cli models folder`, `models folder DIR`, `--default`, a relative `DIR`, and `models terms fine-detail`
  naming the chosen folder's disk, all against a scratch store (`--ai-store`).
- The real window opened with a scratch store (`CRAFT_AI_DIR`) and settings in memory (`REPIXEL_CONFIG_DIR=`). The
  Models page itself was checked only through the window test, which draws the real window offscreen: this session
  could not press keys or click in another app on this Mac to open Preferences by hand.

The real shared AI store was not written. Not run here: Windows and Linux (the folder code has no system-specific
part beyond comparing names without case on Windows and macOS), and a download over the network into a chosen
folder (the tests make the download find its files in place instead).
