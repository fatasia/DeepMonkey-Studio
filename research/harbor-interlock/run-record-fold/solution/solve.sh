#!/bin/bash
set -eu
node --input-type=module <<'JS'
import fs from 'node:fs';
const runs={};
for(const row of fs.readFileSync('/app/events.jsonl','utf8').trim().split(String.fromCharCode(10)).map(JSON.parse)){(runs[row.run]??=new Map()).set(row.scan,row)}
const result={};for(const [id,scans] of Object.entries(runs)){const ordered=[...scans.values()].sort((a,b)=>a.scan-b.scan);const fault=ordered.find(r=>r.fault);const last=ordered.at(-1);result[id]={lastScan:last.scan,resetScan:ordered.find(r=>r.scan>fault.scan&&r.command==='reset')?.scan??null,recovered:last.motorRunning&&!last.alarm}}
fs.writeFileSync('/app/handoff.json',JSON.stringify(result));
JS
