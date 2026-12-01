"""Validate local registry metadata and exercise the installed wheel over stdio."""
import argparse
import asyncio
from datetime import timedelta
from email.parser import BytesParser
import hashlib
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import tomllib
from zipfile import ZipFile

from jsonschema import validators
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

HERE = Path(__file__).resolve().parent
SCHEMA_HASH = '3fba09590c99f61735d234822279f4223fab9e300c0a81e81c91ab62a4114de0'


def check_metadata(wheel, schema):
    raw = schema.read_bytes()
    assert hashlib.sha256(raw).hexdigest() == SCHEMA_HASH, 'Unexpected registry schema'
    spec = json.loads(raw)
    manifest = json.loads((HERE / 'server.json').read_bytes())
    validators.validator_for(spec)(spec).validate(manifest)
    package, = manifest['packages']
    with ZipFile(wheel) as archive:
        meta_path, = [n for n in archive.namelist() if n.endswith('.dist-info/METADATA')]
        meta = BytesParser().parsebytes(archive.read(meta_path))
        assert meta['Name'] == package['identifier']
        assert meta['Version'] == package['version'] == manifest['version']
        assert 'mcp-name: ' + manifest['name'] in meta.get_payload()
        assert 'Private :: Do Not Upload' in meta.get_all('Classifier', [])
        assert all(n == 'deepmonkey_assetopsbench_mcp.py' or n.startswith(meta_path.split('/')[0] + '/')
                   for n in archive.namelist()), archive.namelist()
    assert package['transport'] == {'type': 'stdio'} and package['registryType'] == 'pypi'
    project = tomllib.loads((HERE / 'pyproject.toml').read_text('utf8'))['project']
    assert package['identifier'] in project['scripts']


async def verify(args):
    check_metadata(args.wheel, args.schema)
    rows = [r for group in ('world', 'battery') for r in json.loads((HERE.parent / f'{group}.json').read_bytes())]
    assert len({r['id'] for r in rows}) == len(rows) == 24
    with TemporaryDirectory() as cwd:
        for root in ('', 'relative', cwd):
            bad = subprocess.run([args.launcher], cwd=cwd, env={**os.environ, 'DEEPMONKEY_STUDIO_ROOT': root},
                                 capture_output=True, timeout=15)
            assert bad.returncode and not bad.stdout and (b'checkout' in bad.stderr or b'Missing:' in bad.stderr)
        params = StdioServerParameters(command=str(args.launcher), cwd=cwd,
                                       env={'DEEPMONKEY_STUDIO_ROOT': str(args.runtime_root.resolve())})
        async with stdio_client(params) as streams, ClientSession(*streams, read_timeout_seconds=timedelta(seconds=75)) as client:
            await client.initialize()
            names = [t.name for t in (await client.list_tools()).tools]
            assert sorted(names) == ['battery_simulation', 'interlock', 'robot_reach']
            assert (await client.call_tool('interlock', {})).isError
            for row in rows:
                result = await client.call_tool(row['tool'], row['args'])
                assert not result.isError, (row['id'], result.content)
                actual = json.loads(result.content[0].text)
                assert json.dumps(actual, sort_keys=True) == json.dumps(row['expected_answer'], sort_keys=True), row['id']
    print('Official schema + wheel metadata OK; 3 startup rejections; invalid call rejected; installed stdio 24/24.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for option in ('launcher', 'runtime-root', 'wheel', 'schema'):
        parser.add_argument('--' + option, required=True, type=Path)
    asyncio.run(verify(parser.parse_args()))
