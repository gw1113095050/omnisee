import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/polardb";
import { parseAIResponse } from "@/lib/ai-parser";
import { uploadReportFile } from "@/lib/oss";

const SYSTEM_PROMPT = `你是一个品牌定位专家。请根据以下信息，用"品牌三问"框架进行分析：

【品牌三问框架】
1. 你是什么（品类诊断）：从描述中提炼品类名，判断抽象层次是否正确
2. 有何不同（差异化诊断）：提炼差异化定位，判断是否可感知
3. 何以见得（信任状诊断）：评估信任状强度，识别缺口

【严格输出要求】
- 只输出纯 JSON，不要用 markdown 代码块包裹
- 不要在 JSON 前后添加任何解释文字
- 确保 JSON 完整闭合，不要截断

【输出格式】
{
  "category": { "name": "品类名", "diagnosis": "诊断说明", "issue": "如有问题", "suggestion": "调整建议" },
  "differentiation": { "statement": "定位陈述", "evidence": ["支撑1", "支撑2"], "issue": "如有问题", "suggestion": "调整建议" },
  "proof": { "existing": ["信任状1"], "gaps": ["缺口1"], "suggestion": "补充建议" },
  "risks": [ { "title": "风险标题", "description": "说明", "fix": "修复建议" } ],
  "one_liner": "一句话品牌定位",
  "next_steps": ["行动1", "行动2", "行动3"]
}`;

function buildUserPrompt(inputs: Record<string, string>): string {
  return [
    `【用户输入】`,
    `顾客是谁：${inputs.E001 || "未填写"}`,
    `产品/服务：${inputs.E002 || "未填写"}`,
    `核心差异化：${inputs.E003 || "未填写"}`,
    `差异化证明：${inputs.E004 || "未填写"}`,
    `主要竞争对手：${inputs.E005 || "未填写"}`,
    `获客渠道：${inputs.E006 || "未填写"}`,
    `最大挑战：${inputs.E007 || "未填写"}`,
    `期望解决：${inputs.E008 || "未填写"}`,
    `公司/品牌名：${inputs.E009 || "未填写"}`,
    `资料链接：${inputs.E010 || "未填写"}`,
  ].join("\n");
}

async function callDeepSeek(prompt: string): Promise<string> {
  const url = `${process.env.DEEPSEEK_BASE_URL}/v1/chat/completions`;
  console.log("[DeepSeek] calling:", url);
  const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(160_000),
    }
  );

  if (!response.ok) {
    const body = await response.text();
    console.error("[DeepSeek] error:", response.status, body);
    throw new Error(`DeepSeek API error: ${response.status} — ${body}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "";
}

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get("x-user-id");
    const { reportId } = await request.json();

    if (!reportId) {
      return NextResponse.json({ error: "缺少 reportId" }, { status: 400 });
    }

    // Verify ownership
    const report = await queryOne<{ status: string; inputs: Record<string, string> }>(
      "SELECT status, inputs FROM reports WHERE id = $1 AND user_id = $2",
      [reportId, userId]
    );

    if (!report) {
      return NextResponse.json({ error: "报告不存在" }, { status: 404 });
    }

    // Status lock: prevent duplicate analysis
    if (report.status !== "draft") {
      return NextResponse.json({ error: "报告已在处理中或已完成" }, { status: 409 });
    }

    // Set status to processing
    await query("UPDATE reports SET status = 'processing' WHERE id = $1", [reportId]);

    // Fire-and-forget: start analysis in background
    runAnalysis(reportId, report.inputs as Record<string, string>).catch(
      (err) => console.error(`Analysis failed for report ${reportId}:`, err)
    );

    return NextResponse.json({ status: "processing" });
  } catch (error) {
    console.error("AI analyze error:", error);
    return NextResponse.json({ error: "AI 分析启动失败" }, { status: 500 });
  }
}

async function runAnalysis(
  reportId: string,
  inputs: Record<string, string>
): Promise<void> {
  try {
    const prompt = buildUserPrompt(inputs);
    const raw = await callDeepSeek(prompt);
    const analysis = parseAIResponse(raw);

    const content = JSON.stringify(analysis);
    const html = buildReportHTML(analysis);

    // Upload HTML report to OSS
    const htmlUrl = await uploadReportFile(
      reportId,
      "report.html",
      Buffer.from(html, "utf-8"),
      "text/html; charset=utf-8"
    );

    await query(
      `UPDATE reports SET status = 'done', content = $1::jsonb, updated_at = NOW() WHERE id = $2`,
      [content, reportId]
    );

    await query(
      `INSERT INTO attachments (report_id, file_name, file_url, file_type, file_size, att_type)
       VALUES ($1, 'report.html', $2, 'html', $3, 'report')`,
      [reportId, htmlUrl, Buffer.byteLength(html, "utf-8")]
    );
  } catch (error) {
    console.error(`Analysis failed for report ${reportId}:`, error);
    await query(
      "UPDATE reports SET status = 'failed', updated_at = NOW() WHERE id = $1",
      [reportId]
    );
  }
}

function buildReportHTML(a: Record<string, unknown>): string {
  const cat = a.category as Record<string, string>;
  const dif = a.differentiation as Record<string, string>;
  const prf = a.proof as Record<string, unknown>;
  const risks = a.risks as Array<Record<string, string>>;
  const steps = a.next_steps as string[];

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>品牌战略体检报告</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;line-height:1.6;color:#1a1a1a;max-width:680px;margin:0 auto;padding:20px 16px 60px}
h1{font-size:24px;margin-bottom:4px}
.date{color:#888;font-size:14px;margin-bottom:24px}
h2{font-size:18px;margin:28px 0 12px;padding-bottom:8px;border-bottom:2px solid #1a1a1a}
.section{margin-bottom:20px}
.label{font-weight:600;color:#555;font-size:14px}
.value{margin:4px 0 12px;font-size:16px}
.risk{border-left:3px solid #e53e3e;padding:8px 12px;margin:8px 0;background:#fff5f5}
.risk .t{font-weight:600}
.step{padding:8px 12px;margin:4px 0;background:#f0f4ff;border-radius:6px;font-size:15px}
.footer{margin-top:36px;padding:12px;background:#f7f7f7;border-radius:8px;font-size:12px;color:#888;text-align:center}
</style>
</head>
<body>
<h1>${escapeHtml(cat.name || "品牌战略体检报告")}</h1>
<div class="date">${new Date().toLocaleDateString("zh-CN")}</div>
<div class="one-liner" style="font-size:18px;font-weight:600;margin:12px 0 24px;padding:12px;background:#f0f4ff;border-radius:8px">${escapeHtml((a.one_liner as string) || "")}</div>

<h2>一、品类诊断</h2>
<div class="section"><div class="label">品类名</div><div class="value">${escapeHtml(cat.name || "")}</div></div>
<div class="section"><div class="label">诊断</div><div class="value">${escapeHtml(cat.diagnosis || "")}</div></div>
<div class="section"><div class="label">问题</div><div class="value">${escapeHtml(cat.issue || "无")}</div></div>
<div class="section"><div class="label">建议</div><div class="value">${escapeHtml(cat.suggestion || "")}</div></div>

<h2>二、差异化诊断</h2>
<div class="section"><div class="label">定位陈述</div><div class="value">${escapeHtml(dif.statement || "")}</div></div>
<div class="section"><div class="label">问题</div><div class="value">${escapeHtml(dif.issue || "无")}</div></div>
<div class="section"><div class="label">建议</div><div class="value">${escapeHtml(dif.suggestion || "")}</div></div>

<h2>三、信任状评估</h2>
<div class="section"><div class="label">已有信任状</div><div class="value">${escapeHtml(JSON.stringify((prf.existing as string[]) || []))}</div></div>
<div class="section"><div class="label">缺口</div><div class="value">${escapeHtml(JSON.stringify((prf.gaps as string[]) || []))}</div></div>
<div class="section"><div class="label">补充建议</div><div class="value">${escapeHtml((prf.suggestion as string) || "")}</div></div>

<h2>四、风险提示</h2>
${risks.map((r) => `<div class="risk"><div class="t">${escapeHtml(r.title)}</div><div>${escapeHtml(r.description)}</div><div style="color:#2b6cb0;margin-top:4px">修复：${escapeHtml(r.fix)}</div></div>`).join("")}

<h2>五、下一步行动建议</h2>
${(steps || []).map((s, i) => `<div class="step">${i + 1}. ${escapeHtml(s)}</div>`).join("")}

<div class="footer">本报告由 AI 生成，仅供参考，不构成商业决策建议。如需专业咨询，请联系火种 AI。</div>
</body></html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
