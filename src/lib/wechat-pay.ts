import crypto from "crypto";
import fs from "fs";

const APPID = process.env.WECHAT_APPID || "";
const MCH_ID = process.env.WECHAT_MCH_ID || "";
const API_V3_KEY = process.env.WECHAT_API_V3_KEY || "";
const PRIVATE_KEY_PATH = process.env.WECHAT_PRIVATE_KEY_PATH || "";
const NOTIFY_URL = process.env.WECHAT_NOTIFY_URL || "";
const SERIAL_NO = process.env.WECHAT_MCH_SERIAL_NO || "";

function getPrivateKey(): string {
  if (!PRIVATE_KEY_PATH) return "";
  return fs.readFileSync(PRIVATE_KEY_PATH, "utf-8");
}

function sign(method: string, url: string, timestamp: number, nonce: string, body: string): string {
  const message = `${method}\n${url}\n${timestamp}\n${nonce}\n${body}\n`;
  const key = getPrivateKey();
  if (!key) return "";
  return crypto
    .createSign("RSA-SHA256")
    .update(message)
    .sign(key, "base64");
}

function buildAuthorization(method: string, url: string, body: string): string {
  const timestamp = Math.floor(Date.now() / 1000);
  const nonce = crypto.randomBytes(16).toString("hex");
  const signature = sign(method, url, timestamp, nonce, body);
  return `WECHATPAY2-SHA256-RSA2048 mchid="${MCH_ID}",nonce_str="${nonce}",signature="${signature}",timestamp="${timestamp}",serial_no="${SERIAL_NO}"`;
}

interface PrepayResponse {
  prepay_id: string;
}

export async function createJSAPIOrder(
  outTradeNo: string,
  amount: number,
  description: string,
  openid: string
): Promise<{ prepayId: string; payParams: Record<string, string> } | { error: string }> {
  if (!MCH_ID || !PRIVATE_KEY_PATH || !SERIAL_NO) {
    return { error: "微信支付未配置（缺少商户号/证书）" };
  }

  const path = "/v3/pay/transactions/jsapi";
  const body = JSON.stringify({
    appid: APPID,
    mchid: MCH_ID,
    description,
    out_trade_no: outTradeNo,
    notify_url: NOTIFY_URL,
    amount: { total: amount, currency: "CNY" },
    payer: { openid },
  });

  const url = `https://api.mch.weixin.qq.com${path}`;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: buildAuthorization("POST", path, body),
        Accept: "application/json",
      },
      body,
    });

    const data = await response.json();
    if (!response.ok) {
      return { error: (data as { message?: string }).message || `微信支付错误: ${response.status}` };
    }

    const prepayId = (data as PrepayResponse).prepay_id;
    const payParams = buildJSAPIParams(prepayId);
    return { prepayId, payParams };
  } catch {
    return { error: "微信支付网络错误" };
  }
}

function buildJSAPIParams(prepayId: string): Record<string, string> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = crypto.randomBytes(16).toString("hex");
  const packageStr = `prepay_id=${prepayId}`;

  const signMessage = `${APPID}\n${timestamp}\n${nonce}\n${packageStr}\n`;
  const paySign = crypto
    .createSign("RSA-SHA256")
    .update(signMessage)
    .sign(getPrivateKey(), "base64");

  return {
    appId: APPID,
    timeStamp: timestamp,
    nonceStr: nonce,
    package: packageStr,
    signType: "RSA",
    paySign,
  };
}

export function verifyNotifySignature(
  timestamp: string,
  nonce: string,
  body: string,
  signature: string
): boolean {
  if (!API_V3_KEY) return false;
  const message = `${timestamp}\n${nonce}\n${body}\n`;
  const computed = crypto
    .createHmac("SHA256", API_V3_KEY)
    .update(message)
    .digest("base64");
  return computed === signature;
}

export function decryptNotifyResource(
  associatedData: string,
  nonce: string,
  ciphertext: string
): string {
  const tag = Buffer.from(ciphertext.slice(-32), "hex");
  const data = Buffer.from(ciphertext.slice(0, -32), "hex");
  const aad = Buffer.from(associatedData);
  const key = Buffer.from(API_V3_KEY);
  const iv = Buffer.from(nonce);

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(aad);
  decipher.setAuthTag(tag);
  let result = decipher.update(data, undefined as unknown as BufferEncoding, "utf-8");
  result += decipher.final("utf-8");
  return result;
}
