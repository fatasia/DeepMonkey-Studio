import asyncio
import json
from pathlib import Path

from mcp.server.fastmcp import FastMCP

server = FastMCP("deepmonkey")
bridge = Path(__file__).with_name("invoke.mjs")


async def invoke(tool, args):
    process = await asyncio.create_subprocess_exec(
        "node", str(bridge), tool, stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
    )
    try:
        out, err = await asyncio.wait_for(process.communicate(json.dumps(args, allow_nan=False).encode()), 60)
    finally:
        if process.returncode is None:
            process.kill()
            await process.wait()
    if process.returncode:
        raise ValueError(err.decode(errors="replace")[:500])
    return json.loads(out)


@server.tool()
async def robot_reach(base: list[float], target: list[float], lengths: list[float], jointLimitsDeg: list[list[float]]) -> dict:
    """Check positional IK with metre XYZ coordinates and [min,max] degree limits per joint."""
    return await invoke("robot_reach", locals())


@server.tool()
async def interlock(steps: list[dict]) -> dict:
    """Replay scans with optional command (start/stop/reset) and boolean fault; report final PLC state."""
    return await invoke("interlock", locals())


@server.tool()
async def battery_simulation(chemistry: str, initialSocPct: float, temperatureC: float, currentCRate: float, durationMinutes: float) -> dict:
    """Run local simulated battery conditions, distinguishing domain and fallback from model output."""
    return await invoke("battery_simulation", locals())


if __name__ == "__main__":
    server.run()
