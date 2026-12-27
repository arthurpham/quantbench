"""Small, deterministic repair tasks against QuantLib 1.38."""
import math
import subprocess
from pathlib import Path
from statistics import NormalDist

ROOT = Path(__file__).resolve().parent
QL = ROOT / ".cache/QuantLib"
TARGET = Path("ql/pricingengines/blackcalculator.cpp")
REV = "0eef52ee6f33c83d3bb92ffea093f94895aa5826"
# Method, original fragment and injected regression. Order matches probe.cpp.
TASKS = {
    "QL-001": ("value", "discount_ * (", "("),
    "QL-002": ("delta", "forward_ / spot", "1.0"),
    "QL-003": ("deltaForward", "discount_ * temp2", "temp2"),
    "QL-004": ("gamma", "2.0 * DalphaDs", "DalphaDs"),
    "QL-005": ("gammaForward", "2.0 * DalphaDforward", "DalphaDforward"),
    "QL-006": ("vega", "std::sqrt(maturity)", "maturity"),
    "QL-007": ("rho", " - value()", ""),
    "QL-008": ("dividendRho", " - alpha_ * forward_", " + alpha_ * forward_"),
    "QL-009": ("strikeSensitivity", "beta_ * DxDstrike_", "beta_ * x_"),
    "QL-010": ("strikeGamma", "2.0*DbetaDstrike", "DbetaDstrike"),
}
CASES = [(sign, *market) for sign in (-1, 1) for market in (
    (100, 100, .05, .02, .2, 1), (80, 95, -.01, .04, .35, 2.5),
    (125, 100, .01, 0, .3, .5), (100, 101, .02, .03, .15, .01),
    (100, 100, 0, 0, .001, .5), (40, 100, .02, .01, .18, 1),
)]


def mutated(task):
    name, old, new = TASKS[task]
    src = (QL / TARGET).read_text()
    start = src.index(f"Real BlackCalculator::{name}(")
    end = src.index("\n    }", start)
    body = src[start:end]
    if body.count(old) != 1:
        raise ValueError(f"Unexpected source for {task}")
    return src[:start] + body.replace(old, new) + src[end:]


def expected(sign, s, k, r, q, vol, t):
    normal = NormalDist()
    df, carry = math.exp(-r*t), math.exp(-q*t)
    f = s*carry/df
    sd = vol*math.sqrt(t)
    d1 = math.log(f/k)/sd + sd/2
    d2 = d1 - sd
    a = sign*normal.cdf(sign*d1)
    b = -sign*normal.cdf(sign*d2)
    pdf = normal.pdf(d1)
    return (s*carry*a + k*df*b, carry*a, df*a, carry*pdf/(s*sd),
            df*pdf/(f*sd), s*carry*pdf*math.sqrt(t), -t*k*df*b,
            -t*s*carry*a, df*b, df*normal.pdf(d2)/(k*sd))


def inputs(cases):
    return "".join(" ".join(map(str, row)) + "\n" for row in cases)


def check(output, cases):
    rows = output.splitlines()
    if len(rows) != len(cases):
        return ["row_count"]
    failures = set()
    for line, case in zip(rows, cases):
        try:
            values = list(map(float, line.split()))
        except ValueError:
            return ["format"]
        if len(values) != len(TASKS):
            return ["column_count"]
        for (name, _, _), actual, ref in zip(TASKS.values(), values, expected(*case)):
            if not math.isclose(actual, ref, rel_tol=1e-8, abs_tol=1e-9):
                failures.add(name)
    return sorted(failures)


def verify():
    """Only build trusted upstream and benchmark fixtures on the host."""
    subprocess.run(["sh", "setup.sh"], cwd=ROOT, check=True)
    for task in [None, *TASKS]:
        src = ROOT / ".cache/fixture.cpp"
        src.write_text(mutated(task) if task else (QL / TARGET).read_text())
        subprocess.run(["make", "-sj2", f"SRC={src}"], cwd=ROOT, check=True)
        run = subprocess.run([ROOT / ".cache/build/probe"], text=True, check=True,
                             input=inputs(CASES), capture_output=True, timeout=5)
        errors = check(run.stdout, CASES)
        print(task or "upstream", errors, flush=True)
        if (task and TASKS[task][0] not in errors) or (not task and errors):
            raise RuntimeError("Unexpected fixture result")


if __name__ == "__main__":
    verify()
