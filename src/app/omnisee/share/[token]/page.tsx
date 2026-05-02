import { queryOne } from "@/lib/polardb";
import { notFound } from "next/navigation";

export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const share = await queryOne<{ report_id: string }>(
    "SELECT report_id FROM shares WHERE token = $1 AND revoked = false AND expires_at > NOW()",
    [token]
  );

  if (!share) {
    notFound();
  }

  const report = await queryOne<{
    title: string;
    content: string;
    created_at: string;
  }>(
    "SELECT title, content, created_at FROM reports WHERE id = $1 AND status = 'done'",
    [share.report_id]
  );

  if (!report) notFound();

  let analysis: Record<string, unknown> | null = null;
  try {
    analysis =
      typeof report.content === "string"
        ? JSON.parse(report.content)
        : (report.content as unknown as Record<string, unknown>);
  } catch {
    notFound();
  }

  if (!analysis) notFound();

  const cat = analysis.category as Record<string, string>;
  const dif = analysis.differentiation as Record<string, string>;
  const risks = analysis.risks as Array<Record<string, string>>;
  const steps = analysis.next_steps as string[];

  function es(text: string): string {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  return (
    <main className="max-w-lg mx-auto px-4 py-8">
      <div className="bg-blue-50 text-blue-700 text-xs px-3 py-2 rounded-lg mb-6 text-center">
        此报告通过分享链接查看
      </div>

      <h1 className="text-2xl font-bold mb-1">{report.title}</h1>
      <p className="text-sm text-gray-400 mb-6">
        {new Date(report.created_at).toLocaleDateString("zh-CN")}
      </p>

      <div className="bg-blue-50 rounded-xl p-5 mb-8 text-center">
        <p className="text-lg font-semibold text-blue-900">
          {es((analysis.one_liner as string) || "")}
        </p>
      </div>

      <section className="mb-8">
        <h2 className="text-lg font-semibold pb-2 border-b-2 border-gray-900 mb-4">品类诊断</h2>
        <Field label="品类名" value={cat.name} />
        <Field label="诊断" value={cat.diagnosis} />
        <Field label="建议" value={cat.suggestion} />
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold pb-2 border-b-2 border-gray-900 mb-4">差异化诊断</h2>
        <Field label="定位陈述" value={dif.statement} />
        <Field label="建议" value={dif.suggestion} />
      </section>

      {risks.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold pb-2 border-b-2 border-gray-900 mb-4">风险提示</h2>
          {risks.map((r, i) => (
            <div key={i} className="border-l-3 border-red-500 pl-3 py-2 bg-red-50 rounded-r-lg mb-2">
              <p className="font-semibold text-sm">{es(r.title)}</p>
              <p className="text-sm text-gray-600">{es(r.description)}</p>
            </div>
          ))}
        </section>
      )}

      <section className="mb-8">
        <h2 className="text-lg font-semibold pb-2 border-b-2 border-gray-900 mb-4">行动建议</h2>
        {steps.map((s, i) => (
          <div key={i} className="flex items-center gap-3 bg-blue-50 rounded-lg p-3 mb-2">
            <span className="text-blue-600 font-bold text-sm">{String(i + 1).padStart(2, "0")}</span>
            <span className="text-sm">{es(s)}</span>
          </div>
        ))}
      </section>

      <footer className="text-center text-xs text-gray-400 py-6 border-t border-gray-100">
        本报告由 AI 生成，仅供参考，不构成商业决策建议。
        <br />
        想获得你的专属品牌体检？<a href="/" className="text-blue-600 underline">立即开始</a>
      </footer>
    </main>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="mb-3">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-sm text-gray-800">{value ? value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;") : "—"}</p>
    </div>
  );
}
