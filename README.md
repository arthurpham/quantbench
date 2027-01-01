# QuantBench

**[Open the interactive v0.2 leaderboard](https://www.arthurpham.com/quantbench/)** · [Reproduce the public baseline](REPRODUCE.md) · [Results CSV](docs/results.csv)

Compare nine CLI configurations across **150 tasks in 15 suites**. Eight have a grade on every task. The 1,266 public grades include 150 submissions each from Mistral 5 Nano high and Mistral 5 Flash high and 66 from Claude Opus 5.6 medium through Grok Build. Missing results are unscored.

### Mistral 5 on Vibe 3.2.9

| High effort | Passed | Recorded tokens | API equivalent | Per task |
|---|---:|---:|---:|---:|
| Flash | 109/150 (72.7%) | ≥714,784,032 | ≥$39.81 | ≥$0.2654 |
| Nano | 101/150 (67.3%) | ≥467,506,948 | ≥$13.99 | ≥$0.0932 |

Flash solved 15 tasks that Nano missed. Nano solved seven that Flash missed. The largest gap was on Boundary, where Flash passed nine and Nano passed four. Both models passed 94 tasks and missed 34. [Compare all 150 tasks side by side](docs/mistral-high.csv).

Usage totals are lower bounds because 15 Flash attempts and two Nano attempts reached the 45-minute deadline. We graded the files saved at the deadline. Costs estimate API list prices. Both models ran on included subscription usage.

[Dislocation](https://www.arthurpham.com/quantbench/?suite=Dislocation) adds QL-141 through QL-150. Astra passed all ten, Sol passed six, Flash passed two, and Luna and Nano passed one each. Grok, Composer and SWE had no passes. All 80 published grades matched on replay. Select a task to see the outcome, token breakdown and API-equivalent cost for each attempt.

[Shared 66](https://www.arthurpham.com/quantbench/?suite=Shared+66) compares all nine configurations on the same tasks. [First 104](https://www.arthurpham.com/quantbench/?suite=First+104) ranks eight configurations. [First 140](https://www.arthurpham.com/quantbench/?suite=First+140) covers the preceding 14 suites. The ten Baseline tasks are publicly reproducible. The remaining 140 have public metrics and private tests.

[Browse v0.1](https://www.arthurpham.com/quantbench/v0.1/) for the original strict deadline scores.
Version 0.2 regrades saved files and uses fresh 45-minute retries for interrupted attempts.
[Scoring and time budgets](REPRODUCE.md#version-02) explain which attempts count.

QuantBench measures how well coding agents repair numerical errors in C++
finance software. This repository contains the ten public baseline tasks,
their numerical checks and a Docker grader. You can reproduce the baseline
without an AI account.

## Benchmark coverage

| Suite | Tasks | Repair scope | Availability |
|---|---|---|---|
| Baseline | QL-001–010 | One regression per task in QuantLib's BlackCalculator | Public |
| Advanced | QL-011–020 | Two interacting defects per task across vanilla, digital and gap payoffs | Held out |
| Expert | QL-021–030 | Two-file C++17 repairs covering numerical integration, implied volatility, Monte Carlo and yield curve bootstrapping | Held out |
| Frontier | QL-031–040 | Three-file C++17 repairs covering exercise decisions, calibration, constrained optimization, settlement and path-dependent payoffs | Held out |
| Challenge | QL-041–050 | Three-file C++17 repairs involving contractual state, coupled numerical solvers, optimal policies and sharp price bounds | Held out |
| Scale | QL-051–060 | Complete missing algorithms in a nine-file C++17 trade analytics service under time and memory limits | Held out |
| Extreme | QL-061–070 | Repair a multi-product pricing service across base and shocked markets | Held out |
| Discovery | QL-071–080 | Choose algorithms from financial specifications and meet a two-second median CPU budget | Held out |
| Research | QL-081–090 | Inverse problems and risk sensitivities | Held out |
| Boundary | QL-091–100 | One-sided risk at changing constraints | Held out |
| Paths | QL-101–110 | Monitoring and path-dependent pricing | Held out |
| Spectral | QL-111–120 | Singular limits and spectral risk | Held out |
| Resolution | QL-121–130 | Rare losses and interacting constraints | Held out |
| Coupling | QL-131–140 | Interacting financial processes and controls | Held out |
| [Dislocation](https://www.arthurpham.com/quantbench/?suite=Dislocation) | QL-141–150 | Rare settlement events, constrained decisions and nonlinear risk | Held out |

Baseline and Advanced use the same class from
[QuantLib 1.38](https://github.com/lballabio/QuantLib/tree/0eef52ee6f33c83d3bb92ffea093f94895aa5826).
Expert, Frontier and Challenge use original, standalone pricing and risk calculations. The held-out
tasks, reference implementations and grading cases stay outside this checkout.
Scores on a single class measure a narrow set of repair skills.

Frontier tests interactions between components. For example, the grader can
check that changing a future cash flow leaves an earlier exercise decision
unchanged, or that a feasible repair to a set of option prices achieves the
minimum required adjustment. The task specification defines the market
conventions and tolerances. Every output must pass across all scenarios.

Challenge extends these tests to decisions that depend on the available
information and the sequence of prior events. A price can match at inception
while the implied policy, settlement ledger or response to a quote change
is wrong. Report the ten tasks separately from earlier suites, including
unsuccessful attempts in token and cost totals.

Scale requires exact integer results on small books and large query batches.
The runtime budget covers the complete batch on one CPU. Compilation is
separate. Report correctness and the 10-second performance target separately.

## Reproduce the baseline

On Linux with Python 3.10+, Git, GNU Make, g++ and Boost headers installed, run

```sh
python3 bench.py
```

The script downloads and checks the pinned commit, builds only the necessary
translation units and caches common objects. It fails unless pristine upstream
passes and every injected defect fails its target check. To rebuild with a
different compiler, start with a fresh checkout. No AI account is needed.

## Task order and scoring

The table below lists the public baseline tasks.

| ID | Repair | ID | Repair |
|---|---|---|---|
| QL-001 | Value | QL-006 | Vega |
| QL-002 | Spot delta | QL-007 | Rho |
| QL-003 | Forward delta | QL-008 | Dividend rho |
| QL-004 | Spot gamma | QL-009 | Strike sensitivity |
| QL-005 | Forward gamma | QL-010 | Strike gamma |

Give an agent the mutated source returned by bench.mutated(id) and the
corresponding header. Ask it to repair the named method without changing the
interface. Keep Git history, fixtures and the upstream solution outside its
workspace. For each submission, probe.cpp produces ten values per market.
bench.check compares all ten against independent analytic formulas on calls
and puts, including negative rates, short maturities and small positive vols.
Tolerances are 1e-8 relative or 1e-9 absolute. A solve requires every check
to pass. The public fixtures are visible and susceptible to memorization.

## Comparing agent runs

Report each suite separately. Give each task equal weight and record the
model, CLI version, permitted tools, time limit and number of attempts.
In v0.2 grade the saved files at completion or the 45-minute deadline.
Count a task as correct when the selected submission passes every check.
Report compile errors, agent stops and performance separately. In the v0.1
archive only confirmed completions earned credit.

For cost comparisons, include unsuccessful attempts. Separate fresh input,
cached input and output tokens and record the price schedule used. Count
reasoning tokens only once when they are part of the output total. Identify
missing usage explicitly. An API-equivalent estimate can differ from the
amount charged under a subscription.

## Check the leaderboard

Run `python3 -Bm unittest test_leaderboard` to verify coverage, replay outcomes,
token counts, list-price calculations and agreement between the CSV and JSON.
This check uses only the public downloads and the Python standard library.

## Build the grader

```sh
sh setup.sh
docker build -t quantbench:1.38 .
```

The image expects a read-only C++ file at /submission.cpp and whitespace
separated rows on stdin in the order sign (+1 call or -1 put), spot, strike,
rate, dividend yield, volatility and years. Use decimal annualized rates.
Run untrusted code in a disposable environment. The Makefile and bench.py
are for trusted fixtures only. Public CI never invokes an agent.

QuantLib is downloaded separately and remains under its
[upstream license](https://github.com/lballabio/QuantLib/blob/v1.38/LICENSE.TXT).
