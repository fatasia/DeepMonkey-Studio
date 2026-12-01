import argparse
import asyncio
import json
from pathlib import Path

from agent.plan_execute.runner import PlanExecuteRunner
from deepseek_backend import DeepSeekBackend

HERE = Path(__file__).resolve().parent


async def run(args):
    rows = [row for name in ('world', 'battery') for row in json.loads((HERE / f'{name}.json').read_text(encoding='utf8'))]
    if args.case:
        rows = [row for row in rows if row['id'] in args.case]
        if {row['id'] for row in rows} != set(args.case):
            raise ValueError('Unknown case ID')
    backend = DeepSeekBackend()
    runner = PlanExecuteRunner(backend, server_paths={'deepmonkey': HERE / 'server.py'})
    args.out.mkdir(parents=True, exist_ok=True)
    for row in rows:
        question = row['text'] + '\nReturn only the requested JSON object.'
        for mode in ('baseline', 'tools'):
            path = args.out / f"{row['id']}-{mode}.json"
            record = {'scenario_id': row['id'], 'mode': mode, 'model': backend.model_id, 'question': question}
            backend.served_models.clear()
            with path.open('x', encoding='utf8') as output:
                try:
                    if mode == 'baseline':
                        record['answer'] = backend.generate(question)
                    else:
                        result = await runner.run(question)
                        record.update(answer=result.answer, trajectory=[{'tool': s.tool, 'args': s.tool_args, 'response': s.response, 'error': s.error} for s in result.trajectory])
                    record['answer_match'] = json.loads(record['answer']) == row['expected_answer']
                except Exception as exc:
                    record.update(error=type(exc).__name__, answer_match=False)
                record['served_models'] = sorted(backend.served_models)
                json.dump(record, output, ensure_ascii=False, indent=2)
            print(path.name, record['answer_match'], flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--case', action='append')
    parser.add_argument('--out', type=Path, required=True)
    asyncio.run(run(parser.parse_args()))
