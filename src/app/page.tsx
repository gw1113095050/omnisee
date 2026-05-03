"use client";

import Link from "next/link";
import { useState, useEffect } from "react";

interface Report {
  id: string;
  report_type: string;
  title: string;
  status: string;
  created_at: string;
}

export default function HomePage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reports")
      .then((r) => r.json())
      .then((d) => { if (d.reports) setReports(d.reports); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="max-w-lg mx-auto px-4 py-16 text-center">
      <h1 className="text-3xl font-bold mb-3">天眼通</h1>
      <p className="text-lg text-gray-600 mb-2">AI 品牌战略体检</p>
      <p className="text-sm text-gray-400 mb-10">
        扫描二维码，10分钟看清品牌问题
      </p>

      <div className="bg-gray-50 rounded-xl p-8 mb-10">
        <p className="text-4xl mb-4 font-bold text-blue-600">¥99</p>
        <p className="text-sm text-gray-500 mb-6">
          品牌三问框架分析 · AI 生成诊断报告 · 移动端随时查看
        </p>
        <Link
          href="/omnisee/upload"
          className="block w-full py-3 bg-blue-600 text-white rounded-lg font-medium text-lg hover:bg-blue-700 transition"
        >
          开始战略体检
        </Link>
      </div>

      {!loading && reports.length > 0 && (
        <div className="text-left mb-10">
          <h2 className="text-lg font-semibold mb-4">我的报告</h2>
          <div className="space-y-3">
            {reports.map((r) => (
              <Link
                key={r.id}
                href={
                  r.status === "done"
                    ? `/omnisee/report/${r.id}`
                    : `/omnisee/payment?reportId=${r.id}`
                }
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition"
              >
                <div className="text-left">
                  <p className="font-medium text-sm">{r.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(r.created_at).toLocaleDateString("zh-CN")}
                  </p>
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded ${
                    r.status === "done"
                      ? "bg-green-50 text-green-700"
                      : r.status === "processing"
                      ? "bg-blue-50 text-blue-700"
                      : r.status === "failed"
                      ? "bg-red-50 text-red-700"
                      : "bg-gray-50 text-gray-600"
                  }`}
                >
                  {r.status === "done"
                    ? "已完成"
                    : r.status === "processing"
                    ? "分析中"
                    : r.status === "failed"
                    ? "失败"
                    : "草稿"}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="text-left space-y-4">
        <h2 className="text-lg font-semibold">流程说明</h2>
        <div className="space-y-3">
          {[
            { step: "01", text: "填写品牌问卷（10题，约10分钟）" },
            { step: "02", text: "支付 99 元" },
            { step: "03", text: "AI 用品牌三问框架生成诊断报告" },
            { step: "04", text: "查看报告，分享给团队" },
          ].map(({ step, text }) => (
            <div key={step} className="flex items-start gap-3">
              <span className="text-blue-600 font-bold text-sm w-8 shrink-0">
                {step}
              </span>
              <span className="text-gray-700">{text}</span>
            </div>
          ))}
        </div>
      </div>

      <footer className="mt-16 text-xs text-gray-400">
        火种 AI · 品牌三问框架驱动 · AI 生成仅供参考
      </footer>
    </main>
  );
}
