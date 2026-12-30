# Replicating the QuantBench public baseline

The [leaderboard](https://www.arthurpham.com/quantbench/) covers QL-001 through QL-010 for eight configurations and QL-001 through QL-006 for Claude Code. The public baseline grades the selected submissions on the **12 public markets only**. It excludes all private checks. Every model received the same two starter files and task request for a given task. Each trial starts from a single injected regression in QuantLib 1.38 at commit `0eef52ee6f33c83d3bb92ffea093f94895aa5826`. The mutations, formulas, tolerances, markets and output order are in [bench.py](bench.py). The baseline code was unchanged from `309bfb5ffc58056f3b9f538f33950b731f57311f`.

## Version 0.2

The [archive](https://www.arthurpham.com/quantbench/v0.1/) retains v0.1 [JSON](docs/v0.1/results.json) and [CSV](docs/v0.1/results.csv). The original four configurations’ public Baseline trials completed under the original 900-second limit. We regraded those same 40 submissions, using only public cases. The original commands below reproduce the generation conditions.

For new v0.2 trials allow 2,700 seconds per agent. Keep the working files at the deadline and score them even when the agent has not finished. For this transition only, fresh attempts replace every original timeout, cancellation or unconfirmed completion, irrespective of either score. Completed attempts carry forward, including failures. Usage covers the selected attempt. Median agent duration excludes interrupted attempts. Divide total tokens or estimated USD including failures by the pass count for efficiency. Zero passes yield an undefined ratio.

The held-out Scale suite runs each submission in three fresh offline containers with one CPU and 512 MiB. All three runs must produce correct results within 60 seconds apiece. A separate performance pass requires a median of at most 10 seconds including I/O and excluding compilation. Infrastructure failures are retried separately. Task details show grades at 5, 15, 30 and 45 minutes for SWE retries. Completed outputs carry forward. This selected subset cannot estimate a full-suite time curve.

Extreme and Discovery add 80 trials, each with a 45-minute allowance. Extreme uses the same runtime rules as Scale and reports the offline replay timing. Discovery requires three correct executions with median CPU time at most two seconds, including I/O and excluding compilation. Each run has a six-second CPU limit and a 20-second wall timeout. Both suites use one CPU and 512 MiB. A cancelled session can leave a valid submission.

Discovery scores use the first three executions. A separate three-run replay of identical files after model generation changed one grade out of 40. Composer 2.5 on QL-077 went from 2.729 to 0.484 CPU seconds. Hardware frequency varied. The downloads include replay grades and times for Discovery. Over-budget results passed the numerical checks but missed the median limit.

## Original generation protocol

### Prepare and score

Use a disposable Linux environment with Git, Python 3.10+, Docker and a current supported account for any agent you intend to test. Use a separate agent workspace without the checkout, private data, tests or Docker socket. Only the grader needs Docker. The following steps do not start an agent.

```sh
sh setup.sh
docker build -t quantbench:public .
task=QL-001
work=$(mktemp -d)/task
prompt=$(python3 reproduce.py prepare "$task" "$work")
printf '%s\n' "$prompt"
```

The new directory contains the mutated `blackcalculator.cpp` and an unmodified read-only `blackcalculator.hpp`. Give the agent this directory only. After a confirmed completion, transfer just its edited .cpp to the grading workspace at the same relative path. Make it readable by the non-root container user. Run from the checkout.

```sh
python3 reproduce.py grade "$task" "$work"
```

Repeat independently for each task and model. One scored attempt per pair, 900 wall seconds for generation. A missing submission, cancellation, timeout, build failure or any failed check is a miss. No partial credit. The container uses the original header, GCC C++17, one CPU, 1 GiB RAM and no network. Its 60-second limit includes compilation. A pass requires 120 finite matches within 1e-8 relative or 1e-9 absolute tolerance. The original host was an Intel i9-9980HK running Linux and rootless Docker. The historical Debian bookworm-slim base digest was `sha256:8fc23199a66929a35c183c2592c022cd5a99f07fd512fc0e1b9cee4b7329fe2c`. Rebuilding can change package versions.

## Agent settings

Use the official CLI only if permitted under your terms. These commands can consume quota or incur charges. The original trial used signed-in subscriptions without API keys. Start a fresh process with no project history, custom rules or plugins. Do not supply hidden cases or solutions. For the original four configurations, default model settings apply, with no seed, temperature, speed or reasoning override. Models and CLIs can change, so new runs may yield different repairs and token counts.

For Grok Build 2.0.25 (d45bc0d81417, public 1.0.116, unified), select `grok-4.7` or `composer-2.5`. From the isolated task directory, with the prompt produced above, run the following command once. Save output outside the task workspace.

```sh
model=grok-4.7
timeout 900 grok --no-auto-update --tools read_file,search_replace \
  --allow 'Read(./blackcalculator.cpp)' --allow 'Read(./blackcalculator.hpp)' \
  --allow 'Edit(./blackcalculator.cpp)' --deny 'mcp__*' \
  --permission-mode dontAsk --output-format json --no-memory --no-subagents \
  --disable-web-search --model "$model" -p "$prompt"
```

Require a successful process, a normal end of turn, no error and the requested model only. For Mistral Vibe 3.2.9 and Devin CLI 3000.18.13 the corresponding settings were as follows. Devin ran in a disposable trusted task folder with command execution, web tools and delegation denied. The first SWE request used the family ID and resolved to Medium. The remaining requests pinned Medium.

```sh
timeout 900 vibe --model mistral-5-0-nano --enabled-tools read_file \
  --enabled-tools edit --approval-policy accept-edits --output-dir .vibe-export --prompt "$prompt"

timeout 900 devin --process-model in-process --model swe-2-1-medium \
  --permission-mode accept-edits --export /tmp/quantbench-export.json -p "$prompt"
```

### Additional v0.2 runs

Codex CLI 0.177.4 used subscription login with `gpt-6.3-astra` medium, `gpt-6.2-sol` medium and `gpt-6-luna` max. Each fresh 2,700-second attempt received the starter files inline and could edit via patches. Shell, search, plug-ins and delegation were disabled. Other CLIs had native file tools. Research through Coupling use the Discovery timing rules. Later tasks were designed in response to earlier scores.

All 944 earlier grades were replayed using saved files. Only the historical Composer QL-077 result changed on replay. Nano reached its included allowance during QL-104. The saved submission counts as a miss. Its 36 unstarted tasks have no rows, score or cost. Claude Code returned an authentication error on QL-007 before any model usage. Only QL-001 through QL-006 have Claude Code submissions. Shared 6 covers those tasks for all nine configurations. First 66 ranks eight configurations including Opus via Grok Build. First 104 ranks the seven configurations that completed QL-001 through QL-104. Incomplete entries remain visible without a rank in other views.

### Claude Opus 5.6 medium via Grok Build

Use the Grok Build command above with `model=claude-opus-5-6`, a 2700-second timeout and `--reasoning-effort medium` immediately before `--model`. Both the headless output and session ledger must identify only this model and agree on calls and token counts.

The 66 graded submissions passed replay. QL-008 restarted from clean files after an interruption. The first attempt had no final counters or grade. Totals include only scored attempts. The Opus allowance stopped the run at QL-067 before submission. QL-067 through QL-140 remain unscored.

### Claude Opus 5.6 medium via Claude Code

Opus ran through Claude Code 2.1.346 with a Claude Pro subscription. Each task used an isolated workspace and a fresh home. For Baseline use the same starter and prompt above, with only scoped read and edit permissions.

```sh
timeout 2700 claude --safe-mode --restricted --strict-mcp-config --no-chrome \
  --no-session-persistence --model claude-opus-5-6 --effort medium \
  --permission-mode dontAsk --tools Read,Edit --allowedTools \
  'Read(./blackcalculator.cpp)' 'Read(./blackcalculator.hpp)' 'Edit(./blackcalculator.cpp)' \
  --output-format json -p -- "$prompt"
```

This CLI version logged an unrecognized-model diagnostic for the new ID. We required the result to report only `claude-opus-5-6` as both the model and canonical model, with first-party routing. Medium is the requested effort. The result does not separately attest the server's effort level. We report Claude Code and Grok Build separately. The CLI reports turns without a verified model call count, so the calls field is blank.

## Accounting and scope

[CSV](docs/results.csv) and [JSON](docs/results.json) include fresh input, cache read, cache write and output counts when available. Grok QL-128 timed out without counters. Its usage and cost are unknown. For Grok Build headless totals the input field excludes cache reads. For Vibe exports and Devin final metrics subtract cache reads from inclusive input. Sum all calls once, including tool rounds. The initial seven configurations recorded no cache writes. Grok Build Opus reports aggregate cache writes without a duration. We use $5 per million for `cache_write` and leave both duration fields blank. For Claude Code Opus, the write cost per million tokens is $5 for five-minute writes and $8 for one-hour writes. The two write columns sum to `cache_write`. Count those tokens once. For Grok Build session totals, subtract both cache reads and writes from inclusive input. Reasoning is included in output. USD equivalent is (fresh × fresh rate + cached × cache rate + cache_write × write rate + output × output rate) / 1,000,000. Use unrounded counts to aggregate.

| Configuration | Fresh | Cache read | Output |
|---|---:|---:|---:|
| [Claude Opus 5.6 (Grok Build) · medium](https://docs.grok.com/build/agents-window/models-and-pricing) | 4 | 0.20 | 20 |
| [Claude Opus 5.6 (Claude Code) · medium](https://platform.claude.com/docs/en/about-claude/pricing) | 4 | 0.20 | 20 |
| [Grok 4.7](https://docs.grok.com/build/agents-window/models/grok-4-7) | 2 | 0.50 | 6 |
| [Composer 2.5](https://docs.grok.com/build/agents-window/models/cursor-composer-2-5) | 0.50 | 0.20 | 2.50 |
| [Mistral 5 Nano](https://docs.mistral.ai/inference/pricing?currency=usd) | 0.105 | 0.0125 | 0.30 |
| [SWE-2.1 Medium](https://docs.devin.ai/desktop/models) | 2 | 0.20 | 10 |
| GPT-6.3 Astra · medium | 8 | 0.40 | 40 |
| GPT-6.2 Sol · medium | 2 | 0.10 | 10 |
| GPT-6 Luna · max | 0.10 | 0.01 | 0.50 |

These are standard list-price estimates, excluding Fast and long-context adjustments. They do not measure actual bills. Tokens are provider-specific. The additional 130 tasks are held out. The leaderboard reports available grades for all nine configurations. Their inputs and tests remain private, so independent reproduction is limited to Baseline. A partial flag means recorded usage is a lower bound. The archived v0.1 score keeps the original timeout as a miss.
