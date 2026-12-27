# QuantBench

A pilot benchmark for coding agents working on quantitative finance software.
The first ten tasks inject one regression each into the real C++ BlackCalculator
from [QuantLib 1.38](https://github.com/lballabio/QuantLib/tree/0eef52ee6f33c83d3bb92ffea093f94895aa5826).
These synthetic exercises share one class. Scores measure a narrow set of
Black formula repairs and cannot establish general quant development ability.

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
