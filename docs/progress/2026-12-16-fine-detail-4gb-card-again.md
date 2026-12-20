# 2026-12-16 — Fine detail on a 4 GB card, again: the first block before the step

Branch `fine-detail-4gb-again`, from `main` at `3e003b3`. Pull request 21 (Fine detail on a graphics card with 4 GB of
its own, [2026-12-11-fine-detail-4gb-card.md](2026-12-11-fine-detail-4gb-card.md)) was merged and then reverted
(pull request 23), because `taking_turns_with_the_vae_draws_the_same_tiles` failed on GitHub's macOS runner. This
branch brings its changes back, with the cause found and fixed. Everything in the 2026-12-11 notes stands, except that
note's last check: syncing each block onto the card before it runs did not fix the test.

## What failed

On GitHub's macOS runner (`Apple Paravirtual device`, BF16), taking turns, block by block, drew the synthetic model's
tiles a few levels off from staying on the card: 37–48% of a tile's values, at most 6–10 levels. Within one run the
difference was the same every time; from run to run its size changed (4599, 5852, 5780 and 5331 values). On an Apple
M4 it never failed: 15 runs of the test alone, 8 of the whole suite in parallel, and 10 more with the activations
forced to f32.

## How the cause was found

A throwaway branch, `diag-turns-runner` (never merged), ran the tiles three times on GitHub's macOS runner through
several ways of sending the blocks, each against staying on the card:

| Way | First run | Second run |
|---|---|---|
| Block by block, as in pull request 21 | off | off |
| The same, the pools cleaned before each block, so it lands in fresh memory | off, by exactly as much | off |
| The same, every block kept until the step ends, so no memory is reused | off, by exactly as much | off |
| Every block uploaded first, then the step (the 0.2.1 way) | the same | the same |
| **The first block uploaded before the step queues anything** | — | **the same** |

Staying on the card was the same each time. In the second run `taking_turns_with_the_vae_draws_the_same_tiles` itself
passed on the runner.

So reused memory was not the cause. Burn fuses each stretch of queued work (between syncs) into kernels, and picks
them by timing (autotune). Staying on the card, the step's first stretch is the patches, the embedding and the first
block. Block by block, the first block's upload came after the embedding was queued and before the block, which split
that stretch: the embedding and the first block were fused apart, other kernels were picked, and the rounding moved
for the rest of the step. Which kernels were picked depends on each run's timings, so the size of the difference
changed from run to run.

## The fix

`HostTransformer::velocity_block_by_block` uploads the first block, and syncs it, before the step queues anything,
and each later block once the block before it has finished, as before. No upload falls inside a stretch of the step's
queued work, so each stretch is fused as when the network stays on the card. The card still holds one block of the
transformer at a time; the first one is on it from the start of the step. `velocity_through` takes the number of
blocks apart from them, since the first block and the rest are joined into one iterator.

## Checks

- On the Mac: `cargo xtask ci` passes, all 6 steps and 271 tests, the four VAE tests and
  `taking_turns_with_the_vae_draws_the_same_tiles` included.
- On GitHub's macOS runner, through the diagnostic branch: the fix draws the same tiles as staying on the card, in
  three rounds of three tiles, and the test as written passes.
- Not re-measured: the card's memory and the time per tile. The fix only moves the first block's upload to the start of
  the step; the RTX 3070's figures in [2026-12-11-fine-detail-4gb-card-on-the-rtx-3070.md](2026-12-11-fine-detail-4gb-card-on-the-rtx-3070.md)
  were measured with every block uploaded inside the step.
