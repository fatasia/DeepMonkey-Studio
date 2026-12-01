# Deep Monkey Studio — Harbor interlock handoff

One small synthetic task for Harbor, not a leaderboard. Reconcile shuffled and duplicated telemetry for two motor runs. Both end with a start request after a fault, but only one includes a reset. Write a structured handoff that distinguishes observed feedback from commands. No hardware, private telemetry, model key or network access is needed to solve or grade the task.

The input records are snapshots from the local Deep Monkey Studio `interlock` tool, evaluated over each prefix of the two control sequences in AOB fixtures `world-interlock-05` and `world-interlock-07`. The exercise supplies only the records to the agent. Its independent verifier compares the complete submitted JSON to a fixed ground truth and rejects missing, extra or incorrect fields. The oracle reconstructs scan order and uses feedback to infer recovery.

## Replay

Install Harbor 0.27.0, start Docker, and from this directory run:

```sh
harbor run -p run-record-fold -a oracle
harbor run -p run-record-fold -a nop
```

The first build needs access to the pinned Node base image unless it is cached. On Windows with Docker Desktop: oracle **1/1 reward 1**, no-op **1/1 reward 0**, zero trial exceptions. In a separate network-disabled container using the same image, changing only run A’s `recovered` field from false to true produced **reward 0**. These runs verify the task plumbing and the negative control; they are not LLM accuracy or field-safety results.
