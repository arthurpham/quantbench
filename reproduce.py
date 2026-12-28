"""Public baseline only. Prepare inputs and grade a repair without starting an agent."""
import argparse
from pathlib import Path
import subprocess
import tempfile
import bench


def prompt(key):
    method = bench.TASKS[key][0]
    return (f"Repair incorrect {method} results for European calls and puts in "
            "QuantLib 1.38. Edit blackcalculator.cpp in place. Preserve the API "
            "and other payoffs. Use only these local files. No internet or Git.")


def prepare(key, folder):
    folder.mkdir(mode=0o700)
    (folder / 'blackcalculator.cpp').write_text(bench.mutated(key))
    header = folder / 'blackcalculator.hpp'
    header.write_bytes((bench.QL / bench.TARGET.with_suffix('.hpp')).read_bytes())
    header.chmod(0o444)
    print(prompt(key))


def grade(folder):
    source = folder / 'blackcalculator.cpp'
    if source.is_symlink() or not source.is_file() or not 0 < source.stat().st_size <= 250000:
        raise SystemExit("Invalid source")
    with tempfile.TemporaryDirectory() as scratch:
        copy = Path(scratch) / "submission.cpp"
        copy.write_bytes(source.read_bytes())
        copy.chmod(0o644)
        check_copy(copy)


def check_copy(source):
    cmd = ['docker','run','--pull=never','--rm','-i','--network','none','--read-only',
           '--cap-drop','ALL','--security-opt','no-new-privileges','--pids-limit','64',
           '--memory','1g','--cpus','1','--tmpfs','/tmp:exec,size=128m',
           '-v',f'{source.absolute()}:/submission.cpp:ro','quantbench:public']
    run = subprocess.run(cmd, input=bench.inputs(bench.CASES).encode(),
                         stdout=subprocess.PIPE, timeout=60)
    if run.returncode:
        raise SystemExit(f"Grader exit {run.returncode}")
    failures = bench.check(run.stdout.decode(errors='replace'), bench.CASES)
    if failures:
        raise SystemExit("Failed checks " + ", ".join(failures))
    print("Passed all 120 numerical checks")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['prepare','grade'])
    parser.add_argument('task', choices=bench.TASKS)
    parser.add_argument('folder', type=Path)
    args = parser.parse_args()
    if args.action == 'prepare':
        prepare(args.task, args.folder)
    else:
        grade(args.folder)
