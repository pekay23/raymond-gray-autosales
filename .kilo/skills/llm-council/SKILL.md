---
description: Convene a multi-model LLM council for code review, architecture decisions, and verification. Multiple LLMs independently review, anonymously peer-review each other, and a chairman synthesizes a verdict.
---

# LLM Council

A skill for multi-model consensus on code quality, security, architecture, and design decisions. Based on the Karpathy LLM Council pattern and the llm-council.dev framework.

## When to Use

- **Code review audits** — before merging PRs, shipping features, or deploying
- **Architecture decisions** — framework choices, database design, API patterns
- **Security reviews** — authentication, authorization, data handling, injection risks
- **Design system audits** — accessibility, consistency, performance, UX
- **Verification gates** — confirm implementation matches requirements

## Trigger Phrases

- "ask the council"
- "council review this"
- "council take on X"
- "what do the models say"
- "llm council"
- "multi-model review"

## Council Composition

The council uses **5 distinct personas** from different model families to maximize perspective diversity:

| Persona | Mandate | Forbidden Move |
|---------|---------|----------------|
| **Contrarian** | Find the strongest case against the current approach | Validating the plan |
| **First-Principles** | Decompose to fundamental truths; reject assumptions | Accepting assumptions without proof |
| **Security** | Hunt for vulnerabilities, injection, auth bypass, data leaks | Assuming "internal only" makes it safe |
| **Performance** | Identify N+1 queries, memory leaks, bundle bloat, layout thrashing | Optimizing without measuring |
| **UX/Accessibility** | Check WCAG, keyboard nav, focus management, color contrast | Prioritizing aesthetics over usability |

## Three-Stage Process

### Stage 1: Parallel Deliberation
Each persona receives the full context (code, diff, question) and produces an independent review. No persona sees another's output.

### Stage 2: Anonymous Peer Ranking
Each persona receives all Stage 1 responses **anonymized** (labeled "Response A", "Response B", etc.). They rank responses by accuracy, insight, and completeness. This prevents vendor/name bias.

### Stage 3: Chairman Synthesis
A designated chairman model (typically a reasoning model) receives:
- All Stage 1 responses with their rankings
- The aggregated Borda scores
- The original question/context

The chairman produces a **single structured verdict** with:
- **Verdict**: PASS / FAIL / UNCLEAR
- **Blocking Issues**: Must-fix items with severity (CRITICAL/HIGH/MEDIUM/LOW)
- **Recommendations**: Non-blocking improvements
- **Confidence**: Calibrated 0.0–1.0
- **Dissenting Opinions**: Any genuine disagreements preserved

## Output Format

```json
{
  "verdict": "PASS|FAIL|UNCLEAR",
  "confidence": 0.85,
  "blocking_issues": [
    {"severity": "CRITICAL", "title": "...", "evidence": "...", "fix": "..."}
  ],
  "recommendations": [
    {"area": "security|performance|accessibility|architecture", "description": "..."}
  ],
  "dissenting_opinions": [
    {"persona": "Security", "objection": "..."}
  ],
  "stage1_responses": { "Contrarian": "...", "First-Principles": "..." },
  "stage2_rankings": { "Response A": 1, "Response B": 2, ... },
  "cost_usd": 0.12,
  "latency_ms": 45000
}
```

## Usage in This Project

```bash
# Review a specific file or directory
/council review-app --scope frontend
/council review-app --scope backend
/council review-app --scope full

# Review a specific PR or diff
/council review-diff --base main --head feature/invoice-pdf

# Architecture decision
/council decide "Should we migrate from Next.js Pages to App Router for the invoice builder?"
```

## Skills to Load for Subagents

When delegating to council personas, each subagent should load relevant skills:
- **Security**: `code-quality-standards`, `fixing-accessibility`
- **Performance**: `fixing-motion-performance`, `code-quality-standards`
- **UX/Accessibility**: `baseline-ui`, `fixing-accessibility`, `source-command-web-design-guidelines`
- **Architecture**: `architect`, `principle-foundational-thinking`, `principle-model-the-domain`
- **Contrarian/First-Principles**: `interrogate`, `thermo-nuclear-review`

## Configuration

Create `.kilo/llm-council.yaml` for project-specific settings:

```yaml
models:
  contrarian: "anthropic/claude-3.5-sonnet"
  first-principles: "google/gemini-2.5-pro"
  security: "openai/gpt-4o"
  performance: "anthropic/claude-3.5-sonnet"
  ux: "openai/gpt-4o"
  chairman: "anthropic/claude-3.5-sonnet"

tiers:
  quick:    { models: 2,  timeout: 30s }
  balanced: { models: 3,  timeout: 60s }
  high:     { models: 5,  timeout: 90s }
  reasoning: { models: 5, timeout: 120s, chairman: "openai/o1" }

rubrics:
  code-review:     { accuracy: 30, completeness: 25, clarity: 20, conciseness: 15, relevance: 10 }
  security-review: { accuracy: 35, security: 30, testing: 15, clarity: 10, performance: 10 }
  architecture:    { correctness: 30, scalability: 25, maintainability: 20, simplicity: 15, risk: 10 }
```

## Implementation Notes

This skill is designed to work with:
- **MCP servers** (llm-council-core[mcp])
- **Direct CLI calls** (claude -p, codex exec, gemini -p)
- **OpenRouter/Requesty** for multi-provider access
- **Local Ollama** for self-hosted models

For Kilo/Claude Code, the skill spawns parallel `task` subagents for each persona, collects outputs, runs peer ranking, then synthesizes.