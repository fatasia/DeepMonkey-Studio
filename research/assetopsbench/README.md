# Deep Monkey Studio × AssetOpsBench

[English overview](README.en.md) · [Review check with the upstream scorer](static-json-verification.md) · [DeepMonkey-Studio on GitHub](https://github.com/fatasia/DeepMonkey-Studio) · [Project website](https://deepmonkey.studio)

**Start with one counterexample:** compare `world-interlock-05` and `world-interlock-07` in [world.json](world.json). Both finish with a start request after a fault. Without a reset the simulated motor remains stopped with an active alarm; inserting a reset before the final start changes all three reported fields. The scorer check above runs without a model key or hardware.

## 现状核查

已有（不重建）：`world.json`、`battery.json` 和对应 Node 测试，工作站运动学与虚拟调试插件、Rust/ORT 电池服务，以及 `server.py` 的 stdio MCP 桥。真实缺口：直接运行 Node 测试不能证明 MCP 握手、工具发现、参数传输和结果解码全部正常；本目录的 `verify_tools.py` 专门核验这条链路。

## 24/24 衡量什么

24 条都是本仓自编的合成场景，不是 IBM 官方题库。验证器只把每题的 `args` 发给工具，用本地 `expected_answer` 比对返回的 JSON；不让模型看题、选工具或生成参数，因此 **24/24 是工具回放结果，不是智能体准确率**。

| 工具 | 样例 | 验证对象及解释边界 |
|---|---:|---|
| `robot_reach` | 8 | 带关节角限位的位置逆解，用正解复核末端残差；`no-solution-found` 不等于数学上绝对不可达。没有姿态、碰撞或安全路径认证。 |
| `interlock` | 8 | 从 idle 重放 50 ms 扫描，比较最终状态、电机输出和报警；没有连接真实 PLC，不验证设备响应时间。 |
| `battery_simulation` | 8 | 每次在独立回环端口启动 Rust/ORT 孪生，比较域判定、候选引擎、回退和两位小数的**基线**末端 SOC。不是实测电池数据，也不是神经模型精度评估。 |

## 复现（从 `bim-studio` 根目录执行）

下面使用 Bash / Windows Git Bash。需 Git、Node ≥24（实测 24.18.1）、pnpm 11.18.0、Rust/Cargo 与目标平台链接工具、uv、Python 3.12。首次安装依赖及获取 ORT 二进制需要网络或预热缓存；运行工具不需要密钥、模型 API、常驻服务或外网。允许启动子进程和监听 `127.0.0.1` 临时端口。

```bash
pnpm install --frozen-lockfile
pnpm --filter '@bim-studio/workcell-validation-plugin...' --filter '@bim-studio/virtual-commissioning-plugin...' run build
cargo build --locked --manifest-path apps/battery-native-runtime/Cargo.toml --target-dir apps/battery-native-runtime/target
node --test research/assetopsbench/world.test.mjs research/assetopsbench/battery.test.mjs
```

插件须生成 `dist/kinematics.js` 和 `dist/engine.js`，电池桥固定寻找 `apps/battery-native-runtime/target/debug/battery-native-runtime[.exe]`。保留构建生成的运行库及 `apps/battery-native-runtime/models/` 的两个 ONNX、适配器、清单、嵌入文件；不要替换为线上服务。

**快速验证**（固定 MCP SDK，不固定其全部传递依赖）：

```bash
uv run --isolated --no-project --python 3.12 --with 'mcp==1.26.0' python -I research/assetopsbench/verify_tools.py
```

**锁定复现**：使用 [IBM/AssetOpsBench 的固定提交](https://github.com/IBM/AssetOpsBench/tree/7f1c092f533c23bab6dc60cfefc2681ae70534cd)，只安装本实验用到的依赖，不安装上游全部代理和 TSFM 模型。保持当前工作目录在本仓。以下指令不上传数据。

```bash
set -e
WORK=$(mktemp -d)
AOB="$WORK/upstream"
PIN=7f1c092f533c23bab6dc60cfefc2681ae70534cd
git clone --no-checkout https://github.com/IBM/AssetOpsBench.git "$AOB"
git -C "$AOB" checkout --detach "$PIN"
test "$(git -C "$AOB" rev-parse HEAD)" = "$PIN"
uv export --project "$AOB" --frozen --no-dev --no-emit-project --no-hashes --no-annotate -o "$WORK/constraints.txt" >/dev/null
uv venv --python 3.12 "$WORK/env"
if [ -d "$WORK/env/Scripts" ]; then source "$WORK/env/Scripts/activate"; else source "$WORK/env/bin/activate"; fi
uv pip install --python "$VIRTUAL_ENV" -c "$WORK/constraints.txt" mcp anthropic
python -I research/assetopsbench/verify_tools.py
```

SDK 为 `mcp==1.26.0`，模型客户端为 `anthropic==0.96.0`。验收标准：进程退出码 0、发现且仅发现上述三个工具、24 个不同 ID 全部 PASS、末行 `MCP 24/24`。握手或发现失败时不会打印成功汇总；工具返回错误时会指出题号并以非零状态退出。2026-12-01 在 Windows 本机实测 Node **32/32**（零跳过），真实 stdio MCP **24/24**。Node 额外覆盖非法输入、逆解分支、跨调用复位以及电池并行隔离。

## 可选：模型对照实验（会向 DeepSeek 发请求）

这不是上述离线验收的一步。仅在获准把**合成**题面、工具说明及运行结果发送给模型提供方时运行；需要 `DEEPSEEK_API_KEY`，通过本进程环境注入，不要写入仓库或报告。保持上述虚拟环境激活，使上游通过 PATH 启动的 `python` 和当前解释器一致。提供方模型别名可能变化；按运行记录中的实际模型名解释结果。

```bash
# Windows Git Bash 要把路径转换为 Windows Python 可识别的格式。
AOB_SRC="$AOB/src"; if command -v cygpath >/dev/null; then AOB_SRC=$(cygpath -am "$AOB_SRC"); fi
export PYTHONPATH="$AOB_SRC" OTEL_SDK_DISABLED=true
python research/assetopsbench/run_cases.py --case world-reach-01 --out "$WORK/model-run"
```

去掉 `--case` 可运行全套。分别查看 `baseline` 与 `tools` 的本地记录，区分答案匹配、工具轨迹、调用错误；只答对不证明调用过工具。使用新输出目录，记录不覆盖。不得把本地静态 JSON 匹配当成 IBM 官方评分、排行榜成绩、模型增益或生产安全证据；不要发布样例或运行记录。
