"""Verify the entire synthetic corpus over the real local MCP stdio transport."""
import asyncio
import json
import sys
from collections import Counter
from datetime import timedelta
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

HERE = Path(__file__).resolve().parent
TOOLS = {"robot_reach", "interlock", "battery_simulation"}


def load_cases():
    rows = [row for name in ("world", "battery")
            for row in json.loads((HERE / f"{name}.json").read_text(encoding="utf-8"))]
    if (Counter(row["tool"] for row in rows) != {name: 8 for name in TOOLS}
            or len({row["id"] for row in rows}) != 24):
        raise ValueError("Expected 24 distinct cases, eight per tool")
    return rows


def canonical(value):
    # Serializing also prevents Python's True == 1 from hiding a wire type error.
    return json.dumps(value, sort_keys=True, allow_nan=False, ensure_ascii=False)


async def verify():
    rows = load_cases()
    params = StdioServerParameters(command=sys.executable, args=["-I", str(HERE / "server.py")])
    passed = 0
    async with stdio_client(params) as streams, ClientSession(*streams, read_timeout_seconds=timedelta(seconds=75)) as client:
        await client.initialize()
        listing = await client.list_tools()
        names = [tool.name for tool in listing.tools]
        if sorted(names) != sorted(TOOLS) or listing.nextCursor:
            raise ValueError(f"Unexpected tools/list: {names!r}")
        for row in rows:
            result = await client.call_tool(row["tool"], row["args"])
            try:
                if len(result.content) != 1 or result.content[0].type != "text":
                    raise ValueError("Expected one MCP text result")
                text = result.content[0].text
                if result.isError:
                    raise ValueError(text[:500])
                expected = canonical(row["expected_answer"])
                actual = canonical(json.loads(text))
                if actual != expected:
                    raise ValueError(f"expected {expected}, received {actual}")
                if result.structuredContent is not None and canonical(result.structuredContent) != expected:
                    raise ValueError("Structured result differs from expected answer")
            except ValueError as exc:
                print(f"FAIL {row['id']}: {exc}", flush=True)
            else:
                passed += 1
                print(f"PASS {row['id']}", flush=True)
    print(f"MCP {passed}/{len(rows)}")
    return int(passed != len(rows))


if __name__ == "__main__":
    sys.exit(asyncio.run(verify()))
