"""Real Inspect eval; scripted outputs test plumbing, not agent competence."""
import argparse
import json
from collections import Counter
from pathlib import Path

from inspect_ai import eval
from inspect_ai.model import ChatMessageAssistant, ChatMessageTool, ModelOutput, get_model
from inspect_ai.tool import ToolCall
from task import FIXTURES, assetopsbench


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--runtime-root', required=True)
    parser.add_argument('--log-dir', required=True, type=Path)
    args = parser.parse_args()
    rows = [r for name in ('world', 'battery') for r in json.loads((FIXTURES / f'{name}.json').read_text('utf8'))]
    by_prompt = {r['text'] + '\nReturn only a JSON object.': r for r in rows}
    assert len(by_prompt) == len({r['id'] for r in rows}) == 24
    names = {r['tool'] for r in rows}
    for arm in ('oracle', 'negative', 'stdio'):
        calls = Counter()

        def respond(messages, tools, choice, config):
            row = by_prompt[next(m.text for m in messages if m.role == 'user')]
            assert {t.name for t in tools} == (names if arm == 'stdio' else set())
            answer = row['expected_answer']
            if arm == 'stdio':
                if not isinstance(messages[-1], ChatMessageTool):
                    calls[row['id']] += 1
                    call = ToolCall(id=row['id'], function=row['tool'], arguments=row['args'])
                    return ModelOutput.from_message(ChatMessageAssistant(content='', tool_calls=[call]), 'tool_calls')
                assert not messages[-1].error, messages[-1].error
                text = messages[-1].text  # Never replace the actual tool response with the oracle.
            elif arm == 'negative':
                if answer.get('alarm') is True or answer.get('fallback') is True:
                    text = json.dumps({k: False if k in ('alarm', 'fallback') else v for k, v in answer.items()})
                elif answer.get('status') == 'no-solution-found':
                    text = '{"status":"reachable"}'
                elif answer.get('alarm') is False:
                    text = json.dumps({**answer, 'alarm': 0})  # False == 0 is not a JSON type match.
                else:
                    text = ['not json', 'null', '[]', '{"x":NaN}', '{"status":"bad","status":"reachable"}',
                            json.dumps({**answer, 'extra': 0}), '{}'][rows.index(row) % 7]
            else:
                text = json.dumps(dict(reversed(answer.items())))
            return ModelOutput.from_content('mockllm/local', text)

        model = get_model('mockllm/local', custom_outputs=respond, memoize=False)
        log, = eval(assetopsbench(tools=arm == 'stdio', runtime_root=args.runtime_root), model=model,
                    log_dir=str(args.log_dir / arm), display='none', max_samples=2, time_limit=120)
        assert log.status == 'success', log.error
        scores = {s.id: s.scores['strict_json'].value for s in log.samples}
        assert scores == {r['id']: 'I' if arm == 'negative' else 'C' for r in rows}, scores
        assert arm != 'stdio' or calls == Counter(r['id'] for r in rows)
        print(f'{arm}: {len(scores)}/24 expected verdicts; {sum(calls.values())} real tool calls', flush=True)


if __name__ == '__main__':
    main()
