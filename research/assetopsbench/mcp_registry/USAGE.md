# Deep Monkey AssetOpsBench stdio launcher (local packaging candidate)

mcp-name: io.github.fatasia/deepmonkey-assetopsbench

This wheel launches code in an **explicitly trusted local checkout**. It contains no Studio simulator, model weights, IBM code, or native runtime. Install Node >=24 and build the plugins and battery native runtime following `research/assetopsbench/README.md` in the checkout. Keep its model files and native libraries in place. Set `DEEPMONKEY_STUDIO_ROOT` to the checkout's absolute path, not to its research directory. Configure the MCP client's stdio command as the absolute path to the installed `deepmonkey-assetopsbench-mcp` executable; no arguments or API keys. Battery simulation requires numeric loopback, not internet access. These synthetic scenarios do not establish physical safety.

## Local preparation and release gates

From this directory, with Python 3.12, `build` and `flit_core==3.12.0` already installed, run `python -m build --no-isolation --outdir <scratch-dir>`. Install the resulting wheel in a disposable environment with `mcp==1.30.0` already available: `uv pip install --offline --no-deps --python <python> <wheel>`. Run `verify_package.py --launcher <installed-command> --runtime-root <built-checkout> --wheel <wheel> --schema <local-schema.json>` with the verification environment (mcp and jsonschema installed). Download the schema from the `$schema` URL in `server.json` during setup, not during verification. The reviewed schema's SHA-256 is checked by the verifier.

Do **not** upload this candidate. The private classifier is deliberate. Before any separately authorized release:

1. Obtain maintainer confirmation of the distribution terms for the launcher and public metadata, and confirm a publicly reproducible compatible Studio revision. Review runtime, weights and third-party redistribution separately before proposing any bundled edition. No license grant is asserted by this candidate.
2. Confirm control of the PyPI project name and the GitHub namespace in `server.json`; the local Git remote is not proof of registry authority. If names change, update the package name, console command, manifest and `mcp-name` marker together. Check version availability in both registries.
3. Only after approval remove `Private :: Do Not Upload`, rebuild sdist/wheel, inspect contents and metadata, rerun the offline checks in a clean environment on each supported platform, and validate the manifest against the then-current official schema.
4. An authorized maintainer must publish the approved artifact to PyPI first. Verify that the released version and `mcp-name` are visible in the PyPI project description and install the exact released version into a fresh environment. In the manifest directory, authenticate the official `mcp-publisher` CLI with `mcp-publisher login github` under the verified owner, then run `mcp-publisher publish` only with explicit release approval. Confirm the published registry entry resolves to that exact package version. No live availability, authentication, upload or registry acceptance is established by a local test.
