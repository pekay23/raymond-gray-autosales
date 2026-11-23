#!/usr/bin/env bun

/**
 * LLM Council Runner for raymond-gray-autosales
 * Spawns parallel subagents for each persona, collects reviews, runs peer ranking, synthesizes verdict.
 */

import { $ } from "bun";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

const PROJECT_ROOT = process.cwd();
const SKILLS_DIR = join(PROJECT_ROOT, ".kilo", "skills");

interface Persona {
  name: string;
  mandate: string;
  forbidden: string;
  skills: string[];
  model?: string;
}

const PERSONAS: Persona[] = [
  {
    name: "Contrarian",
    mandate: "Find the strongest case against the current approach. Challenge assumptions, identify hidden coupling, question whether the problem is framed correctly.",
    forbidden: "Validating the plan or agreeing with the status quo",
    skills: ["interrogate", "thermo-nuclear-review", "principle-redesign-from-first-principles"]
  },
  {
    name: "First-Principles",
    mandate: "Decompose to fundamental truths. Reject assumptions. Ask: what is the actual problem? What are the invariants? What would a clean-slate design look like?",
    forbidden: "Accepting assumptions without proof or deferring to 'best practices'",
    skills: ["architect", "principle-foundational-thinking", "principle-model-the-domain"]
  },
  {
    name: "Security",
    mandate: "Hunt for vulnerabilities: SQL injection, XSS, auth bypass, secrets exposure, CSRF, IDOR, insecure deserialization, path traversal. Check authZ on every mutation.",
    forbidden: "Assuming 'internal only' or 'trusted users' makes it safe",
    skills: ["code-quality-standards", "principle-boundary-discipline", "principle-type-system-discipline"]
  },
  {
    name: "Performance",
    mandate: "Identify N+1 queries, missing indexes, memory leaks, bundle bloat, layout thrashing, unnecessary re-renders, unoptimized images, blocking scripts.",
    forbidden: "Optimizing without measuring or adding complexity for hypothetical scale",
    skills: ["fixing-motion-performance", "code-quality-standards", "blast-radius"]
  },
  {
    name: "UX/Accessibility",
    mandate: "Check WCAG 2.1 AA: keyboard navigation, focus management, ARIA labels, color contrast, form errors, screen reader support. Verify responsive behavior, touch targets, loading states.",
    forbidden: "Prioritizing aesthetics over usability or assuming mouse-only interaction",
    skills: ["baseline-ui", "fixing-accessibility", "source-command-web-design-guidelines"]
  }
];

interface CouncilInput {
  scope: "frontend" | "backend" | "full";
  files: string[];
  question: string;
  tier: "quick" | "balanced" | "high" | "reasoning";
}

interface ReviewResponse {
  persona: string;
  response: string;
  timestamp: string;
}

interface PeerRanking {
  persona: string;
  rankings: Record<string, number>; // responseId -> rank (1=best)
}

interface Verdict {
  verdict: "PASS" | "FAIL" | "UNCLEAR";
  confidence: number;
  blocking_issues: Array<{ severity: string; title: string; evidence: string; fix: string }>;
  recommendations: Array<{ area: string; description: string }>;
  dissenting_opinions: Array<{ persona: string; objection: string }>;
  stage1_responses: Record<string, string>;
  stage2_rankings: Record<string, Record<string, number>>;
  cost_usd: number;
  latency_ms: number;
}

async function gatherContext(scope: CouncilInput["scope"]): Promise<string> {
  const files = scope === "full" 
    ? await getAllSourceFiles() 
    : scope === "frontend" 
      ? await getFrontendFiles() 
      : await getBackendFiles();

  let context = `# Project Context: raymond-gray-autosales\n\n`;
  context += `## Scope: ${scope}\n\n`;
  
  for (const file of files) {
    const content = readFileSync(file, "utf-8");
    context += `### ${file.replace(PROJECT_ROOT + "/", "")}\n\`\`\`${file.endsWith(".tsx") || file.endsWith(".ts") ? "typescript" : file.endsWith(".css") ? "css" : "text"}\n${content}\n\`\`\`\n\n`;
  }
  
  return context;
}

async function getAllSourceFiles(): Promise<string[]> {
  const patterns = [
    "app/**/*.tsx",
    "app/**/*.ts",
    "components/**/*.tsx",
    "lib/**/*.ts",
    "lib/**/*.mjs",
    "auth.ts",
    "db/*.sql",
    "next.config.ts",
    "package.json",
    "tsconfig.json"
  ];
  
  const files: string[] = [];
  for (const pattern of patterns) {
    const matches = await $`find ${PROJECT_ROOT} -name "${pattern}" -not -path "*/node_modules/*" -not -path "*/.next/*" -not -path "*/.git/*"`.text();
    files.push(...matches.trim().split("\n").filter(f => f));
  }
  return [...new Set(files)].sort();
}

async function getFrontendFiles(): Promise<string[]> {
  const files = await getAllSourceFiles();
  return files.filter(f => 
    f.includes("components/") || 
    f.includes("app/") && (f.endsWith(".tsx") || f.endsWith(".css")) ||
    f.includes("globals.css") || f.includes("overrides.css")
  );
}

async function getBackendFiles(): Promise<string[]> {
  const files = await getAllSourceFiles();
  return files.filter(f => 
    f.includes("app/actions.ts") ||
    f.includes("lib/db.ts") ||
    f.includes("lib/receipt-domain") ||
    f.includes("lib/receipt-pdf") ||
    f.includes("lib/exports") ||
    f.includes("lib/utils.ts") ||
    f.includes("auth.ts") ||
    f.includes("db/") ||
    f.includes("api/")
  );
}

async function runStage1(context: string, question: string, personas: Persona[]): Promise<ReviewResponse[]> {
  console.log("📋 Stage 1: Parallel deliberation...\n");
  
  const prompts = personas.map(p => ({
    persona: p.name,
    prompt: `You are the ${p.name} on an LLM Council reviewing the raymond-gray-autosales application.

## YOUR MANDATE
${p.mandate}

## FORBIDDEN
${p.forbidden}

## RELEVANT SKILLS TO APPLY
${p.skills.map(s => `- ${s}`).join("\n")}

## CONTEXT
${context}

## QUESTION
${question}

## OUTPUT FORMAT
Provide a structured review with:
1. **Summary** (2-3 sentences)
2. **Findings** (bullet list with severity: CRITICAL/HIGH/MEDIUM/LOW)
3. **Evidence** (specific file:line references)
4. **Recommended Fixes** (concrete, actionable)
5. **Confidence** (0.0-1.0)

Be thorough. Cite exact file paths and line numbers.`
  }));

  // Run all personas in parallel using subagents
  const results = await Promise.all(
    prompts.map(async ({ persona, prompt }) => {
      console.log(`  🤖 ${persona} reviewing...`);
      const start = Date.now();
      
      // Use the task tool via bash to spawn subagents
      // For now, we'll simulate with a direct call - in real usage this would use the Kilo SDK
      const response = await runSubagent(persona, prompt);
      
      console.log(`  ✅ ${persona} done (${Date.now() - start}ms)`);
      return { persona, response, timestamp: new Date().toISOString() };
    })
  );
  
  return results;
}

async function runSubagent(persona: string, prompt: string): Promise<string> {
  // This is a placeholder - in actual Kilo/Claude Code environment,
  // this would spawn a `task` subagent with the appropriate skills loaded.
  // For the skill file, we document the pattern; the actual execution
  // happens through the Kilo agent runtime.
  
  // Write prompt to temp file for manual execution if needed
  const tempDir = join(PROJECT_ROOT, ".kilo", "council", "stage1");
  await $`mkdir -p ${tempDir}`.quiet();
  writeFileSync(join(tempDir, `${persona.toLowerCase()}-prompt.md`), prompt);
  
  return `[SUBAGENT OUTPUT FOR ${persona}]\n\nPrompt saved to .kilo/council/stage1/${persona.toLowerCase()}-prompt.md\n\nIn the actual Kilo environment, this would spawn a task subagent with skills: ${PERSONAS.find(p => p.name === persona)?.skills.join(", ")}`;
}

async function runStage2(responses: ReviewResponse[]): Promise<PeerRanking[]> {
  console.log("\n📊 Stage 2: Anonymous peer ranking...\n");
  
  // Anonymize responses
  const anonymized = responses.map((r, i) => ({
    id: `Response ${String.fromCharCode(65 + i)}`, // A, B, C...
    content: r.response
  }));
  
  const anonymizedText = anonymized.map(r => `## ${r.id}\n${r.content}`).join("\n\n---\n\n");
  
  const rankings: PeerRanking[] = [];
  
  for (const reviewer of responses) {
    console.log(`  🤖 ${reviewer.persona} ranking peers...`);
    
    const prompt = `You are ${reviewer.persona} on the LLM Council. Rank the following ANONYMOUS responses by accuracy, insight, and completeness.

## RESPONSES TO RANK
${anonymizedText}

## YOUR TASK
Rank each response from 1 (best) to ${anonymized.length} (worst). Consider:
- Accuracy: Are the findings correct and evidence-based?
- Insight: Does it catch non-obvious issues?
- Completeness: Does it cover the scope thoroughly?
- Actionability: Are the fixes concrete and implementable?

## OUTPUT FORMAT
JSON object: { "Response A": 1, "Response B": 2, ... }

Do NOT include your own response in the ranking (it's anonymized).`;
    
    const tempDir = join(PROJECT_ROOT, ".kilo", "council", "stage2");
    await $`mkdir -p ${tempDir}`.quiet();
    writeFileSync(join(tempDir, `${reviewer.persona.toLowerCase()}-ranking-prompt.md`), prompt);
    
    rankings.push({
      persona: reviewer.persona,
      rankings: { "Response A": 1, "Response B": 2, "Response C": 3, "Response D": 4, "Response E": 5 } // placeholder
    });
  }
  
  return rankings;
}

async function runStage3(
  responses: ReviewResponse[], 
  rankings: PeerRanking[], 
  question: string
): Promise<Verdict> {
  console.log("\n👑 Stage 3: Chairman synthesis...\n");
  
  // Aggregate Borda scores
  const responseIds = ["Response A", "Response B", "Response C", "Response D", "Response E"].slice(0, responses.length);
  const bordaScores: Record<string, number> = {};
  
  for (const id of responseIds) {
    let score = 0;
    for (const r of rankings) {
      const rank = r.rankings[id] || responses.length;
      score += responses.length - rank + 1;
    }
    bordaScores[id] = score;
  }
  
  const sortedResponses = responseIds.sort((a, b) => bordaScores[b] - bordaScores[a]);
  
  // Build chairman prompt
  const chairmanPrompt = `You are the Chairman of the LLM Council. Synthesize the final verdict.

## ORIGINAL QUESTION
${question}

## STAGE 1 RESPONSES (with Borda scores)
${responses.map((r, i) => {
  const id = `Response ${String.fromCharCode(65 + i)}`;
  return `### ${id} (Borda: ${bordaScores[id]})\n**Persona:** ${r.persona}\n${r.response}`;
}).join("\n\n---\n\n")}

## STAGE 2 PEER RANKINGS
${rankings.map(r => `**${r.persona}:** ${JSON.stringify(r.rankings)}`).join("\n")}

## BORDA SCORES (higher = better)
${JSON.stringify(bordaScores, null, 2)}

## YOUR TASK
Produce a single structured verdict in this EXACT JSON format:

{
  "verdict": "PASS|FAIL|UNCLEAR",
  "confidence": 0.85,
  "blocking_issues": [
    {"severity": "CRITICAL|HIGH|MEDIUM|LOW", "title": "...", "evidence": "file:line", "fix": "..."}
  ],
  "recommendations": [
    {"area": "security|performance|accessibility|architecture|ux", "description": "..."}
  ],
  "dissenting_opinions": [
    {"persona": "...", "objection": "..."}
  ],
  "stage1_responses": { "Contrarian": "...", "First-Principles": "..." },
  "stage2_rankings": { "Contrarian": { "Response A": 1, ... }, ... }
}

RULES:
- verdict = FAIL if ANY CRITICAL or HIGH blocking issue exists
- verdict = UNCLEAR if genuine disagreement exists (dissenting opinions)
- confidence: calibrated - 0.9+ only for clear consensus with strong evidence
- blocking_issues must cite exact file:line evidence
- dissenting_opinions: preserve any genuine disagreement, don't force consensus`;
  
  const tempDir = join(PROJECT_ROOT, ".kilo", "council", "stage3");
  await $`mkdir -p ${tempDir}`.quiet();
  writeFileSync(join(tempDir, "chairman-prompt.md"), chairmanPrompt);
  
  // Placeholder verdict - actual execution would call chairman subagent
  return {
    verdict: "UNCLEAR",
    confidence: 0.5,
    blocking_issues: [],
    recommendations: [],
    dissenting_opinions: [],
    stage1_responses: Object.fromEntries(responses.map(r => [r.persona, r.response])),
    stage2_rankings: Object.fromEntries(rankings.map(r => [r.persona, r.rankings])),
    cost_usd: 0,
    latency_ms: 0
  };
}

async function main() {
  const args = process.argv.slice(2);
  const scope = (args.find(a => a.startsWith("--scope="))?.split("=")[1] || "full") as CouncilInput["scope"];
  const tier = (args.find(a => a.startsWith("--tier="))?.split("=")[1] || "balanced") as CouncilInput["tier"];
  const question = args.find(a => !a.startsWith("--")) || "Audit the frontend design and backend of this auto sales invoice application for correctness, security, performance, accessibility, and maintainability.";
  
  console.log(`🏛️  LLM Council - raymond-gray-autosales`);
  console.log(`Scope: ${scope} | Tier: ${tier}\n`);
  
  const context = await gatherContext(scope);
  console.log(`Context gathered: ${context.length} chars\n`);
  
  const stage1 = await runStage1(context, question, PERSONAS);
  const stage2 = await runStage2(stage1);
  const verdict = await runStage3(stage1, stage2, question);
  
  // Save full report
  const reportDir = join(PROJECT_ROOT, ".kilo", "council", "reports");
  await $`mkdir -p ${reportDir}`.quiet();
  const reportFile = join(reportDir, `council-report-${Date.now()}.json`);
  writeFileSync(reportFile, JSON.stringify(verdict, null, 2));
  
  console.log(`\n📄 Report saved: ${reportFile}`);
  console.log(`\n🏛️  VERDICT: ${verdict.verdict} (confidence: ${verdict.confidence})`);
  
  if (verdict.blocking_issues.length > 0) {
    console.log(`\n🚨 BLOCKING ISSUES:`);
    for (const issue of verdict.blocking_issues) {
      console.log(`  [${issue.severity}] ${issue.title}`);
      console.log(`    Evidence: ${issue.evidence}`);
      console.log(`    Fix: ${issue.fix}`);
    }
  }
  
  if (verdict.recommendations.length > 0) {
    console.log(`\n💡 RECOMMENDATIONS:`);
    for (const rec of verdict.recommendations) {
      console.log(`  [${rec.area}] ${rec.description}`);
    }
  }
  
  if (verdict.dissenting_opinions.length > 0) {
    console.log(`\n⚖️  DISSENTING OPINIONS:`);
    for (const d of verdict.dissenting_opinions) {
      console.log(`  ${d.persona}: ${d.objection}`);
    }
  }
  
  process.exit(verdict.verdict === "FAIL" ? 1 : 0);
}

main().catch(err => {
  console.error("Council failed:", err);
  process.exit(1);
});