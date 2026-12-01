"""Inspect tasks for the independent Deep Monkey synthetic AssetOpsBench extension."""
import json
import sys
from decimal import Decimal
from pathlib import Path

from inspect_ai import Task, task
from inspect_ai.dataset import MemoryDataset, Sample
from inspect_ai.scorer import CORRECT, INCORRECT, Score, accuracy, scorer
from inspect_ai.solver import generate, use_tools
from inspect_ai.tool import mcp_server_stdio

FIXTURES = Path(__file__).resolve().parents[1]


def _unique_object(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError('duplicate JSON key')
    return obj


def _invalid_constant(value):
    raise ValueError(f'not a JSON number: {value}')


def _parse(text):
    return json.loads(text, parse_int=Decimal, parse_float=Decimal,
                      object_pairs_hook=_unique_object, parse_constant=_invalid_constant)


def _same(left, right):
    if type(left) is not type(right):  # Python otherwise treats false as numeric zero.
        return False
    if isinstance(left, dict):
        return left.keys() == right.keys() and all(_same(left[k], right[k]) for k in left)
    if isinstance(left, list):
        return len(left) == len(right) and all(_same(a, b) for a, b in zip(left, right))
    return left == right


@scorer(metrics=[accuracy()])
def strict_json():
    async def score(state, target):
        expected = _parse(target.text)
        try:
            matches = _same(_parse(state.output.completion), expected)
        except (ValueError, RecursionError, ArithmeticError):
            matches = False
        return Score(value=CORRECT if matches else INCORRECT)
    return score


def _dataset():
    samples = []
    for name in ('world', 'battery'):
        for row in json.loads((FIXTURES / f'{name}.json').read_text(encoding='utf-8')):
            samples.append(Sample(id=row['id'], input=row['text'] + '\nReturn only a JSON object.',
                                  target=json.dumps(row['expected_answer'], allow_nan=False)))
    return MemoryDataset(samples, name='deepmonkey-assetopsbench')


@task
def assetopsbench(tools: bool = False, runtime_root: str | None = None):
    """Same cases and scorer in both arms. runtime_root is a trusted built Studio checkout."""
    solvers = []
    if tools:
        root = Path(runtime_root).resolve() if runtime_root else FIXTURES.parents[1]
        server = root / 'research/assetopsbench/server.py'
        if not server.is_file():
            raise ValueError(f'Missing {server}; supply a built Studio checkout via runtime_root')
        solvers.append(use_tools(mcp_server_stdio(name='deepmonkey', command=sys.executable,
                                                  args=['-I', '-B', str(server)])))
    return Task(dataset=_dataset(), solver=[*solvers, generate()], scorer=strict_json(), message_limit=12)
