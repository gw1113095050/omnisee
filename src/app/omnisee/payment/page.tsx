"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";

declare global {
  interface Window {
    wx?: {
      chooseWXPay: (params: Record<string, string>) => void;
    };
  }
}

export default function PaymentPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const reportId = searchParams.get("reportId");
  const [status, setStatus] = useState<"pending" | "paying" | "processing" | "done">("pending");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [payParams, setPayParams] = useState<Record<string, string> | null>(null);
  const [payType, setPayType] = useState<"simulated" | "wechat">("simulated");
  const [error, setError] = useState("");

  const createOrder = useCallback(async () => {
    if (!reportId) return;
    try {
      // Get openid from URL (WeChat OAuth redirect)
      const openid = searchParams.get("openid") || undefined;

      const res = await fetch("/api/order/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, productSku: "strategy_check_99", openid }),
      });
      const data = await res.json();

      let oid = data.orderId;
      if (!res.ok) {
        if (res.status === 409 && data.orderId) {
          oid = data.orderId;
        } else {
          throw new Error(data.error);
        }
      }
      setOrderId(oid);
      if (data.payType) setPayType(data.payType);
      if (data.payParams) setPayParams(data.payParams);

      const statusRes = await fetch(`/api/order/${oid}/status`);
      const statusData = await statusRes.json();

      if (statusData.status === "paid") {
        const reportRes = await fetch(`/api/reports/${reportId}/status`);
        const reportData = await reportRes.json();
        if (reportData.status === "done") {
          router.push(`/omnisee/report/${reportId}`);
        } else if (reportData.status === "processing") {
          setStatus("processing");
          pollStatus(reportId);
        } else if (reportData.status === "failed") {
          setError("上次分析失败，请重试");
        } else {
          triggerAnalysis();
        }
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "创建订单失败");
    }
  }, [reportId]);

  useEffect(() => {
    createOrder();
  }, [createOrder]);

  async function handlePay() {
    if (!orderId) return;
    setError("");

    if (payType === "wechat" && payParams && window.wx) {
      setStatus("paying");
      window.wx.chooseWXPay({
        ...payParams,
        success() {
          setStatus("processing");
          confirmPay();
        },
        fail() {
          setError("支付取消或失败");
          setStatus("pending");
        },
      });
      return;
    }

    // Simulated payment
    setStatus("paying");
    try {
      const res = await fetch(`/api/order/${orderId}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) { triggerAnalysis(); return; }
        throw new Error(data.error);
      }
      triggerAnalysis();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "支付失败");
      setStatus("pending");
    }
  }

  async function confirmPay() {
    if (!orderId) return;
    try {
      await fetch(`/api/order/${orderId}/notify`, { method: "POST", headers: { "Content-Type": "application/json" } });
    } catch {}
    triggerAnalysis();
  }

  async function handleRetry() {
    setError("");
    setStatus("processing");
    if (!reportId) return;
    try {
      await fetch(`/api/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "draft" }),
      });
    } catch {}
    triggerAnalysis();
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
      if (!res.ok) {
        if (res.status === 409) { pollStatus(reportId); return; }
        throw new Error(data.error);
      }
      pollStatus(reportId);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "分析启动失败");
      setStatus("pending");
    }
  }

  function pollStatus(rid: string) {
    Notification.requestPermission();
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/reports/${rid}/status`);
        const data = await res.json();
        if (data.status === "done") {
          clearInterval(interval);
          setStatus("done");
          new Notification("报告已生成", { body: "点击查看你的品牌战略体检报告", icon: "/favicon.ico" });
          router.push(`/omnisee/report/${rid}`);
        } else if (data.status === "failed") {
          clearInterval(interval);
          setError("AI 分析失败，请重试");
          setStatus("pending");
        }
      } catch {}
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
        {payType === "simulated" && (
          <p className="text-xs text-orange-500 mt-2">模拟支付模式</p>
        )}
      </div>

      {status === "processing" && (
        <div className="mb-6 animate-pulse">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-500">AI 正在分析你的品牌...</p>
          <p className="text-xs text-gray-400 mt-1">预计需要 1-2 分钟</p>
        </div>
      )}

      {error && (
        <div className="mb-4">
          <p className="text-red-500 text-sm mb-3">{error}</p>
          {error.includes("失败") && (
            <button onClick={handleRetry} className="w-full py-3 border border-blue-600 text-blue-600 rounded-lg font-medium">
              重新分析
            </button>
          )}
        </div>
      )}

      {status === "pending" && (
        <button onClick={handlePay} disabled={!orderId} className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium text-lg disabled:opacity-50">
          立即支付 ¥99
        </button>
      )}

      {status === "paying" && (
        <p className="text-gray-400">支付处理中...</p>
      )}
    </main>
  );
}
