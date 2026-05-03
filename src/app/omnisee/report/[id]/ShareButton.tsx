"use client";

import { useState } from "react";

export default function ShareButton({ reportId }: { reportId: string }) {
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPoster, setShowPoster] = useState(false);

  async function handleShare() {
    if (shareUrl) {
      setShowPoster(!showPoster);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/${reportId}/share`, { method: "POST" });
      const data = await res.json();
      if (data.shareUrl) {
        setShareUrl(data.shareUrl);
        setShowPoster(true);
      }
    } catch {}
    setLoading(false);
  }

  function handleCopy() {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  }

  return (
    <div className="mb-8">
      <button
        onClick={handleShare}
        disabled={loading}
        className="w-full py-3 bg-green-600 text-white rounded-lg font-medium disabled:opacity-50 mb-3"
      >
        {loading ? "生成中..." : shareUrl ? "查看分享" : "分享报告"}
      </button>

      {showPoster && shareUrl && (
        <div className="border border-gray-200 rounded-xl p-4 space-y-3">
          <div className="flex gap-2">
            <input
              readOnly
              value={shareUrl}
              className="flex-1 text-xs p-2 border border-gray-200 rounded bg-gray-50"
            />
            <button
              onClick={handleCopy}
              className="px-4 py-2 bg-blue-600 text-white text-sm rounded whitespace-nowrap"
            >
              {copied ? "已复制" : "复制链接"}
            </button>
          </div>
          <a
            href={`/api/poster/${shareUrl.split("/").pop()}`}
            target="_blank"
            className="block w-full py-2 border border-gray-300 rounded-lg text-sm text-center text-gray-600 hover:bg-gray-50"
          >
            查看分享海报
          </a>
        </div>
      )}
    </div>
  );
}
