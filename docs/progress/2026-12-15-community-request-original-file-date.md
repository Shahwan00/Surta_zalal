# 2026-12-15 — Community request 7: keep the original file's date

`docs/community-requests.md` has a seventh request, from [GitHub issue #19](https://github.com/juansebsol/re-pixel/issues/19):
an option to give every processed image the same date as the original file.

Today an export gets the date it was written, and only the colour profile is written into it, so the original's
EXIF data, the date taken included, is lost too. The entry notes what it would take: an export option that sets the
result's file dates to the original's through the standard library, in the export settings, the CLI and the export
commands, with a test; and asking whether the date taken inside the photo matters too, which would mean copying
metadata, a larger change. Nothing is built yet.
