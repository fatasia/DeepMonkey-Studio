import { createHash, createHmac, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import type { Modeling3dProvider } from "@bim-studio/contracts";
import type { FastifyInstance } from "fastify";
import type { MetadataStore } from "../store.js";
import { resolveAiSettings } from "./aiRuntimeSettings.js";

const jobs = new Map<string, Modeling3dJob>();
const { version } = createRequire(import.meta.url)("../../package.json") as { version: string };
const MESHY_USER_AGENT = `DeepMonkey-Studio/${version}`;

interface Modeling3dJob {
  id: string;
  provider: Modeling3dProvider;
  status: "pending" | "running" | "success" | "failed";
  progress: number | undefined;
  modelUrl: string | undefined;
  error: string | undefined;
  remoteTaskId?: string;
  nextPollAt?: number;
  prompt: string;
  createdAt: string;
}

export async function registerModeling3dRoutes(
  app: FastifyInstance,
  dependencies: { store: Pick<MetadataStore, "getAiSettings"> },
) {
  app.post<{ Body: { prompt?: string; provider?: string } }>("/api/ai/modeling3d/generate", async (request, reply) => {
    const prompt = request.body?.prompt?.trim();
    if (!prompt || prompt.length < 3) return reply.code(400).send({ message: "请输入至少 3 个字符的模型描述" });
    const requestedProvider = request.body?.provider;
    const providerId = requestedProvider === "tencentHunyuan" || requestedProvider === "meshy" ? requestedProvider : "tripo3d";
    if (providerId === "meshy" && [...prompt].length > 800) return reply.code(400).send({ message: "Meshy 的模型描述最多 800 个字符" });
    const settings = resolveAiSettings(dependencies.store);
    const modeling3d = settings.modeling3d;
    if (!modeling3d) return reply.code(503).send({ message: "3D 生成尚未配置" });
    const provider = modeling3d[providerId];
    if (!provider?.apiKey || (providerId === "tencentHunyuan" && !provider.secretId)) {
      const message = providerId === "tencentHunyuan"
        ? "请在设置页配置混元 3D 的 Secret ID 与 Secret Key"
        : `请在设置页配置 ${providerId === "meshy" ? "Meshy" : "Tripo3D"} 的 API Key`;
      return reply.code(400).send({ message });
    }
    const job: Modeling3dJob = { id: randomUUID(), provider: providerId, status: "pending", prompt, createdAt: new Date().toISOString(), progress: undefined, modelUrl: undefined, error: undefined };
    jobs.set(job.id, job);
    try {
      if (providerId === "meshy") {
        Object.assign(job, await createMeshyTask(provider.baseUrl, provider.apiKey, provider.model, prompt));
      } else {
        job.remoteTaskId = providerId === "tripo3d"
          ? await createTripoTask(provider.baseUrl, provider.apiKey, prompt)
          : await createHunyuanTask(provider.baseUrl, provider.secretId!, provider.apiKey, provider.region ?? "ap-guangzhou", provider.model, prompt);
      }
      job.status = "running";
    } catch (error) {
      job.status = "failed";
      job.error = error instanceof Error ? error.message : "提交任务失败";
    }
    reply.header("cache-control", "no-store");
    return { taskId: job.id, status: job.status, provider: job.provider, error: job.error };
  });

  app.get<{ Params: { taskId: string } }>("/api/ai/modeling3d/:taskId", async (request, reply) => {
    const job = jobs.get(request.params.taskId);
    if (!job) return reply.code(404).send({ message: "任务不存在或已过期" });
    if (job.status === "running" && job.remoteTaskId && (job.nextPollAt ?? 0) <= Date.now()) {
      try {
        const settings = resolveAiSettings(dependencies.store);
        const provider = settings.modeling3d?.[job.provider];
        if (provider?.apiKey && (job.provider !== "tencentHunyuan" || provider.secretId)) {
          const result = job.provider === "meshy"
            ? await pollMeshyTask(provider.baseUrl, provider.apiKey, job.remoteTaskId)
            : job.provider === "tripo3d"
              ? await pollTripoTask(provider.baseUrl, provider.apiKey, job.remoteTaskId)
              : await pollHunyuanTask(provider.baseUrl, provider.secretId!, provider.apiKey, provider.region ?? "ap-guangzhou", job.remoteTaskId);
          job.status = result.status ?? job.status;
          job.progress = result.progress;
          job.modelUrl = result.modelUrl;
          if (result.error) job.error = result.error;
          if (result.nextPollAt !== undefined) job.nextPollAt = result.nextPollAt;
        }
      } catch { /* keep state */ }
    }
    reply.header("cache-control", "no-store");
    return { taskId: job.id, status: job.status, progress: job.progress, modelUrl: job.modelUrl, error: job.error, provider: job.provider };
  });

  app.get<{ Params: { taskId: string } }>("/api/ai/modeling3d/:taskId/model", async (request, reply) => {
    const job = jobs.get(request.params.taskId);
    if (job?.provider !== "meshy" || job.status !== "success" || !job.modelUrl) {
      return reply.code(404).send({ message: "Meshy GLB 文件不存在或已过期" });
    }
    const url = URL.parse(job.modelUrl);
    if (url?.origin !== "https://assets.meshy.ai" || url.username || url.password) {
      return reply.code(502).send({ message: "Meshy GLB 文件地址无效" });
    }
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": MESHY_USER_AGENT },
        redirect: "error",
        signal: AbortSignal.timeout(120_000),
      });
      if (!res.ok || !res.body) return reply.code(502).send({ message: "Meshy GLB 文件无法下载" });
      return reply.header("cache-control", "no-store")
        .header("content-disposition", 'attachment; filename="meshy.glb"')
        .header("x-content-type-options", "nosniff")
        .type("model/gltf-binary").send(res.body);
    } catch {
      return reply.code(502).send({ message: "Meshy GLB 文件无法下载" });
    }
  });
}

function meshyHeaders(apiKey: string) {
  return { Authorization: "Bearer " + apiKey, "User-Agent": MESHY_USER_AGENT };
}

function meshyNextPollAt(response: Response): number {
  const seconds = Number(response.headers.get("Retry-After") ?? 5);
  return Date.now() + (Number.isFinite(seconds) && seconds >= 0 ? seconds : 5) * 1000;
}

async function createMeshyTask(baseUrl: string, apiKey: string, model: string, prompt: string) {
  const res = await fetch(baseUrl + "/openapi/v2/text-to-3d", {
    method: "POST",
    headers: { ...meshyHeaders(apiKey), "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, ai_model: model, should_texture: false, target_formats: ["glb"] }),
  });
  const data = await res.json().catch(() => null) as { id?: string; message?: string } | null;
  if (!res.ok || !data?.id) throw new Error(data?.message || `Meshy submit failed (HTTP ${res.status})`);
  return { remoteTaskId: data.id, nextPollAt: meshyNextPollAt(res) };
}

async function pollMeshyTask(baseUrl: string, apiKey: string, taskId: string): Promise<Partial<Modeling3dJob>> {
  const res = await fetch(baseUrl + "/openapi/v2/tasks/" + encodeURIComponent(taskId), { headers: meshyHeaders(apiKey) });
  if (res.status === 429 || res.status >= 500) return { nextPollAt: meshyNextPollAt(res) };
  const data = await res.json().catch(() => null) as {
    status?: string;
    progress?: number;
    output?: { model_urls?: { glb?: string } };
    task_error?: { message?: string };
    message?: string;
  } | null;
  if (!res.ok) return { status: "failed", error: data?.message || `Meshy poll failed (HTTP ${res.status})` };
  const progress = data?.progress;
  switch (data?.status) {
    case "SUCCEEDED": {
      const modelUrl = data.output?.model_urls?.glb;
      return modelUrl ? { status: "success", progress, modelUrl } : { status: "failed", progress, error: "Meshy did not return a GLB URL" };
    }
    case "FAILED":
    case "CANCELED":
      return { status: "failed", progress, error: data.task_error?.message || "Meshy generation failed" };
    default:
      return { status: "running", progress, nextPollAt: meshyNextPollAt(res) };
  }
}

async function createTripoTask(baseUrl: string, apiKey: string, prompt: string): Promise<string> {
  const res = await fetch(baseUrl + "/v2/openapi/task", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
    body: JSON.stringify({ type: "text_to_model", prompt }),
  });
  const data = await res.json() as { data?: { task_id?: string }; message?: string };
  if (!res.ok || !data.data?.task_id) throw new Error(data.message || "Tripo3D submit failed (HTTP " + res.status + ")");
  return data.data.task_id;
}

async function pollTripoTask(baseUrl: string, apiKey: string, taskId: string): Promise<Partial<Modeling3dJob>> {
  const res = await fetch(baseUrl + "/v2/openapi/task/" + taskId, { headers: { Authorization: "Bearer " + apiKey } });
  const data = await res.json() as { data?: { status?: string; progress?: number; output?: { pbr_model?: string; model?: string } }; message?: string };
  if (!res.ok) return { status: "failed", error: data.message || "Tripo3D poll failed (HTTP " + res.status + ")" };
  const d = data.data;
  const status = d?.status === "success" ? "success" : d?.status === "failed" ? "failed" : "running";
  return {
    status,
    progress: d?.progress,
    ...(status === "success" ? { modelUrl: d?.output?.pbr_model || d?.output?.model } : {}),
    ...(status === "failed" ? { error: "Tripo3D generation failed" } : {}),
  };
}

async function createHunyuanTask(baseUrl: string, secretId: string, secretKey: string, region: string, model: string, prompt: string): Promise<string> {
  const response = await callTencentCloudApi<{ JobId?: string }>(baseUrl, secretId, secretKey, region, "SubmitHunyuanTo3DProJob", {
    Prompt: prompt.slice(0, 1024),
    Model: model === "3.0" ? "3.0" : "3.1",
  });
  if (!response.JobId) throw new Error("混元 3D 未返回任务 ID");
  return response.JobId;
}

async function pollHunyuanTask(baseUrl: string, secretId: string, secretKey: string, region: string, taskId: string): Promise<Partial<Modeling3dJob>> {
  const response = await callTencentCloudApi<{ Status?: string; ErrorCode?: string; ErrorMessage?: string; ResultFile3Ds?: Array<{ Type?: string; Url?: string }> }>(baseUrl, secretId, secretKey, region, "QueryHunyuanTo3DProJob", { JobId: taskId });
  const status = response.Status === "DONE" ? "success" : response.Status === "FAIL" ? "failed" : "running";
  const modelUrl = response.ResultFile3Ds?.find((file) => file.Type?.toUpperCase() === "GLB")?.Url ?? response.ResultFile3Ds?.[0]?.Url;
  return {
    status,
    ...(status === "success" && modelUrl ? { modelUrl } : {}),
    ...(status === "failed" ? { error: response.ErrorMessage || response.ErrorCode || "混元 3D 生成失败" } : {}),
  };
}

async function callTencentCloudApi<T extends object>(baseUrl: string, secretId: string, secretKey: string, region: string, action: string, body: object): Promise<T> {
  const endpoint = new URL(baseUrl);
  const host = endpoint.host;
  const payload = JSON.stringify(body);
  const timestamp = Math.floor(Date.now() / 1000);
  const date = new Date(timestamp * 1000).toISOString().slice(0, 10);
  const service = "ai3d";
  const canonicalHeaders = `content-type:application/json; charset=utf-8\nhost:${host}\nx-tc-action:${action.toLowerCase()}\n`;
  const signedHeaders = "content-type;host;x-tc-action";
  const canonicalRequest = `POST\n/\n\n${canonicalHeaders}\n${signedHeaders}\n${sha256(payload)}`;
  const credentialScope = `${date}/${service}/tc3_request`;
  const stringToSign = `TC3-HMAC-SHA256\n${timestamp}\n${credentialScope}\n${sha256(canonicalRequest)}`;
  const secretDate = hmac(`TC3${secretKey}`, date);
  const secretService = hmac(secretDate, service);
  const secretSigning = hmac(secretService, "tc3_request");
  const signature = createHmac("sha256", secretSigning).update(stringToSign).digest("hex");
  const authorization = `TC3-HMAC-SHA256 Credential=${secretId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      Host: host,
      Authorization: authorization,
      "X-TC-Action": action,
      "X-TC-Timestamp": String(timestamp),
      "X-TC-Version": "2025-05-13",
      "X-TC-Region": region,
    },
    body: payload,
  });
  const data = await res.json() as { Response?: T & { Error?: { Code?: string; Message?: string } } };
  const response = data.Response;
  if (!res.ok || !response || response.Error) throw new Error(response?.Error?.Message || response?.Error?.Code || `混元 3D 请求失败 (HTTP ${res.status})`);
  return response;
}

function sha256(value: string): string { return createHash("sha256").update(value).digest("hex"); }
function hmac(key: string | Buffer, value: string): Buffer { return createHmac("sha256", key).update(value).digest(); }
