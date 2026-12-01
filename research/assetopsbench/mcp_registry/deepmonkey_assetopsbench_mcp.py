"""Launch the existing server from an explicitly selected, trusted Studio build."""
import os
from pathlib import Path
import runpy
import shutil
import sys


def main():
    value = os.environ.get('DEEPMONKEY_STUDIO_ROOT', '')
    root = Path(value)
    if not value or not root.is_absolute():
        sys.exit('Set DEEPMONKEY_STUDIO_ROOT to the absolute path of a trusted, built Studio checkout.')
    if not shutil.which('node'):
        sys.exit('Install Node.js >=24 and put node on PATH.')
    bridge = root / 'research/assetopsbench'
    native = root / 'apps/battery-native-runtime'
    suffix = '.exe' if os.name == 'nt' else ''
    required = [bridge / n for n in ('server.py', 'invoke.mjs', 'world.mjs', 'battery.mjs')]
    required += [root / 'packages/workcell-validation-plugin/dist/kinematics.js',
                 root / 'packages/virtual-commissioning-plugin/dist/engine.js',
                 root / 'packages/virtual-commissioning-plugin/dist/virtualDebugSchemas.js',
                 native / 'target/debug' / f'battery-native-runtime{suffix}']
    required += [native / 'models' / n for n in (
        'spm-pino-v13-6-native-v10-guard.onnx', 'spm-pino.adapter.json', 'spm-pino.manifest.json',
        'batterymformer-spm-pinn.fp32.opset18.onnx', 'batterymformer-spm-pinn.adapter.json',
        'batterymformer-spm-pinn.manifest.json', 'batterymformer-spm-pinn.condition-embeddings.f32')]
    missing = [str(path.relative_to(root)) for path in required if not path.is_file()]
    if missing:
        sys.exit('Incomplete Studio build; follow research/assetopsbench/README.md. Missing: ' + ', '.join(missing))
    runpy.run_path(str(bridge / 'server.py'), run_name='__main__')
