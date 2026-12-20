# 0008 Choosing the models folder: the shared download folder, with installed models left where they are

Date: 2026-12-14. Status: proposed (accepted when the repository owner merges it).

## Context

People with a small system drive asked to choose where RePixel installs its models. Fine detail alone needs about
13 GB free while it installs and keeps 4.2 GB, and until now every model went to the system drive:
`~/Library/Application Support/ArtCraft/models` on a Mac, `%LOCALAPPDATA%\ArtCraft\models` on Windows and
`~/.config/ArtCraft/models` on Linux.

How the folder was decided:
- RePixel always used the folder the shared AI layer suggests (`craft_ai_native::paths::suggested_models_dir`: `models`
  beside the shared AI folder) and never looked at anything else.
- The shared store (`connections.json`, read and written by every Craft app and the launcher) already keeps a list of
  model folders, and one of them can be marked as the folder new downloads go to (`FolderDesk` in
  craft-ai-integrations' `craft-ai-client`). The shared layer's own setup flow downloads there, and its guide tells an
  app to call `FolderDesk::add_new` and `set_default` when the person chooses a folder. RePixel ignored this list, so a
  folder chosen in the launcher did not apply to RePixel.
- The shared store records each installed model's file by its full path, so a model runs from wherever it was
  installed.
- `CRAFT_AI_DIR` moves the whole shared AI folder (the store, the request log and the models) and is meant for tests
  and portable runs; `repixel-cli --ai-store FILE` uses another store file, with models beside it; `REPIXEL_MODELS_DIR`
  only tells RePixel's own tests where checkpoints are cached. None of them is a setting for people.

## Decision

1. **The setting is the shared folder for downloads, not a RePixel-only one.** RePixel downloads and installs into
   the folder chosen in the shared store, or the suggested folder when none is chosen. Preferences → Models,
   `repixel-cli models folder` and the engine commands `models.set_folder` and `models.reset_folder` change it
   through `FolderDesk`, so the other Craft apps and the launcher use the same folder, and a folder chosen in the
   launcher now applies to RePixel too. Preferences says that the folder is shared.

   Why not a folder for RePixel alone: the suite already has this setting and shares it on purpose, so a person
   chooses once; someone short of room on the system drive wants every app's models off it; and a RePixel-only folder
   would need a settings file that both the window and the CLI read, while still ignoring a folder chosen in the
   launcher. Nothing had to change upstream: the pinned craft-ai-integrations has everything this uses.
2. **Going back to the default** makes the suggested folder the chosen one again, adding it to the shared list when it
   is not there, as the shared setup flow does when a person accepts the suggestion. A folder chosen before stays in
   the list, where other apps may still look for models, and its files are not touched.
3. **Models already installed stay where they are and keep working.** RePixel never moves, copies or deletes a model
   when the folder changes. Each model keeps running from the folder it was installed in, because the store keeps its
   file's full path. `models.folder` and Preferences list the models used from another folder, with their sizes. To
   move one, the person deletes it from the old folder and downloads it again.

   Why: moving 4 GB between disks needs room on both, takes minutes and can fail half way; copying would keep it
   twice; downloading again at once would fetch 8 GB the person may not want. Leaving models in place is the only
   choice that never loses or doubles a file without the person deciding it.
4. **No second copy without the person deciding it.** Downloading or installing a model is refused, with a sentence
   that says so and how to move it, while RePixel's own copy of it is installed and in use in another models folder
   (the default one, or one chosen before, which stays in the shared list). In the window, Download is offered only
   for a model that is not installed, so this mostly concerns `repixel-cli models download` and `models install`. A
   file kept anywhere else is the person's own, not RePixel's copy, and is not refused: a `.safetensors` installed in
   place for General, or a file registered from another store.
5. **A chosen folder that is missing** (its drive is not connected) stops downloads, installs and Fine detail's room
   check with a sentence that says so. RePixel does not create the folder again, which on a Mac would quietly put it
   on the system disk under `/Volumes`. The default folder is still created when it is missing, as before.
6. A download or install reads the folder once, when it starts, and uses it to the end. The free-disk checks before
   Fine detail's download and before its conversion read the disk of that folder. Changing the folder is refused while
   a download is running.
7. On a Windows PC whose graphics card's memory cannot be read, the acceptance of that risk stays in the default
   folder: it is about the PC, not about where models go, so changing the folder does not ask again.

## Consequences

- When the person changes the folder, RePixel writes the shared store's folder list; the other Craft apps see the
  change at once.
- A person who already chose a folder in the launcher will find that RePixel now downloads there, where earlier
  versions used the suggested folder. Models installed by earlier versions keep working from where they are.
- Models in an earlier folder take room until the person deletes them. RePixel lists them but does not offer to
  delete or move them; moving them, with progress, could come later as a feature of its own.
- If the shared layer later moves models itself, or gives each app its own folder, this decision is revisited.
