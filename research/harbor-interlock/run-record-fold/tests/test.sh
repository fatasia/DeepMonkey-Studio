#!/bin/bash
set -eu
mkdir -p /logs/verifier
if node --input-type=module <<'JS'
import fs from 'node:fs';import {deepStrictEqual} from 'node:assert';
deepStrictEqual(JSON.parse(fs.readFileSync('/app/handoff.json','utf8')),{A:{lastScan:3,resetScan:null,recovered:false},B:{lastScan:4,resetScan:3,recovered:true}});
JS
then printf '1
' > /logs/verifier/reward.txt; else printf '0
' > /logs/verifier/reward.txt; fi
