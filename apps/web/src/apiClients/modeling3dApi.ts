import type { Modeling3dProvider } from "@bim-studio/contracts";

type ApiRequest = <T>(url: string, init?: RequestInit) => Promise<T>;

export interface Modeling3dSubmitResult {
  taskId: string;
  status: "pending" | "running" | "success" | "failed";
  provider: Modeling3dProvider;
  error?: string;
}

export interface Modeling3dStatus {
  taskId: string;
  status: "pending" | "running" | "success" | "failed";
  progress?: number;
  modelUrl?: string;
  error?: string;
  provider: Modeling3dProvider;
}

export function createModeling3dApi(request: ApiRequest, open: (url: string) => Promise<Response>) {
  return {
    submit: (prompt: string, provider: Modeling3dProvider) =>
      request<Modeling3dSubmitResult>("/api/ai/modeling3d/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, provider }),
      }),
    poll: (taskId: string) =>
      request<Modeling3dStatus>("/api/ai/modeling3d/" + taskId),
    downloadMeshyModel: async (taskId: string) =>
      (await open(`/api/ai/modeling3d/${encodeURIComponent(taskId)}/model`)).blob(),
  };
}