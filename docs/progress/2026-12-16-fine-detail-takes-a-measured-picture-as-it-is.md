# 2026-12-16 — Fine detail takes a measured picture as it is, and the estimate counts what a run can make

On the Windows PC on 2026-12-11, a Fine detail job sent one more request to the model than the CLI's estimate had
tiles. Its result also held more drawn detail than the same job on 2026-12-09
([2026-12-11-fine-detail-4gb-card-on-the-rtx-3070.md](2026-12-11-fine-detail-4gb-card-on-the-rtx-3070.md), "Noticed,
not changed"). The job was `repixel-cli upscale --model fine-detail --scale 4` on a 512-px crop of the face in
`samples/sample-compressed.jpg`. Both come from one cause. The owner chose to fix both: Fine detail now takes such a
picture as it is, and the estimate no longer counts less than a run can make.

## The cause

- **Real detail, measured.** `--detail auto` is the default in the CLI and in the panel. It measures how much real
  detail a picture holds (`detail_scale`). The sample is heavily blurred:
  - every 512-px crop of the face tried (81 places, 50 px apart) reads as 3 or 4 times coarser than its pixels;
  - so does the whole picture.
- **A shrink, then two passes.** The run shrank the crop to ¼ (128 px) and chained two 4× passes to reach 2048 px:
  - first, the 128-px picture, padded to one 256-px window: the small first request (22.5 KB as PNG here, 23.9 KB on
    the PC);
  - then the model's own 512-px result, in 9 windows of 105–132 KB (108–133 KB on the PC).
- **The extra detail.** In the second pass the model draws again on top of what it drew in the first. That gives
  pores, separate eyelashes, freckles and fine strands the original does not have.
- **The estimate.** It took `auto` as no shrink, which `docs/automation.md` called "the most work it can be", so it
  said 9 tiles in 1 pass. A shrink can add a pass and tiles, though. On the whole picture at 2×, the estimate said 12
  tiles while the run made 16.
- **Not a regression.** The measure dates from 2026-11-25 (`e644f84`) and the passes from 2026-12-06 (`c05c980`).
  Nothing in `crates/enhancement`, `crates/tiling`, the engine's jobs or `Cargo.lock` changed between the 2026-12-09
  run and `main`; 9eb02d5 only renamed three models' ids. The 2026-12-09 2× runs made 16 tiles, so they were shrunk
  too. The 2026-12-09 4× crop run made 9, so it cannot have measured these pixels with `auto`: most likely it was
  given `--detail full`.

## The change

- **`TileRunner::shrinks_to_real_detail`** (`repixel-enhancement`) says whether a model shrinks a measured picture to
  its real detail first.
  - It is `true` by default, so every other model is unchanged.
  - The fine-detail model answers `false` and takes a measured picture as it is. It draws detail from a soft picture
    anyway, and a shrink would chain passes that redraw its own drawing.
  - ½, ⅓ and ¼ still shrink it when chosen. A request beyond 4× still chains passes, as before.
- **`workload`**, the estimate's plan, now takes the real-detail setting as the run does.
  - For a measured picture it counts the shrink that makes the most work (the most tiles, then passes) of those the
    measure can find, none included, as its pixels are not read.
  - For the fine-detail model it counts the picture as it is, which is what its run does.
  - `enhance.estimate` passes the image's setting to it.
- **Texts:**
  - the panel's Real detail help, the CLI's `--detail` help and `enhance.set_detail`'s summary say that Fine detail
    takes an Auto picture as it is;
  - `docs/automation.md`, `docs/model-support.md` and `docs/parity-checklist.md` say so too, and the estimate's line
    says how a measured picture is counted;
  - `docs/hardware-support.md` says that the RTX 3070's 2× window run (16 tiles) and 4× crop run (10 requests) were
    shrunk by Auto, and what they make now.

## Tests

Two tests in `crates/enhancement/tests/it/main.rs`, on a stand-in with Fine detail's scales and fixed windows, and a
picture four times larger than its detail:
- **`the_estimate_of_a_measured_picture_is_never_less_than_its_run`:** the run shrinks the picture and chains passes,
  and the estimate counts at least as many passes and tiles. With the estimate counting a measured picture as not
  shrunk (as before), it fails on the passes.
- **`a_model_that_draws_its_own_detail_takes_a_measured_picture_as_it_is`:** a stand-in that draws its own detail is
  not shrunk and runs once, and the estimate is the run. A shrink asked for still applies. With the run measuring the
  picture for every model (as before), it fails: the picture is shrunk.

Each was run with its half of the change put back to the old behaviour, failed as above, and passed with the change.
`a_model_with_several_scales_runs_the_smallest_that_reaches_the_size` now passes `SourceDetail::Full` where it
passed a shrink of 1.

## The real model on the Mac

A release build on an Apple M4 with 16 GB, on battery, with a scratch store (`CRAFT_AI_DIR`) and the three files from
`models/cache/kandinsky-imagesr-2.0`. The job was `--scale 4 --crop 280,200,512,512` on the shared sample. The old
behaviour of `auto` on this crop is the same plan as `--detail 4`, so the change's own build ran both.

| | `auto` (this change) | `--detail 4` (`auto` before) |
|---|---|---|
| Estimate printed | 9 tiles in 1 pass | 10 tiles in 2 passes |
| Requests | 9 | 10 |
| First request | 27 KB, a window of the crop | 22.5 KB, the 128-px picture padded |
| Other requests | 17–30 KB | 105–132 KB |
| Result as PNG | 4.5 MB | 7.0 MB |
| Against the original crop, shrunk back to 512 px | 25.74 dB | 23.88 dB |
| Mean R, G, B minus the original's | −5.2, −1.7, −1.4 | −4.8, +0.2, +3.0 |
| Fine structure at 512 px (mean absolute Laplacian of luma) | 3.4 | 20.2 |
| Run | 9.7 min | 19.7 min |

- **The input crop** scores 25.44 dB against the original, with a fine structure of 2.0; the original has 18.6.
- **The two-pass result has more fine structure than the original itself,** so it was drawn by the model: pores,
  separate eyelashes and fine strands of hair. Its first request, its tile sizes, its PNG size and its 23.88 dB match
  the PC's 2026-12-11 run (23.9 KB, 108–133 KB, 6.9 MB, 23.9 dB).
- **The one-pass result is smooth and soft,** as the 2026-12-09 run was (4.4 MB, smooth skin, above the input in dB).
  Anyone who wants the drawn detail can choose ¼.
- **The estimate** now matches each run. Before, `auto` printed 9 tiles in 1 pass for the 10-request run.
- **Times** are on battery and include the model's preparation in the first request (103 s). A tile took 46–70 s,
  against 40 s on power.

## Checks

- `cargo test -p repixel-enhancement`: 13 integration tests and 6 unit tests.
- `cargo xtask ci` on the Mac passed all 6 steps: fmt, clippy `-D warnings`, test, xtask-test, egui-fork and layers.
  That is 273 tests, none failed or ignored. The real-model tests return early there, as no models folder was
  given.
- Not run: the window by hand, or Windows. The panel's Time line uses the same estimate.
