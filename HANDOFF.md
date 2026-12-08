# Handoff: getting `bun build --minify` to esbuild's level

Written on 8 December 2026 by the agent that did this work in a cloud container, for the agent
that continues it on the owner's own machine. You have none of that session's memory: this file,
and the notes it points to, are all there is. Read it to the end before you run anything.

This file is on the branch `claude/esbuild-parity` only. It is not part of any patch and must
never be in a pull request.

## What the owner asked for

The owner maintains a web framework (`thane`) whose production build uses esbuild, and asked
whether Bun's bundler could replace it. The answer was: not yet, Bun's minified output was a
little larger. The request that this work answers:

> look into what it would take for us to make a PR in the Bun repository to get it up to speed
> with ESBuild, so that at least for our use case, it's on an exact par or better. […] See how big
> of a change it would require. See if that change would pass Bun's test suite and Node's test
> suite […] make sure that whatever we were going to try and add to Bun is extremely solid, so
> that the PR does get accepted and it doesn't get ignored.

Standing preference: quality over speed, go deep, think about edge cases.

The cloud container was slow (a debug build took 12 to 15 minutes, four cores, a small disk), so
the owner stopped the work there, in the middle of a verification run, to continue locally.

## Rules that carry over

1. **Nothing has been sent upstream.** No pull request, issue or comment on `oven-sh/bun`. Do not
   open or post anything there unless the owner asks for it in so many words. Preparing branches
   and descriptions is fine; sending is the owner's decision.
2. **Say what ran, on which commit, on which machine.** Several patches were changed after they
   were measured. A check that ran on an earlier version of a patch is not a check of the final
   one, and the notes keep the two apart. Keep doing that. Do not turn "expected to pass" into
   "passes".
3. This repository's own `CLAUDE.md`, `REVIEW.md` and `.claude/docs/landing-prs.md` apply: build
   with `bun bd`, every new test must fail without the change, every clause of a change must break
   a test when it is removed, and a change to what `bun run` prints raises `EXPECTED_VERSION` in
   `src/jsc/RuntimeTranspilerCache.rs`.
4. A mutant that survives, or a test that passes on `main`, is a finding to act on (remove the
   clause, or add the test), not something to note and move past.

## Where everything is

### This fork (`timlouw/bun`)

Every branch starts from upstream `main` at `2afc495867` (8 December 2026, the commit after
1.4.5). The fork's `main` is `ff812d4205`, the next commit (`build: drop the Perl requirement`,
13 files, none of which a patch touches). Each patch still applied to `ff812d4205` with
`git apply --check`; nothing has been built on it.

| Branch | Head | What |
| --- | --- | --- |
| `claude/esbuild-parity` | | `local/all9` and this file. Start here |
| `local/this-binding` | `f51d9d7096` | patch `0001`, bug fix: `this` of a template tag and of two call targets after a fold |
| `local/arrow-parens` | `dc1749cf08` | patch `0002`: `(x)=>x` printed as `x=>x` (port of upstream's closed PR 30655) |
| `local/statement-passes` | `61312f8915` | patch `0003` on top of `0001`: esbuild's statement-level rewrites (port of upstream's open PR 41159) |
| `local/called-arrow` | `0b0ea5dcb3` | patch `0004`, new: `(() => x)()` becomes `x`, only when bundling |
| `local/let-undefined` | `c8fd65ca87` | patch `0005`, new: `let a = undefined` becomes `let a`, only when bundling |
| `local/reuse` | `3284ddfe91` | patch `0006`: nested scopes reuse short names (port of upstream's open PR 49581) |
| `local/chain-parens` | `3fc384ed75` | patch `0007`, bug fix: parentheses of `new` and of a template tag around an optional chain or a called tag; the parser reports `new a?.b()`; quotes of `--compile --aot` |
| `local/esm-this` | `0d121e0c57` | patch `0008`, bug fix: top-level `this` of an ES module is `undefined`, not `null` |
| `local/all9` | `dfaef50998` | all eight together. Work history ("wip:", "stack:" commits and merges), not what a PR would hold |
| `local/mut` | `d07a4cfff3` | `0004` and `0005` with a switch on every guard (`MUT=<n>` in the environment turns guard n off). Testing aid only |
| `local/chain-mut` | `efc56b6f9b` | `0007` with a switch on every clause, same mechanism. Testing aid only |

`0001`, `0002`, `0004`, `0005`, `0007` and `0008` are one commit each on `main` (`0002` is two).
`local/statement-passes` and `local/reuse` merge the head of the upstream pull request they port
(`079f1085de` and `f2c791a02a`), so those commits keep their upstream authors.

The `local/` prefix is only the name the branches had in the cloud clone; it is kept because all
the notes use it. This repository's `CLAUDE.md` says a branch that goes to upstream's CI is named
`claude/<topic>`: when a patch is prepared for a pull request, put it on a new branch of that
form, rebased onto the `main` of that day, as one commit.

### The notes (`timlouw/thane`, branch `ccr-a7194f0e-v1ufup`)

Everything that is not Bun source is in the owner's framework repository, in the folder
`scripts/bundler-compare/upstream/`:

```sh
git clone --depth 1 --branch ccr-a7194f0e-v1ufup https://github.com/timlouw/thane thane-notes
```

| Path in that folder | |
| --- | --- |
| `README.md` | **Read this next.** The pieces, what each is worth in bytes, every check and its numbers, the bugs found on the way, and the order in which to send things |
| `pr/A…`, `pr/B…`, `pr/C…`, `pr/E…`, `pr/F…` | pull request descriptions for `0001`, `0004`, `0005`, `0007`, `0008`, in the two headings upstream asks for. `pr/E-optional-chain-parens.md` begins with a table of what ran on which commit |
| `patches/` | one diff per patch against `2afc495867`, and `all-combined.patch` (the tree of `local/all9`) |
| `probes/` | one small program per bug: Node prints one thing, an unpatched Bun another |
| `fuzz/` | the differential fuzzer (random functions, every build run under Node, esbuild as the control) |
| `tools/` | the scripts named below |
| `results/` | the counts behind every table; `results/README.md` says how to read them; `results/commits-in-the-fork.tsv` maps commit ids |

Keep the notes there up to date as you go (the `pr/` drafts and the tables in `README.md` are the
record the final report is written from). Commit them in that repository; the owner decides where
that branch goes.

### Commit ids: the notes name other ids than this fork has

The cloud clone's commits carried a placeholder author. For the fork, the commits of this work
(not upstream's) were given a proper author and the attribution lines; trees, parents outside the
work, dates and message texts are the same, and that was checked commit by commit. So an id in the
notes or in a result file is the left column, and what you have is the right one:

| Branch or build | In the notes | In this fork |
| --- | --- | --- |
| `local/this-binding` | `b328c94646` | `f51d9d7096` |
| `local/arrow-parens` | `b36878303c` | `dc1749cf08` |
| `local/statement-passes` | `02bfa329b0` | `61312f8915` |
| `local/called-arrow` | `d216354ad6` | `0b0ea5dcb3` |
| `local/let-undefined` | `c2d7444d3d` | `c8fd65ca87` |
| `local/reuse` | `1215c2bc0c` | `3284ddfe91` |
| `local/chain-parens` (build `chain5`) | `52851018d7` | `3fc384ed75` |
| `local/esm-this` | `b599836723` | `0d121e0c57` |
| `local/all9` | `6b34a9c29e` | `dfaef50998` |
| `local/all9`, one commit earlier | `a5f72138ed` | `f5a585bdc9` |
| `local/all9`, two commits earlier (build `all9`) | `608e164509` | `a2442e982f` |
| `local/mut` | `7e74cb47ee` | `d07a4cfff3` |
| `local/chain-mut` (build `chainmut`) | `ff70fa9a6a` | `efc56b6f9b` |

`14308e2a2f` (build `chain3`) and `44ec4e948e` (build `chain4`) are earlier versions of `0007`
that are on no branch and were not published. What differs between them and the final commit is
described at the top of `pr/E-optional-chain-parens.md`.

## State of each piece

"Verified" below means on a debug build, Linux x64, in the cloud container. Nothing has run on any
other platform, on a release build, or on your machine.

| Patch | State |
| --- | --- |
| `0001`, `0002`, `0004`, `0005`, `0006` | Finished and measured as `README.md` describes. Not touched since |
| `0003` | Port of an upstream PR. Measured as `README.md` describes |
| `0008` | Finished and verified on its final commit: IR tests, 71 AOT programs, the whole-tree comparison (15 files print something else, each accounted for), the 81-file sweep, and a 129-file sweep of tests that load and run modules (`pr/F-esm-top-level-this.md`, `results/0008/`) |
| `0007` | **Source is final, verification is not.** On the final commit: its three test files pass (266 / 0, 199 / 0, 59 / 0), the five new tests fail on `main`, `rustfmt` and `prettier` are clean, and its two new AOT programs pass in all four ways (and fail on `main`). Everything else ran on an earlier version; see step 1 |
| all together (`local/all9`) | **The final commit has never been built.** The build two commits earlier (same source but for the last changes of `0007`) passed 8,561 and failed 62 over the sweep, where three files ran while a compiler was using the machine and have to be run again alone; see step 2 |

The sizes in `README.md` ("What each piece is worth to thane") were measured on the stack before
`0008` and before the rework of `0007`. Neither should change a byte of a bundle; that has not
been measured again.

## What is left, in order

### Step 0: a place to work

Follow upstream's own instructions to build (`CONTRIBUTING.md`, and `bun bd` in `CLAUDE.md`). What
the cloud used, for comparison: Linux x64, Bun 1.4.5 on `PATH` to run the build scripts, `rustup`
with the toolchain `rust-toolchain.toml` pins (`nightly-2026-11-14`), Node 22, and
`bun scripts/build.ts --profile=debug` (the `build:debug` script; `bun bd` is the same with quiet
logs). A debug binary is 1.7 GB and a worktree's `build/` folder grows to about 18 GB.

**Platform: Linux x64.** Every number in the notes comes from it. On a Windows machine that means
WSL 2, with the clones inside the Linux file system (under `~`, not under `/mnt/c`, where a tree
of 100,000 files and a build are far slower), and with the agent's own session started inside WSL
so that its shell is the Linux one. The cloud container had 4 cores and 15 GB of memory, which was
enough; WSL gives a distribution less memory than the host has (`free -g` shows it, `.wslconfig`
raises it), and a build that is killed without an error has usually run out of it. A native
Windows build is supported upstream (`docs/project/building-windows.mdx`) but is a different
setup (Visual Studio, a PowerShell session prepared by `scripts/vs-shell.ps1`), its debug build
has no AddressSanitizer (on by default on Linux and macOS only), and the bash tools of the notes
have never run there. Windows matters at the end, for CI: `bun run rust:check-all` (step 4)
compiles every platform's code from Linux.

Several builds have to exist side by side, because nearly every check compares a patched build
with `main`. The tools expect this layout (`BUN_WORK` is any folder; `tools/run-tests.sh` reads it
from the environment):

```
$BUN_WORK/
  bins/<name>/bun-debug      a copy of build/debug/bun-debug of each build (the folder name is the build's name)
  <worktree>/                one `git worktree` per branch that is being built or tested
  results/<name>/            what run-tests.sh writes
```

`CLAUDE.md` says not to run `build/debug/bun-debug` directly; that is about not testing a stale
build. Here a copy of each finished build is kept on purpose, under the name of what it was built
from, and a test tree is always run with the binary that belongs to the question (the patched
tree's tests with the patched binary, and the same tests with `main`'s binary to see them fail).
Set `BUN_DEBUG_QUIET_LOGS=1` for every run of a debug binary.

Build names the notes use: `main` (`2afc495867`), `chain5` (final `0007`), `chainmut`
(`local/chain-mut`), `all10` (the final `local/all9`; `all9` was the build two commits earlier).

**First build `main` at `2afc495867` and keep it.** Every "as `main`" in the notes is a
comparison with a `main` built on the same machine: in the cloud, `main` itself failed 33 of the
8,571 tests of the sweep (tests that build a 1.8 GB executable, tests that time out under load;
the list is in `README.md`). Your machine will fail a different set. Measure it; do not copy it.

The shell scripts in `tools/` are bash. `run-tests.sh`, `mutants.sh`, `mutants-0007.sh` and the
`.mjs` tools take their paths as arguments or from `BUN_WORK`. `verify-chain5.sh`,
`verify-all10.sh`, `verify-rest.sh`, `sweep-streams.sh`, `iso-*.sh` have the cloud's paths in them
and waited on that container's build logs: read them as the list of what was queued, and run the
steps below instead.

### Step 1: verify `0007` on its final commit (`local/chain-parens`)

Build it (`chain5`) and `local/chain-mut` (`chainmut`). `T` is the notes' `tools/` folder, the
worktree is at `local/chain-parens`.

1. **Own tests**, as a sanity check of your build:
   `test/bundler/transpiler/transpiler.test.js`, `test/bundler/bundler_edgecase.test.ts`,
   `test/bundler/esbuild/ts.test.ts`. Cloud, final commit: 266 / 0, 199 / 0, 59 / 0. The same
   files with `main`'s binary: 263 / 3 and 197 / 2 (the five new tests).
2. **The 16 quote programs of `--compile --aot`** (`T/list-aot-quotes.txt`), from the worktree:
   `bun-debug test/aot/run-parallel.ts --jobs=2 --files-from=T/list-aot-quotes.txt`. It prints one
   JSON line per program and way; a program passes when its last line has `"state":"pass"` and four
   ways that pass. Cloud, final commit: the two new programs
   (`quotes-of-new/a-chain-or-a-called-tag-in-brackets.js`,
   `quotes-of-new/a-chain-in-brackets-behind-a-type.ts`) pass; the run was stopped before the other
   14 finished. On `main` the two new ones fail (plain Bun reports a syntax error) and the 14 pass.
   Each compile took over a minute per way on the cloud's debug build.
3. **Every clause is needed**:
   `T/mutants-0007.sh <chainmut binary> <worktree> out.tsv T/list-aot-quotes.txt`.
   With `none` everything passes; each of 1 to 10 (printer and parser) must fail at least one of
   five tests, each of 11 to 17 and 19 (the quotes; there is no 18) must fail one of the two new
   programs or one of the 14 others. Cloud: 1 to 16 each failed a test on the commit before the
   last change; the last change removed two conditions and renumbered (15 is now the `Dot` arm, 16
   the `Call` arm, 17 the `Index` arm, 19 `skip_to_written_expression`), and 11 to 19 have **not**
   run since. `results/0007/mutants-on-the-build-before-the-last-change.tsv` is the earlier run.
4. **The sweep**: the 81 test files of `T/list-bundler.txt` on `main` and on `chain5`
   (`T/run-tests.sh <name> <worktree> T/list-bundler.txt sweep-<name>`, then
   `node T/compare-sweeps.mjs $BUN_WORK/results sweep-main sweep-chain5`). Any file whose counts
   differ from `main`: run it alone on both, and report the result of the run alone (in the cloud
   every such difference was a 5-second timeout under load or a full disk). Only the first version
   of `0007` was ever swept.
5. **The 18 other bundler files that build no executable** (`T/list-bundler-rest.txt`: `css/`,
   `resolver/`, six at the top) on `main` and on `chain5`. Never run on any build.
6. **Round trip of the printer.** `acorn` 8.19.0 was used (`npm i acorn`, the file is
   `node_modules/acorn/dist/acorn.js`):
   ```sh
   node T/roundtrip-gen.mjs acorn.js sources.json            # 509,448 sources
   node T/roundtrip-gen.mjs acorn.js sources3.json 3 400000  # 389,784 sources
   <bun-debug of a build> T/roundtrip-print.mjs sources.json printed-<name>.json    # once per build, both source files
   node T/roundtrip-compare.mjs acorn.js sources.json printed-main.json printed-chain5.json report.txt indices.json
   node T/roundtrip-run.mjs sources.json printed-chain5.json all run-chain5.txt     # under Node, not Bun
   ```
   Measured on `14308e2a2f` (and `44ec4e948e` printed byte for byte the same): depth 2, `main`
   460,989 agree / 4,053 do something else / 44,291 do not load / 115 skipped, the patch 509,333 /
   0 / 0 / 115; depth 3, `main` 334,534 / 4,150 / 51,100, the patch 389,784 / 0 / 0. 54,798
   sources are printed differently, 497 of them were right on `main` (377 with fewer parentheses,
   90 with more, 30 where two chains are joined). The final commit changed only the parse error
   and the AOT quotes after that, so its print should be byte for byte the same again; confirm it.
7. **Nothing else changes without bundling**: in a worktree at `main`'s tree, with each binary,
   `bun-debug T/transpile-hash.mjs out-<name>.tsv test`, then compare the two files. Expected: one
   file differs (`test/aot/ir/lower/programs/language/param-parentheses-five-more-texts.mjs`,
   which holds the forms the patch prints differently). Measured on `14308e2a2f`.
8. **IR tests of the AOT front end**: `cargo test -p bun_aot --test ir_tests` in the worktree, with
   `BUN_CODEGEN_DIR=<a finished build>/build/debug/codegen` and a `CARGO_TARGET_DIR` of its own.
   Cloud: 2,661 of 2,663 pass on `main` and on `14308e2a2f`. The two that fail on both,
   `members/member-chain-of-1900-links.js` and `members/optional-chain-of-2100-links.ts`, are
   nested too deep for an unoptimized test build.
9. Then rewrite the state block at the top of `pr/E-optional-chain-parens.md` and the row
   "`0007`, final" in `README.md` with what you measured.

### Step 2: build and verify everything together (`local/all9`)

Build `dfaef50998` (`all10`).

1. Own tests: `bundler_minify.test.ts`, `transpiler/transpiler.test.js`,
   `bundler_edgecase.test.ts`, `bundler_npm.test.ts`, `esbuild/default.test.ts`,
   `esbuild/ts.test.ts`, all under `test/bundler`.
2. The sweep and the 18 other files, as in step 1. Run `jsx-production`, `bun-build-dts` and
   `macro-test` with nothing else running: in the last cloud sweep they gave 0 / 32, 10 / 14 and
   85 / 2 while a compiler was running.
3. Round-trip print and execution check against `main`; the whole-tree comparison; the IR tests.
4. **Account for every file the whole-tree comparison lists.** Alone, `0007` changes one file and
   `0008` changes 15 (`results/0007/files-whose-transpiled-output-changes.txt`,
   `results/0008/files-whose-transpiled-output-changes.txt`). The whole `test` tree was compared
   only for those two alone. The earlier stack was compared on a smaller set (Node's parallel
   tests, `test/bundler` and thane's sources, 12,538 outputs) and printed what `main` prints for
   all of it, so what `0001` changes elsewhere in `test` is not known yet. Every file whose
   output differs from `main`'s on the stack must be explained by one patch and be what that
   patch intends.
5. `0008` changes the AOT front end: the 71 programs of `T/list-aot-this.txt` on `main` and on the
   stack. Alone, `0008` and `main` both passed 69 and failed the same 2 (an assertion of the debug
   build of JavaScriptCore).
6. The 129 test files that load and run modules (`T/list-runtime-sweep.txt`) on `main` and on the
   stack, since `0001`, `0007` and `0008` all change what `bun run` executes. Only `0008` alone
   was run over them.
7. The mutants of `0004` and `0005` (`T/mutants.sh` on a build of `local/mut`) only if either
   patch changes: they have not since `results/mutants.tsv`.

### Step 3: AOT tests that build with minification

Never run. 57 files under `test/aot` mention `minify` (`git grep -l -i minify -- test/aot`). Run the
test files among them on `main` and on the stack and compare. These build standalone executables;
the cloud's disk was too small for them.

### Step 4: what a faster machine makes possible

None of this ran in the cloud, and `README.md` says so under "Not run". In order of what a
reviewer would ask for first:

1. The other 70 files under `test/bundler`, which build standalone executables.
2. The AOT corpus under `test/aot/parallel` on `main` and on `0007` and `0008`, since both change
   the parser or the AOT front end (`test/aot/README.md` says how upstream runs it).
3. `bun run rust:check-all` on each patch (compiles for every platform).
4. Node's own tests in full (`test/js/node/test/parallel`); the cloud ran every fourth and every
   sixteenth file (`T/node-sample.mjs`).
5. A release build, for the sizes of thane's bundles (step 5) and so that anything said about
   speed is measured.

### Step 5: the sizes again, on the final stack

In the thane repository, `scripts/bundler-compare/` (`apps.ts`, `measure.mjs`,
`runtime-bundles.ts`; the comment at the top of each says how to run it, and `apps.ts` needs
`EXPERIMENT_BUNDLER=bun` and the Bun under test as the `bun` that runs it). Expected: the row
"all (`local/all9`)" of the notes' table, byte for byte.

### Step 6: rebase

Upstream's `main` moves every day. Each patch goes onto the `main` of the day it is sent, as one
commit on a branch named `claude/<topic>`, and is built and tested there again (own tests at the
least, and that the new tests fail on that `main`). `EXPECTED_VERSION` is 54 on `2afc495867`;
`0001`, `0007` and `0008` each set 55, `local/statement-passes` has 56, `local/all9` has 58. On a
rebase it is `main`'s value plus one, and whichever patch lands first takes the number.

### Step 7: the report the owner is waiting for

For each piece: how big the change is, what passed and what failed (and what was never run), the
bugs found on the way, how likely upstream is to take it, and how to send it. `README.md` has the
material, including the section "Sending it" with the order (the three bug fixes first, each on
its own; `0002`; then `0004` and `0005` after upstream's own PRs 41158 and 41159; `0003` and `0006`
are upstream's own PRs, where what can be offered is evidence). Upstream's PR 41159 already carries
a part of `0001` and of `0007`: check its state, and the state of 49581, 41158 and 41848, before
anything is sent, because they may have landed, changed or been closed since 8 December 2026.

## Things that cost time to find

- **"The sweep" is 81 of the 169 test files under `test/bundler`**, not all of them. 70 of the
  others build standalone executables, 18 do not; none of those 88 has been run.
- **A test count that differs from `main` under load is usually a timeout.** Tests have a 5-second
  default and a debug build is slow. Run the file alone before believing it.
- **`0004` and `0005` run only when bundling, on purpose.** Syntax minification is on for every
  file `bun run` executes; an ungated `0004` made Node's `test-assert.js` fail under `bun test`.
  Upstream gates its own newer rewrites the same way.
- **`bun fmt` formats only `*.test.*` and `*.spec.*` under `test`** (`bunfig.toml`). AOT program
  fixtures are not formatted, and prettier's complaints about them do not matter.
- In AOT fixtures, `// Reference: bun build --compile` and "Plain Bun prints another output." are
  upstream's own conventions. `testaot print --wire` only checks the wire format.
- **`bun fmt` and `bun lint` have a parser of their own**, which already refuses `new a?.b()`.
- In `0007`, `Level::Member` in the parser is used only for the target of `new`
  (`src/js_parser/parse/parse_prefix.rs`), which is what the new parse error relies on; the error
  is reported once per chain, as esbuild does.
- `src/sema/fold.rs` folds a `Dot` only with `chain: Chain::No`.
- Bugs that are on `main`, were found here and are **not** fixed by any patch are in `README.md`
  under "Found on the way" (a fold that names an anonymous function, `with` and a folded callee,
  a tag after a dropped `?.`, quotes of a chain on a literal in an executable, and more). Each is
  a possible issue or patch of its own; none has been reported.
- A cloud debug build of the AOT tests writes about 1.8 GB per executable. Watch the disk.
