import { queryOne } from "@/lib/polardb";
import { notFound } from "next/navigation";
import ShareButton from "./ShareButton";

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const report = await queryOne<{
    title: string;
    status: string;
    content: string;
    created_at: string;
  }>(
    "SELECT title, status, content, created_at FROM reports WHERE id = $1",
    [id]
  );

  if (!report || report.status !== "done") {
    notFound();
  }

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
  const prf = analysis.proof as Record<string, unknown>;
  const risks = analysis.risks as Array<Record<string, string>>;
  const steps = analysis.next_steps as string[];

  function ev(arr: unknown): string[] {
    if (Array.isArray(arr)) return arr.map(String);
    if (typeof arr === "string") {
      try { const p = JSON.parse(arr); return Array.isArray(p) ? p : [arr]; } catch { return [arr]; }
    }
    return [];
  }

  function es(text: string): string {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  return (
    <main className="max-w-lg mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-1">{report.title}</h1>
      <p className="text-sm text-gray-400 mb-6">
        {new Date(report.created_at).toLocaleDateString("zh-CN")}
      </p>

      <ShareButton reportId={id} />

      {/* One-liner */}
      <div className="bg-blue-50 rounded-xl p-5 mb-8 text-center">
        <p className="text-lg font-semibold text-blue-900">
          {es((analysis.one_liner as string) || "")}
        </p>
      </div>

      {/* Section 1: Category */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold pb-2 border-b-2 border-gray-900 mb-4">
          一、品类诊断
        </h2>
        <div className="space-y-3">
          <Field label="品类名" value={cat.name} />
          <Field label="诊断" value={cat.diagnosis} />
          <Field label="问题" value={cat.issue || "无"} />
          <Field label="建议" value={cat.suggestion} />
        </div>
      </section>

      {/* Section 2: Differentiation */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold pb-2 border-b-2 border-gray-900 mb-4">
          二、差异化诊断
        </h2>
        <div className="space-y-3">
          <Field label="定位陈述" value={dif.statement} />
          <div className="mb-3">
            <p className="text-sm text-gray-500 mb-1">支撑证据</p>
            {ev(dif.evidence)
              .map((e, i) => (
                <p key={i} className="text-sm text-gray-700 ml-3">· {es(e)}</p>
              ))}
          </div>
          <Field label="问题" value={dif.issue || "无"} />
          <Field label="建议" value={dif.suggestion} />
        </div>
      </section>

      {/* Section 3: Proof */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold pb-2 border-b-2 border-gray-900 mb-4">
          三、信任状评估
        </h2>
        <div className="space-y-3">
          <div className="mb-3">
            <p className="text-sm text-gray-500 mb-1">已有信任状</p>
            {ev(prf.existing)
              ?.map((e, i) => (
                <p key={i} className="text-sm text-green-700 ml-3">✓ {es(e)}</p>
              ))}
          </div>
          <div className="mb-3">
            <p className="text-sm text-gray-500 mb-1">信任状缺口</p>
            {ev(prf.gaps)
              ?.map((e, i) => (
                <p key={i} className="text-sm text-red-600 ml-3">✗ {es(e)}</p>
              ))}
          </div>
          <Field label="补充建议" value={prf.suggestion as string} />
        </div>
      </section>

      {/* Section 4: Risks */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold pb-2 border-b-2 border-gray-900 mb-4">
          四、风险提示
        </h2>
        <div className="space-y-3">
          {risks.map((r, i) => (
            <div
              key={i}
              className="border-l-3 border-red-500 pl-3 py-2 bg-red-50 rounded-r-lg"
            >
              <p className="font-semibold text-sm">{es(r.title)}</p>
              <p className="text-sm text-gray-600 mt-1">{es(r.description)}</p>
              <p className="text-sm text-blue-700 mt-1">修复：{es(r.fix)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 5: Next Steps */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold pb-2 border-b-2 border-gray-900 mb-4">
          五、下一步行动建议
        </h2>
        <div className="space-y-2">
          {steps.map((s, i) => (
            <div
              key={i}
              className="flex items-center gap-3 bg-blue-50 rounded-lg p-3"
            >
              <span className="text-blue-600 font-bold text-sm">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-sm">{es(s)}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Disclaimer */}
      <footer className="text-center text-xs text-gray-400 py-6 border-t border-gray-100">
        本报告由 AI 生成，仅供参考，不构成商业决策建议。
        <br />
        如需专业品牌定位咨询，请联系火种 AI。
      </footer>
    </main>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-sm text-gray-800">
        {value
          ?.replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;") || "—"}
      </p>
    </div>
  );
}
