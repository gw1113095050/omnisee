import { describe, it, expect } from "vitest";
import { parseAIResponse } from "../ai-parser";

const VALID_JSON = JSON.stringify({
  category: { name: "测试品类", diagnosis: "测试诊断", issue: "无", suggestion: "测试建议" },
  differentiation: { statement: "测试定位", evidence: ["证据1"], issue: "无", suggestion: "测试建议" },
  proof: { existing: ["信任状1"], gaps: ["缺口1"], suggestion: "补充建议" },
  risks: [{ title: "风险", description: "描述", fix: "修复" }],
  one_liner: "一句话",
  next_steps: ["步骤1", "步骤2"],
});

describe("parseAIResponse", () => {
  it("parses clean JSON", () => {
    const result = parseAIResponse(VALID_JSON);
    expect(result.category.name).toBe("测试品类");
    expect(result.one_liner).toBe("一句话");
    expect(result.next_steps).toHaveLength(2);
  });

  it("handles markdown code block wrapping", () => {
    const wrapped = "```json\n" + VALID_JSON + "\n```";
    const result = parseAIResponse(wrapped);
    expect(result.category.name).toBe("测试品类");
  });

  it("handles text before and after JSON", () => {
    const messy = "这是分析结果：\n" + VALID_JSON + "\n以上是品牌分析。";
    const result = parseAIResponse(messy);
    expect(result.category.name).toBe("测试品类");
  });

  it("handles truncated JSON by completing braces", () => {
    const truncated = VALID_JSON.slice(0, -20);
    const result = parseAIResponse(truncated);
    expect(result.category.name).toBe("测试品类");
  });

  it("returns result even from malformed but repairable input", () => {
    const result = parseAIResponse('{"a":1');
    expect(result).toBeDefined();
  });
});
