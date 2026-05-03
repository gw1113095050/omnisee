import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/polardb";
import QRCode from "qrcode";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    const share = await queryOne<{ report_id: string }>(
      "SELECT report_id FROM shares WHERE token = $1 AND revoked = false AND expires_at > NOW()",
      [token]
    );
    if (!share) {
      return NextResponse.json({ error: "分享不存在" }, { status: 404 });
    }

    const report = await queryOne<{ content: string; title: string; created_at: string }>(
      "SELECT content, title, created_at FROM reports WHERE id = $1 AND status = 'done'",
      [share.report_id]
    );
    if (!report) {
      return NextResponse.json({ error: "报告不存在" }, { status: 404 });
    }

    let analysis: Record<string, unknown> = {};
    try {
      analysis = typeof report.content === "string" ? JSON.parse(report.content) : (report.content as unknown as Record<string, unknown>);
    } catch {}

    const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/omnisee/share/${token}`;
    const qrDataUrl = await QRCode.toDataURL(shareUrl, { width: 200, margin: 2, color: { dark: "#1a1a1a", light: "#ffffff" } });

    const oneLiner = (analysis.one_liner as string) || "品牌战略体检报告";
    const catName = ((analysis.category as Record<string, string>)?.name) || "";
    const date = new Date(report.created_at).toLocaleDateString("zh-CN");

    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=750,initial-scale=1">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:750px;height:1334px;font-family:-apple-system,BlinkMacSystemFont,sans-serif;background:linear-gradient(135deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%);color:#fff;display:flex;flex-direction:column;align-items:center;padding:60px 50px}
.logo{font-size:32px;font-weight:700;margin-bottom:8px;opacity:0.9}
.sub{font-size:18px;opacity:0.6;margin-bottom:40px}
.card{background:rgba(255,255,255,0.08);border-radius:20px;padding:40px;width:100%;margin-bottom:30px;text-align:center}
.brand{font-size:28px;font-weight:600;margin-bottom:16px;color:#e2e8ff}
.oneliner{font-size:22px;line-height:1.5;color:#a8c8ff}
.divider{width:60px;height:2px;background:rgba(255,255,255,0.2);margin:24px auto}
.qr-wrap{background:#fff;border-radius:16px;padding:20px 20px 12px;display:inline-block}
.qr-wrap img{display:block}
.qr-text{color:#666;font-size:16px;margin-top:8px;text-align:center}
.footer{font-size:14px;opacity:0.4;margin-top:auto}
</style>
</head>
<body>
<div class="logo">天眼通</div>
<div class="sub">AI 品牌战略体检</div>
<div class="card">
  <div class="brand">${es(catName || "品牌诊断")}</div>
  <div class="oneliner">${es(oneLiner)}</div>
  <div class="divider"></div>
  <div class="qr-wrap">
    <img src="${qrDataUrl}" width="200" height="200" alt="扫码查看报告" />
    <div class="qr-text">扫码查看完整报告</div>
  </div>
</div>
<div class="footer">${date} · 火种 AI · AI 生成仅供参考</div>
</body></html>`;

    return new NextResponse(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  } catch (error) {
    console.error("Poster error:", error);
    return NextResponse.json({ error: "生成海报失败" }, { status: 500 });
  }
}

function es(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
