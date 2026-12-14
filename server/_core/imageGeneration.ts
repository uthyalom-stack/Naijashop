import { storagePutPublic } from "../storage";
import { ENV } from "./env";

export type GenerateImageOptions = {
  prompt: string;
  originalImages?: Array<{
    url?: string;
    b64Json?: string;
    mimeType?: string;
  }>;
  model?: string;
  quality?: "low" | "medium" | "high";
  size?: string;
};

export type GenerateImageResponse = {
  url?: string;
};

type ImageGenerationResult = {
  data?: Array<{ b64_json?: string; url?: string; revised_prompt?: string }>;
  error?: { message?: string } | string;
};

function getImageEndpoint() {
  if (!ENV.aiApiBaseUrl) throw new Error("AI_API_BASE_URL is not configured");
  if (!ENV.aiApiKey) throw new Error("AI_API_KEY is not configured");
  return `${ENV.aiApiBaseUrl}/images/generations`;
}

export async function generateImage(options: GenerateImageOptions): Promise<GenerateImageResponse> {
  if (options.originalImages?.length) {
    throw new Error("Reference-image editing is not supported by the provider-neutral image adapter yet. Use text-to-image generation or configure a provider-specific edit adapter.");
  }

  const response = await fetch(getImageEndpoint(), {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      authorization: `Bearer ${ENV.aiApiKey}`,
    },
    body: JSON.stringify({
      model: options.model ?? ENV.aiImageModel,
      prompt: options.prompt,
      n: 1,
      size: options.size ?? ENV.aiImageSize,
      quality: options.quality ?? "medium",
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Image generation failed (${response.status} ${response.statusText})${detail ? `: ${detail}` : ""}`);
  }

  const result = await response.json() as ImageGenerationResult;
  if (result.error || !result.data?.[0]) {
    const detail = typeof result.error === "string" ? result.error : result.error?.message;
    throw new Error(detail || "Image provider did not return an image");
  }

  const generated = result.data[0];
  let buffer: Buffer;
  if (generated.b64_json) {
    buffer = Buffer.from(generated.b64_json, "base64");
  } else if (generated.url) {
    const imageResponse = await fetch(generated.url, { redirect: "error" });
    if (!imageResponse.ok) throw new Error(`Generated image download failed (${imageResponse.status})`);
    const contentType = imageResponse.headers.get("content-type") ?? "image/png";
    if (!contentType.startsWith("image/")) throw new Error("Image provider returned a non-image URL");
    buffer = Buffer.from(await imageResponse.arrayBuffer());
  } else {
    throw new Error("Image provider returned no image bytes or URL");
  }

  if (buffer.byteLength === 0 || buffer.byteLength > 20 * 1024 * 1024) {
    throw new Error("Generated image is empty or exceeds the 20 MB upload limit");
  }

  const { url } = await storagePutPublic(`generated/${Date.now()}.png`, buffer, "image/png");
  return { url };
}

export type ImageModelInfo = {
  model?: string;
  id?: string;
};

export type ListImageModelsResponse = {
  models: ImageModelInfo[];
};

/** Return the configured image model; provider model discovery is not standardized. */
export async function listImageModels(): Promise<ListImageModelsResponse> {
  if (!ENV.aiApiBaseUrl || !ENV.aiApiKey) {
    throw new Error("AI_API_BASE_URL and AI_API_KEY must be configured");
  }
  return { models: [{ model: ENV.aiImageModel, id: ENV.aiImageModel }] };
}
