import { v4 as uuidv4 } from "uuid";

let _client: unknown = null;
let _OSS: unknown = null;

async function getClient(): Promise<unknown> {
  if (!_client) {
    const alioss = await import("ali-oss");
    _OSS = alioss.default || alioss;
    _client = new (alioss.default || alioss)(
      {
        region: process.env.OSS_REGION!,
        accessKeyId: process.env.OSS_ACCESS_KEY_ID!,
        accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET!,
        bucket: process.env.OSS_BUCKET!,
      }
    );
  }
  return _client;
}

function baseUrl(): string {
  return `https://${process.env.OSS_BUCKET}.${process.env.OSS_REGION}.aliyuncs.com`;
}

export async function uploadReportFile(
  reportId: string,
  fileName: string,
  content: Buffer,
  contentType: string
): Promise<string> {
  const client = await getClient() as { put: (key: string, content: Buffer, opts?: Record<string, unknown>) => Promise<{ name: string }> };
  const key = `reports/${reportId}/${fileName}`;
  const result = await client.put(key, content, {
    headers: { "Content-Type": contentType },
  });
  return `${baseUrl()}/${result.name}`;
}

export async function createUploadUrl(
  reportId: string,
  fileName: string,
  contentType: string
): Promise<{ uploadUrl: string; fileUrl: string }> {
  const client = await getClient() as { signatureUrl: (key: string, opts?: Record<string, unknown>) => Promise<string> };
  const ext = fileName.split(".").pop();
  const key = `uploads/${reportId}/${uuidv4()}.${ext}`;
  const uploadUrl = await client.signatureUrl(key, {
    method: "PUT",
    expires: 3600,
    "Content-Type": contentType,
  });
  return { uploadUrl, fileUrl: `${baseUrl()}/${key}` };
}

export async function downloadFile(fileUrl: string): Promise<Buffer> {
  const client = await getClient() as { get: (key: string) => Promise<{ content: Buffer }> };
  const key = fileUrl.replace(`${baseUrl()}/`, "");
  const result = await client.get(key);
  return result.content;
}
