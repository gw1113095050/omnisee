import redis from "./redis";

const APPID = process.env.WECHAT_APPID || "";
const APPSECRET = process.env.WECHAT_APPSECRET || "";

async function getAccessToken(): Promise<string> {
  const cached = await redis.get("wechat:access_token");
  if (cached) return cached;

  const res = await fetch(
    `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${APPID}&secret=${APPSECRET}`
  );
  const data = await res.json();
  if (data.access_token) {
    await redis.setex("wechat:access_token", 7000, data.access_token);
    return data.access_token;
  }
  throw new Error("获取 access_token 失败");
}

export async function sendTemplateMessage(
  openid: string,
  templateId: string,
  data: Record<string, { value: string }>,
  url?: string
): Promise<boolean> {
  if (!APPID || !APPSECRET) {
    console.log("[WeChat] 未配置 AppSecret，跳过模板消息");
    return false;
  }

  try {
    const token = await getAccessToken();
    const res = await fetch(
      `https://api.weixin.qq.com/cgi-bin/message/template/send?access_token=${token}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          touser: openid,
          template_id: templateId,
          url,
          data,
        }),
      }
    );
    const result = await res.json();
    return result.errcode === 0;
  } catch (error) {
    console.error("[WeChat] 模板消息发送失败:", error);
    return false;
  }
}

export async function notifyReportReady(
  openid: string,
  reportId: string,
  reportTitle: string
): Promise<void> {
  const templateId = process.env.WECHAT_TEMPLATE_ID || "";
  if (!templateId) return;

  const reportUrl = `${process.env.NEXT_PUBLIC_APP_URL}/omnisee/report/${reportId}`;
  await sendTemplateMessage(openid, templateId, {
    first: { value: "你的品牌战略体检报告已生成" },
    keyword1: { value: reportTitle },
    keyword2: { value: new Date().toLocaleString("zh-CN") },
    remark: { value: "点击查看完整报告" },
  }, reportUrl);
}
