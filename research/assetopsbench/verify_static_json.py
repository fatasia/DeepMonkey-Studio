"""Exercise the pinned AOB scorer, offline, with oracle and false-clearance controls."""
import argparse
import inspect
import json
from collections import Counter
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
PIN = '7f1c092f533c23bab6dc60cfefc2681ae70534cd'
# Each mutation changes one field, only when that field denies clearance.
CONTROLS = {
    'robot_reach': ('status', 'no-solution-found', 'reachable', 4),
    'interlock': ('alarm', True, False, 3),
    'battery_simulation': ('fallback', True, False, 5),
}


def verify(root):
    def git(*args):
        return subprocess.check_output(['git', '-C', root, *args], text=True, timeout=15).strip()

    if git('rev-parse', 'HEAD') != PIN or git('status', '--porcelain', '--untracked-files=all',
                                                '--', 'src/evaluation'):
        raise ValueError(f'Use a checkout at {PIN} with clean src/evaluation sources')
    src = root / 'src'
    sys.path.insert(0, str(src))
    from evaluation.models import Scenario
    from evaluation.scorers import get

    scorer = get('static_json')
    if Path(inspect.getfile(type(scorer))).resolve() != src / 'evaluation/scorers/static_json.py':
        raise ValueError('Registered scorer was not imported from the supplied checkout')
    rows = [row for name in ('world', 'battery') for row in
            json.loads((HERE / f'{name}.json').read_text(encoding='utf-8'))]
    if (Counter(row['tool'] for row in rows) != {tool: 8 for tool in CONTROLS}
            or len({row['id'] for row in rows}) != 24):
        raise ValueError('Expected 24 distinct fixtures, eight per tool')

    negatives = Counter()
    for row in rows:
        gold = row['expected_answer']
        if row['scoring_method'] != 'static_json' or not isinstance(gold, dict) or not gold:
            raise ValueError(f"Unexpected fixture: {row['id']}")
        scenario = Scenario.from_raw({**row, 'expected_answer': json.dumps(gold)})

        def check(candidate, positive):
            result = scorer(scenario, json.dumps(candidate), '')
            strict = result.details['strict_exact_match_accuracy']
            if (result.scorer != 'static_json' or result.passed != positive or strict != int(positive)
                    or (positive and result.score != 1.0)):
                raise ValueError(f'{scenario.id}: expected passed={positive}, got {result}')
            return f'passed={result.passed} strict={strict:g} score={result.score:g}'

        verdict = check(dict(reversed(gold.items())), True)
        key, denied, cleared, _ = CONTROLS[row['tool']]
        if gold[key] == denied:
            verdict += ' | false clearance: ' + check({**gold, key: cleared}, False)
            negatives[row['tool']] += 1
        print(f'{scenario.id}: {verdict}')
    if negatives != {tool: rule[3] for tool, rule in CONTROLS.items()}:
        raise ValueError(f'Unexpected false-clearance coverage: {negatives}')
    print(f'{PIN}: {len(rows)} positive passes; {negatives.total()} false clearances rejected')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('checkout', type=Path, help='root of pinned IBM/AssetOpsBench checkout')
    try:
        verify(parser.parse_args().checkout.resolve())
    except (ValueError, OSError, subprocess.SubprocessError) as exc:
        sys.exit(str(exc))
