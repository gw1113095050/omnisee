"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [devCode, setDevCode] = useState("");

  async function sendCode() {
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      setError("请输入有效的手机号");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (data.devCode) setDevCode(data.devCode);
      setStep("code");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "发送失败");
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode() {
    if (!code) {
      setError("请输入验证码");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      localStorage.setItem("omnisee_token", "session");
      router.push("/omnisee/upload");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "验证失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-lg mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold mb-8 text-center">登录</h1>

      {step === "phone" ? (
        <>
          <label className="block text-sm font-medium text-gray-600 mb-2">
            手机号
          </label>
          <input
            type="tel"
            className="w-full p-3 border border-gray-200 rounded-lg text-base focus:outline-none focus:border-blue-500"
            placeholder="请输入手机号"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={11}
            autoFocus
          />
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
          <button
            onClick={sendCode}
            disabled={loading}
            className="w-full mt-6 py-3 bg-blue-600 text-white rounded-lg font-medium disabled:opacity-50"
          >
            {loading ? "发送中..." : "获取验证码"}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-gray-400 mb-6 text-center">
            验证码已发送至 {phone}
          </p>
          {devCode && (
            <p className="text-xs text-gray-400 text-center mb-4 bg-gray-50 py-2 rounded">
              开发模式验证码：<span className="font-bold text-blue-600">{devCode}</span>
            </p>
          )}
          <input
            type="text"
            className="w-full p-3 border border-gray-200 rounded-lg text-base text-center tracking-widest text-2xl focus:outline-none focus:border-blue-500"
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            maxLength={6}
            autoFocus
          />
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
          <button
            onClick={verifyCode}
            disabled={loading || code.length < 4}
            className="w-full mt-6 py-3 bg-blue-600 text-white rounded-lg font-medium disabled:opacity-50"
          >
            {loading ? "验证中..." : "登录"}
          </button>
          <button
            onClick={() => setStep("phone")}
            className="w-full mt-3 py-2 text-gray-500 text-sm"
          >
            更换手机号
          </button>
        </>
      )}
    </main>
  );
}
