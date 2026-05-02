import Link from "next/link";

export default function HomePage() {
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
          href="/login"
          className="block w-full py-3 bg-blue-600 text-white rounded-lg font-medium text-lg hover:bg-blue-700 transition"
        >
          开始战略体检
        </Link>
      </div>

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
