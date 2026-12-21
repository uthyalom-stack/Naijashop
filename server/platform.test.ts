import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { jwtVerify } from "jose";
import { publicPlatformConfig, publicPlatformScript } from "./_core/publicConfig";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";
import { invokeLLM, listLLMModels } from "./_core/llm";
import { generateImage } from "./_core/imageGeneration";
import { storageDelete, storageGetSignedUrl, storagePutPrivate, storagePutPublic } from "./storage";
import { COOKIE_NAME } from "../shared/const";

const { s3Send, signedUrl } = vi.hoisted(() => ({ s3Send: vi.fn(), signedUrl: vi.fn() }));
vi.mock("@aws-sdk/client-s3", () => {
  class S3Client { send(...args: unknown[]) { return s3Send(...args); } }
  class PutObjectCommand { constructor(public input: unknown) {} }
  class GetObjectCommand { constructor(public input: unknown) {} }
  class DeleteObjectCommand { constructor(public input: unknown) {} }
  return { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand };
});
vi.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: (...args: unknown[]) => signedUrl(...args),
}));

beforeEach(() => {
  vi.stubEnv("R2_ACCOUNT_ID", "test-account");
  vi.stubEnv("R2_ACCESS_KEY_ID", "test-access");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "test-secret");
  vi.stubEnv("R2_PUBLIC_BUCKET", "naijashop-public-test");
  vi.stubEnv("R2_PRIVATE_BUCKET", "naijashop-private-test");
  vi.stubEnv("R2_PUBLIC_BASE_URL", "https://cdn.example");
  s3Send.mockReset().mockResolvedValue({});
  signedUrl.mockReset().mockImplementation(async (_client: unknown, _command: unknown, options: { expiresIn: number }) => "https://cdn.example/private/object?Expires=" + options.expiresIn);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("current platform integration", () => {
  it("exposes only named public runtime configuration", () => {
    const env = { MANUS_PROJECT_ID: "project-test", MANUS_API_KEY: "server-only-test", MANUS_JWT_SECRET: "signing-only-test", DATABASE_URL: "db-only-test", MANUS_API_BROWSER_KEY: "public-browser-test", MANUS_ANALYTICS_ENDPOINT: "https://analytics.example", MANUS_ANALYTICS_WEBSITE_ID: "site-test" };
    expect(publicPlatformConfig(env)).toMatchObject({ projectId: "project-test", apiBrowserKey: "public-browser-test" });
    const script = publicPlatformScript(env);
    for (const value of [env.MANUS_API_KEY, env.MANUS_JWT_SECRET, env.DATABASE_URL]) expect(script).not.toContain(value);
    const appended: unknown[] = [];
    const fakeDocument = { createElement: () => ({ setAttribute() {} }), head: { appendChild: (node: unknown) => appended.push(node) } };
    new Function("window", "document", script)({}, fakeDocument);
    expect(appended).toHaveLength(0);
    new Function("window", "document", publicPlatformScript({}))({}, fakeDocument);
    expect(appended).toHaveLength(0);
  });
  it("does not guess a production API when the project environment is absent", async () => {
    vi.stubEnv("AI_API_BASE_URL", ""); vi.stubEnv("AI_API_KEY", "test-only");
    const request = vi.fn(); vi.stubGlobal("fetch", request);
    await expect(listLLMModels()).rejects.toThrow("AI_API_BASE_URL");
    expect(request).not.toHaveBeenCalled();
  });
  it("sends text requests through the configured OpenAI-compatible provider", async () => {
    vi.stubEnv("AI_API_BASE_URL", "https://gateway.example/v1");
    vi.stubEnv("AI_API_KEY", "provider-secret");
    vi.stubEnv("AI_MODEL", "small-business-model");
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      id: "chat-test",
      created: 1,
      model: "small-business-model",
      choices: [{ index: 0, message: { role: "assistant", content: "Hello" }, finish_reason: "stop" }],
    })));
    vi.stubGlobal("fetch", request);
    const result = await invokeLLM({ messages: [{ role: "user", content: "Hello" }] });
    expect(result.choices[0].message.content).toBe("Hello");
    expect(request).toHaveBeenCalledWith("https://gateway.example/v1/chat/completions", expect.objectContaining({
      headers: expect.objectContaining({ authorization: "Bearer provider-secret" }),
    }));
    expect(JSON.parse(request.mock.calls[0][1].body)).toMatchObject({ model: "small-business-model" });
  });
  it("persists generated images through Cloudflare R2", async () => {
    vi.stubEnv("AI_API_BASE_URL", "https://api.example/v1");
    vi.stubEnv("AI_API_KEY", "test-only");
    vi.stubEnv("AI_IMAGE_MODEL", "test-image-model");
    const request = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ b64_json: "AQID" }] })));
    vi.stubGlobal("fetch", request);
    const image = await generateImage({ prompt: "test", originalImages: [] });
    expect(image.url).toMatch(/^https:\/\/cdn\.example\/public\/generated\//);
    expect(request).toHaveBeenCalledTimes(1);
    expect(s3Send).toHaveBeenCalledTimes(1);
    expect(JSON.parse(request.mock.calls[0][1].body)).toMatchObject({ prompt: "test", model: "test-image-model" });
  });
  it("deletes only explicitly namespaced public and private R2 objects", async () => {
    await storageDelete("public/businesses/7/media/logo.webp");
    await storageDelete("private/businesses/7/files/receipt.pdf");
    expect(s3Send).toHaveBeenCalledTimes(2);
    expect((s3Send.mock.calls[0][0] as { input: { Bucket: string; Key: string } }).input).toMatchObject({
      Bucket: "naijashop-public-test", Key: "public/businesses/7/media/logo.webp",
    });
    expect((s3Send.mock.calls[1][0] as { input: { Bucket: string; Key: string } }).input).toMatchObject({
      Bucket: "naijashop-private-test", Key: "private/businesses/7/files/receipt.pdf",
    });
    await expect(storageDelete("businesses/7/media/logo.webp")).rejects.toThrow("Object key must start with public/ or private/.");
  });

  it("routes public/private storage helpers and short-lived R2 signed URLs cleanly", async () => {
    const pub = await storagePutPublic("avatars/a.png", "ok", "image/png");
    expect(pub.key).toMatch(/^public\/avatars\/a-[0-9a-f]{10}\.png$/);
    expect(pub.url).toBe("https://cdn.example/" + pub.key);
    expect((s3Send.mock.calls[0][0] as { input: { Bucket: string } }).input.Bucket).toBe("naijashop-public-test");
    const priv = await storagePutPrivate("invoices/inv.pdf", "secret", "application/pdf");
    expect(priv.key).toMatch(/^private\/invoices\/inv-[0-9a-f]{10}\.pdf$/);
    expect("url" in priv).toBe(false);
    expect((s3Send.mock.calls[1][0] as { input: { Bucket: string } }).input.Bucket).toBe("naijashop-private-test");
    const signed = await storageGetSignedUrl(priv.key, 300);
    expect(signed).toBe("https://cdn.example/private/object?Expires=300");
    expect(signedUrl.mock.calls[0][2]).toMatchObject({ expiresIn: 300 });
    await storageGetSignedUrl(priv.key, 30);
    expect(signedUrl.mock.calls[1][2]).toMatchObject({ expiresIn: 60 });
    await storageGetSignedUrl(priv.key, 86400);
    expect(signedUrl.mock.calls[2][2]).toMatchObject({ expiresIn: 3600 });
  });
  it("uses a distinct secure app cookie behind the HTTPS Preview proxy", () => {
    expect(COOKIE_NAME).not.toBe("app_session_id");
    expect(getSessionCookieOptions({ protocol: "http", headers: {} } as never)).toMatchObject({ secure: true, httpOnly: true, sameSite: "none" });
    vi.stubEnv("SESSION_COOKIE_SAME_SITE", "lax");
    expect(getSessionCookieOptions({ protocol: "https", headers: {} } as never)).toMatchObject({ secure: true, httpOnly: true, sameSite: "lax" });
  });
  it("binds signed app sessions to this project and accepts an empty display name", async () => {
    vi.stubEnv("SESSION_SECRET", "unit-test-signing-key-never-deployed");
    vi.stubEnv("MANUS_PROJECT_ID", "project-test");
    vi.stubEnv("MANUS_JWT_SECRET", "unit-test-signing-key-never-deployed");
    const token = await sdk.signSession({ openId: "user-test", appId: "project-test", name: "" });
    expect(await sdk.verifySession(token)).toMatchObject({ openId: "user-test" });
    vi.stubEnv("MANUS_PROJECT_ID", "different-project");
    expect(await sdk.verifySession(token)).toBeNull();
  });
  it("issues app sessions that pass a login max-age check", async () => {
    vi.stubEnv("SESSION_SECRET", "unit-test-signing-key-never-deployed");
    vi.stubEnv("MANUS_JWT_SECRET", "unit-test-signing-key-never-deployed");
    const token = await sdk.signSession({ openId: "user-test", appId: "project-test", name: "" });
    // jose's maxTokenAge rejects tokens without an issued-at time.
    const secret = new TextEncoder().encode("unit-test-signing-key-never-deployed");
    await expect(jwtVerify(token, secret, { maxTokenAge: "7d" })).resolves.toBeDefined();
  });
});
