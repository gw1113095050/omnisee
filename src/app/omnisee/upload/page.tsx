"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const QUESTIONS = [
  { id: "E001", label: "你的顾客是谁？", hint: "尽量具体描述，比如'30-45岁一线城市白领女性'" },
  { id: "E002", label: "你的产品/服务是什么？", hint: "一句话描述你做什么生意" },
  { id: "E003", label: "你的核心差异化是什么？", hint: "为什么顾客选你不选别人？" },
  { id: "E004", label: "你用什么证明你的差异化是真的？", hint: "数据、案例、专利、第三方认证等" },
  { id: "E005", label: "主要竞争对手是谁？", hint: "列出 2-3 个" },
  { id: "E006", label: "顾客是怎么知道你的？", hint: "渠道描述：抖音、小红书、朋友介绍等" },
  { id: "E007", label: "你目前遇到的最大挑战是什么？", hint: "经营中面临的最头疼的问题" },
  { id: "E008", label: "你期望通过这次咨询解决什么问题？", hint: "最想得到什么答案或建议" },
  { id: "E009", label: "公司名称/品牌名（选填）", hint: "方便在报告中显示" },
  { id: "E010", label: "你愿意补充的资料链接（选填）", hint: "官网、公众号、产品页面等" },
];

export default function UploadPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [reportId, setReportId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const currentQ = QUESTIONS[currentStep];
  const isLast = currentStep === QUESTIONS.length - 1;

  async function saveToServer(inputs: Record<string, string>, id: string | null) {
    try {
      const token = localStorage.getItem("omnisee_token");
      if (!id) {
        const res = await fetch("/api/reports", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ report_type: "strategy_check", title: "战略体检报告" }),
        });
        if (!res.ok) throw new Error("创建报告失败");
        const data = await res.json();
        id = data.reportId;
        setReportId(id);
      }

      await fetch(`/api/reports/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ inputs }),
      });

      return id;
    } catch (e) {
      console.error("Save error:", e);
      return id;
    }
  }

  function handleChange(value: string) {
    const updated = { ...answers, [currentQ.id]: value };
    setAnswers(updated);
    localStorage.setItem("omnisee_answers", JSON.stringify(updated));
  }

  async function handleNext() {
    if (!answers[currentQ.id]?.trim()) {
      setError("请填写此问题");
      return;
    }
    setError("");

    if (isLast) {
      setLoading(true);
      const updated = { ...answers, [currentQ.id]: answers[currentQ.id] };
      const id = await saveToServer(updated, reportId);
      localStorage.setItem("omnisee_reportId", id || "");
      router.push(`/omnisee/payment?reportId=${id}`);
    } else {
      const updated = { ...answers, [currentQ.id]: answers[currentQ.id] };
      setAnswers(updated);
      saveToServer(updated, reportId);
      setCurrentStep((s) => s + 1);
    }
  }

  function handlePrev() {
    setCurrentStep((s) => Math.max(0, s - 1));
    setError("");
  }

  // Check auth + restore from localStorage on mount
  useEffect(() => {
    fetch("/api/auth/session").then((r) => {
      if (!r.ok) router.push("/login");
    });

    const saved = localStorage.getItem("omnisee_answers");
    if (saved) {
      try { setAnswers(JSON.parse(saved)); } catch {}
    }
    const rid = localStorage.getItem("omnisee_reportId");
    if (rid) setReportId(rid);
  }, []);

  return (
    <main className="max-w-lg mx-auto px-4 py-8">
      {/* Progress bar */}
      <div className="mb-8">
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>第 {currentStep + 1}/{QUESTIONS.length} 题</span>
          <span>{Math.round(((currentStep + 1) / QUESTIONS.length) * 100)}%</span>
        </div>
        <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full transition-all duration-300"
            style={{ width: `${((currentStep + 1) / QUESTIONS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Question */}
      <h2 className="text-lg font-semibold mb-1">{currentQ.label}</h2>
      <p className="text-sm text-gray-400 mb-6">{currentQ.hint}</p>

      <textarea
        className="w-full h-36 p-4 border border-gray-200 rounded-lg text-base resize-none focus:outline-none focus:border-blue-500 transition"
        placeholder="请输入你的回答..."
        value={answers[currentQ.id] || ""}
        onChange={(e) => handleChange(e.target.value)}
        autoFocus
      />

      {error && <p className="text-red-500 text-sm mt-2">{error}</p>}

      {/* Navigation */}
      <div className="flex gap-3 mt-6">
        {currentStep > 0 && (
          <button
            onClick={handlePrev}
            className="flex-1 py-3 border border-gray-200 rounded-lg text-gray-600"
          >
            上一题
          </button>
        )}
        <button
          onClick={handleNext}
          disabled={loading}
          className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-medium disabled:opacity-50"
        >
          {loading ? "提交中..." : isLast ? "提交问卷" : "下一题"}
        </button>
      </div>
    </main>
  );
}
