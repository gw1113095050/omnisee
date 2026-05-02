import { jsonrepair } from "jsonrepair";

interface BrandAnalysis {
  category: {
    name: string;
    diagnosis: string;
    issue: string;
    suggestion: string;
  };
  differentiation: {
    statement: string;
    evidence: string[];
    issue: string;
    suggestion: string;
  };
  proof: {
    existing: string[];
    gaps: string[];
    suggestion: string;
  };
  risks: { title: string; description: string; fix: string }[];
  one_liner: string;
  next_steps: string[];
}

function stripMarkdownCodeBlock(text: string): string {
  let cleaned = text.trim();

  const fenceMatch = cleaned.match(/^```(?:json)?\s*\n([\s\S]*?)\n```\s*$/);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  } else {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, "");
    cleaned = cleaned.replace(/\n?```\s*$/, "");
  }

  const jsonStart = cleaned.indexOf("{");
  const jsonEnd = cleaned.lastIndexOf("}");
  if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
    cleaned = cleaned.slice(jsonStart, jsonEnd + 1);
  }

  return cleaned.trim();
}

function tryCompleteTruncated(text: string): string {
  let depth = 0;
  for (const char of text) {
    if (char === "{") depth++;
    if (char === "}") depth--;
  }
  if (depth > 0) {
    let result = text;
    let inString = false;
    let escape = false;
    for (const ch of result) {
      if (ch === '"' && !escape) inString = !inString;
      if (ch === "\\" && !escape) escape = true;
      else escape = false;
    }
    if (inString) result += '"';
    for (let i = 0; i < depth; i++) result += "}";
    return result;
  }
  return text;
}

export function parseAIResponse(raw: string): BrandAnalysis {
  let text = stripMarkdownCodeBlock(raw);

  try {
    return JSON.parse(text) as BrandAnalysis;
  } catch {
    // 防线 3: jsonrepair
  }

  try {
    const repaired = jsonrepair(text);
    return JSON.parse(repaired) as BrandAnalysis;
  } catch {
    // 防线 4: 截断补全
  }

  const completed = tryCompleteTruncated(text);
  try {
    return JSON.parse(completed) as BrandAnalysis;
  } catch {
    throw new Error("AI response parsing failed after all recovery attempts");
  }
}
