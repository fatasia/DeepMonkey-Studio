import Fastify from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerModeling3dRoutes } from "./modeling3dRoutes.js";

const settings = { providerId: "test", baseUrl: "https://example.test", model: "test", protocol: "auto" as const, temperature: 0.2 };

async function createApp(apiKey?: string) {
  const app = Fastify();
  await app.register(registerModeling3dRoutes, {
    store: {
      getAiSettings: () => ({
        ...settings,
        modeling3d: {
          tripo3d: { ...settings, apiKey: "tripo-test-key" },
          tencentHunyuan: settings,
          ...(apiKey ? { meshy: { ...settings, model: "latest", apiKey } } : {}),
        },
      }),
    },
  });
  return app;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Meshy modeling routes", () => {
  it("submits a v2 mesh-only task and hands off the GLB after the upstream polling intervals", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(100_000);
    const modelUrl = "https://assets.meshy.ai/test/model.glb";
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ id: "meshy-task" }, { status: 202, headers: { "Retry-After": "2" } }))
      .mockResolvedValueOnce(Response.json({ status: "IN_PROGRESS", progress: 42 }, { headers: { "Retry-After": "8" } }))
      .mockResolvedValueOnce(Response.json({ status: "SUCCEEDED", progress: 100, output: { model_urls: { glb: modelUrl } } }))
      .mockResolvedValueOnce(new Response("glTF-test"));
    vi.stubGlobal("fetch", fetch);
    const app = await createApp("meshy-test-key");
    try {
      const submitted = await app.inject({
        method: "POST", url: "/api/ai/modeling3d/generate",
        payload: { provider: "meshy", prompt: " a flange with four holes " },
      });
      const { taskId } = submitted.json();
      expect(submitted.json()).toEqual({ taskId: expect.any(String), status: "running", provider: "meshy" });
      expect(fetch).toHaveBeenNthCalledWith(1, "https://api.meshy.ai/openapi/v2/text-to-3d", {
        method: "POST",
        headers: {
          Authorization: "Bearer meshy-test-key",
          "Content-Type": "application/json",
          "User-Agent": expect.stringMatching(/^DeepMonkey-Studio\/\d/),
        },
        body: JSON.stringify({ prompt: "a flange with four holes", ai_model: "latest", should_texture: false, target_formats: ["glb"] }),
      });

      const path = "/api/ai/modeling3d/" + taskId;
      expect((await app.inject(path)).json()).toMatchObject({ status: "running" });
      expect(fetch).toHaveBeenCalledTimes(1);
      now.mockReturnValue(102_000);
      expect((await app.inject(path)).json()).toMatchObject({ status: "running", progress: 42 });
      expect(fetch).toHaveBeenNthCalledWith(2, "https://api.meshy.ai/openapi/v2/tasks/meshy-task", {
        headers: { Authorization: "Bearer meshy-test-key", "User-Agent": expect.stringMatching(/^DeepMonkey-Studio\/\d/) },
      });
      now.mockReturnValue(109_999);
      expect((await app.inject(path)).json()).toMatchObject({ status: "running", progress: 42 });
      expect(fetch).toHaveBeenCalledTimes(2);
      now.mockReturnValue(110_000);
      expect((await app.inject(path)).json()).toEqual({ taskId, provider: "meshy", status: "success", progress: 100, modelUrl });
      const model = await app.inject(path + "/model");
      expect(model.statusCode).toBe(200);
      expect(model.headers["content-type"]).toBe("model/gltf-binary");
      expect(model.body).toBe("glTF-test");
      expect(fetch).toHaveBeenNthCalledWith(4, new URL(modelUrl), {
        headers: { "User-Agent": expect.stringMatching(/^DeepMonkey-Studio\/\d/) },
        redirect: "error", signal: expect.any(AbortSignal),
      });
    } finally {
      await app.close();
    }
  });

  it("returns the Meshy task error without a model URL on terminal failure", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ id: "failed-task" }, { status: 202, headers: { "Retry-After": "0" } }))
      .mockResolvedValueOnce(Response.json({ status: "FAILED", task_error: { message: "Generation failed upstream" } }));
    vi.stubGlobal("fetch", fetch);
    const app = await createApp("meshy-test-key");
    try {
      const result = await app.inject({
        method: "POST", url: "/api/ai/modeling3d/generate", payload: { provider: "meshy", prompt: "a flange" },
      });
      const { taskId } = result.json();
      expect((await app.inject("/api/ai/modeling3d/" + taskId)).json()).toEqual({
        taskId, provider: "meshy", status: "failed", error: "Generation failed upstream",
      });
    } finally {
      await app.close();
    }
  });

  it("rejects missing Meshy credentials and oversized prompts before sending a request", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const app = await createApp();
    try {
      const submit = (prompt: string) => app.inject({
        method: "POST", url: "/api/ai/modeling3d/generate", payload: { provider: "meshy", prompt },
      });
      const missingKey = await submit("a flange");
      expect(missingKey.statusCode).toBe(400);
      expect(missingKey.json().message).toContain("Meshy");
      const oversized = await submit("a".repeat(801));
      expect(oversized.statusCode).toBe(400);
      expect(oversized.json().message).toContain("800");
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it("does not let the GLB download route fetch an untrusted origin", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ id: "unexpected-host" }, { status: 202, headers: { "Retry-After": "0" } }))
      .mockResolvedValueOnce(Response.json({
        status: "SUCCEEDED", output: { model_urls: { glb: "https://assets.meshy.ai@example.test/model.glb" } },
      }));
    vi.stubGlobal("fetch", fetch);
    const app = await createApp("meshy-test-key");
    try {
      const result = await app.inject({
        method: "POST", url: "/api/ai/modeling3d/generate", payload: { provider: "meshy", prompt: "a flange" },
      });
      const path = "/api/ai/modeling3d/" + result.json().taskId;
      expect((await app.inject(path + "/model")).statusCode).toBe(404);
      await app.inject(path);
      expect((await app.inject(path + "/model")).statusCode).toBe(502);
      expect(fetch).toHaveBeenCalledTimes(2);
    } finally {
      await app.close();
    }
  });
});
