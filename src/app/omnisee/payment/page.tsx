"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";

export default function PaymentPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const reportId = searchParams.get("reportId");
  const [status, setStatus] = useState<"pending" | "paying" | "paid" | "processing" | "done">("pending");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const createOrder = useCallback(async () => {
    if (!reportId) return;
    try {
      const res = await fetch("/api/order/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, productSku: "strategy_check_99" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOrderId(data.orderId);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "创建订单失败");
    }
  }, [reportId]);

  useEffect(() => {
    createOrder();
  }, [createOrder]);

  async function handlePay() {
    if (!orderId) return;
    setStatus("paying");
    setError("");

    try {
      const res = await fetch(`/api/order/${orderId}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setStatus("paid");
      triggerAnalysis();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "支付失败");
      setStatus("pending");
    }
  }

  async function triggerAnalysis() {
    if (!reportId) return;
    setStatus("processing");

    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      pollStatus(reportId);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "分析启动失败");
    }
  }

  function pollStatus(rid: string) {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/reports/${rid}/status`);
        const data = await res.json();
        if (data.status === "done") {
          clearInterval(interval);
          setStatus("done");
          router.push(`/omnisee/report/${rid}`);
        } else if (data.status === "failed") {
          clearInterval(interval);
          setError("AI 分析失败，请重试");
          setStatus("pending");
        }
      } catch {
        // Continue polling
      }
    }, 3000);
  }

  return (
    <main className="max-w-lg mx-auto px-4 py-16 text-center">
      <h1 className="text-2xl font-bold mb-2">确认支付</h1>
      <p className="text-gray-500 mb-8">战略体检报告</p>

      <div className="bg-gray-50 rounded-xl p-8 mb-8">
        <p className="text-sm text-gray-400 mb-2">支付金额</p>
        <p className="text-5xl font-bold text-blue-600 mb-1">¥99</p>
        <p className="text-xs text-gray-400">品牌三问 AI 分析报告</p>
      </div>

      {status === "processing" && (
        <div className="mb-6 animate-pulse">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-500">AI 正在分析你的品牌...</p>
          <p className="text-xs text-gray-400 mt-1">预计需要 1-2 分钟</p>
        </div>
      )}

      {error && (
        <p className="text-red-500 text-sm mb-4">{error}</p>
      )}

      {status === "pending" && (
        <button
          onClick={handlePay}
          disabled={!orderId}
          className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium text-lg disabled:opacity-50"
        >
          立即支付 ¥99
        </button>
      )}

      {status === "paying" && (
        <p className="text-gray-400">支付处理中...</p>
      )}
    </main>
  );
}
