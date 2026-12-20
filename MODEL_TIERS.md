# Model quality tiers

Downshift recommends a cheaper model only if that model's tier for the **task type** meets the user's requirement:

| User requirement | Accepts tier |
|---|---|
| Must stay frontier | 1 (Frontier) |
| Good enough is fine | 1–2 (Frontier, Strong) |
| Cheapest that works | 1–3 (Frontier, Strong, Basic) |

Tier 4 (**Not recommended**) is never recommended, and is never used as a routing target. Every placement is in [`src/lib/engine/models.ts`](src/lib/engine/models.ts). Research snapshot taken **2026-12-21**.

**How to read the evidence.** The cut-offs are relative to the Dec-2026 field, not absolute.

- **Frontier:** in the top cluster of the primary source.
- **Strong:** clearly below the top cluster, well above the floor.
- **Basic:** the cheapest models that still clear the floor.
- **[I]:** inferred, with no direct number for this model on a source for this task. The reasoning is under *Judgment calls*.

**Main sources**

- **LMArena / arena.ai:**
  - Text: https://arena.ai/leaderboard/text (2026-12-17)
  - Instruction-Following: https://arena.ai/leaderboard/text/instruction-following
  - WebDev: https://arena.ai/leaderboard/webdev
  - Agent Arena: https://arena.ai/leaderboard/agent (2026-12-18)
- **Artificial Analysis (AA):** https://artificialanalysis.ai/leaderboards/models, plus per-model pages `https://artificialanalysis.ai/models/<slug>`, for:
  - the Intelligence Index;
  - Terminal-Bench 4.1;
  - FrontierCode-AA 2.0;
  - AutomationBench-AA;
  - AA-LCR (long context);
  - AA-Omniscience.
- **Vectara Hallucination Leaderboard:** https://github.com/vectara/hallucination-leaderboard (2026-11-30)

---

## Chat

Primary source: arena.ai Text (score and rank). Cross-check: AA Intelligence Index.

| Model | Tier | Evidence |
|---|---|---|
| GPT-6.3 Astra | Frontier | Arena 1550 (#1) |
| Gemini 4 Carbon | Frontier | Arena 1527 (#2) |
| Gemini 4 Neon | Frontier | Arena 1514 (#4) |
| Claude Opus 5.5 | Frontier | Arena 1504 (#8) |
| Claude Fable 5.2 | Frontier [I] | Not in the Text snapshot. Anthropic positions it above Opus 5.5, and it is #1 on Agent Arena (1448) |
| Gemini Helium | Strong | Arena 1496 (#15) |
| Claude Sonnet 5.5 | Strong | Arena 1473 (#51) |
| GPT-6.2 Sol | Strong [I] | No Arena score shown; AA Index 54 |
| DeepSeek V4 Pro | Strong | Arena 1458 |
| GPT-6 Luna | Basic | Arena 1441 (#107) |
| Gemini 3.1 Flash-Lite | Basic | Arena English 1434 |
| Mistral Large 4 | Basic | Arena 1423 (#139) |
| Claude Haiku 5.5 | Basic | Arena 1422 (#140) |
| Mistral 5 Flash / 5 Nano | Basic [I] | AA Index 37 / 33 |
| DeepSeek V4.1 Flash | Basic [I] | AA Index 38; only the older V4-Flash is on Arena (1436) |
| GPT-OSS 120B | Not recommended | Arena 1352 (#230) |

## Classification / extraction

**Weakest evidence in this file.** No current public leaderboard ranks the Dec-2026 models on structured output: BFCL was last updated 2026-04-12, and AA IFBench has no scores for these models. The proxies used are:

- the arena.ai Instruction-Following board;
- the AA Index;
- how each provider positions the model.

| Model | Tier | Evidence |
|---|---|---|
| Gemini 4 Carbon / GPT-6.3 Astra / Claude Opus 5.5 / Gemini 4 Neon | Frontier | IF board 1534 / 1529 / 1512; Neon [I] from the AA Index |
| Claude Fable 5.2 | Frontier [I] | Same reasoning as Chat |
| Claude Sonnet 5.5, GPT-6.2 Sol, Gemini Helium | Strong [I] | Listed on the IF board without a score shown; AA Index 52 / 54 / 55 |
| DeepSeek V4.1 Flash | Strong [I] | AA Index 38; V4-Flash scores 1428 on the IF board |
| Mistral 5 Flash | Strong [I] | AA Index 37. Same score band as DeepSeek V4.1 Flash |
| Claude Haiku 5.5 | Basic | Anthropic positions it "for … classification, extraction, and routing" (https://platform.claude.com/docs/en/about-claude/models/overview); AA Index 34 |
| GPT-6 Luna | Basic | OpenAI calls it the "most efficient … for … high-volume workloads"; AA Index 24 |
| Mistral 5 Nano, Mistral Large 4, Gemini 3.1 Flash-Lite, DeepSeek V4 Pro | Basic | AA Index 33 / 24; Flash-Lite Arena English 1434; V4 Pro [I] |
| GPT-OSS 120B | Basic | AA IFBench 69.0%, τ²-Telecom 65.8% |

## Summarisation

Primary source: Vectara hallucination rate (lower is better). Second source: AA-LCR, which covers long documents.

| Model | Tier | Evidence |
|---|---|---|
| Claude Opus 5.5 | Frontier | Vectara 9.9%; AA-LCR 84.7% |
| GPT-6.3 Astra | Frontier [I] | `gpt-6-astra` 8.7% on Vectara; 6.3 not listed |
| Claude Fable 5.2 | Frontier [I] | Same reasoning as Chat |
| Gemini 4 Carbon / Neon / Helium | Strong [I] | Only `gemini-4-argon` (12.1%) is on Vectara |
| GPT-6.2 Sol | Strong [I] | `gpt-6-sol` 6.5% on Vectara |
| Claude Sonnet 5.5 | Strong | AA-LCR 82.7% |
| Claude Haiku 5.5 / GPT-6 Luna | Basic | AA-LCR 82.7% / 83.3% |
| DeepSeek V4.1 Flash / V4 Pro | Basic | Vectara 4.2% / 8.6% |
| Gemini 3.1 Flash-Lite | Basic | Vectara 8.2% |
| Mistral 5 Flash / Nano / Large 4 | Basic [I] | Not on Vectara or AA-LCR; AA Index only |
| GPT-OSS 120B | Not recommended | Vectara 14.2%; AA-LCR 52.0% |

## Code generation

Primary source: Terminal-Bench 4.1 and FrontierCode-AA 2.0. Second source: arena.ai WebDev. SWE-bench Verified is **not used**: scores have saturated at 95–97% and are self-reported, and Vals.ai no longer runs it.

| Model | Tier | Terminal-Bench 4.1 / FrontierCode / WebDev |
|---|---|---|
| GPT-6.3 Astra | Frontier | 63.6% / 48.1% / 1942 (#1) |
| Claude Opus 5.5 | Frontier | 59.1% / 46.9% / 1819 (#2) |
| Claude Sonnet 5.5 | Frontier | 65.2% / 41.9% / 1771 (#5) |
| Gemini 4 Neon / Carbon | Frontier | 65.2% / 44.4% / 1759 and 66.2% / 40.6% / 1757 |
| Claude Fable 5.2 | Frontier [I] | Same reasoning as Chat |
| GPT-6.2 Sol | Strong | 60.1% / 44.4% / 1755 |
| Gemini Helium | Strong | 61.6% / 40.2% / 1755 |
| DeepSeek V4.1 Flash | Strong | 53.0% / 28.4% / 1710 |
| Claude Haiku 5.5 | Basic | 33.3% / 34.9% |
| Mistral 5 Nano | Basic | 32.8% / — |
| GPT-6 Luna | Basic | 12.6% / 25.2% (snippets only) |
| DeepSeek V4 Pro | Basic | 14.1% / 17.1% |
| Mistral 5 Flash / Large 4 | Basic [I] | No coding scores; AA Index 37 / 24 |
| Gemini 3.1 Flash-Lite | Not recommended [I] | Gemini 3.5 Flash-Lite scores 1.0% / 6.0%; 3.1 is older |
| GPT-OSS 120B | Not recommended | 0.0% / 0.0% |

## RAG / Q&A

Primary source: AA-Omniscience non-hallucination rate (how often the model abstains instead of guessing), plus AA-LCR. Raw accuracy is weighted lower, because in RAG the answer comes from the retrieved context.

| Model | Tier | Accuracy / non-hallucination / AA-LCR |
|---|---|---|
| Gemini 4 Carbon | Frontier | 58.3% / 88.6% / — |
| Gemini 4 Neon | Frontier | 60.5% / 85.6% / — |
| Claude Opus 5.5 | Frontier | 65.5% / 49.7% / 84.7% |
| GPT-6.3 Astra | Frontier | 66.2% / 33.7% / — (top accuracy, weak at abstaining) |
| Claude Fable 5.2 | Frontier [I] | Same reasoning as Chat |
| Gemini Helium | Strong | 55.9% / 81.9% / — |
| GPT-6.2 Sol | Strong | 61.6% / 44.6% / — |
| Claude Sonnet 5.5 | Strong | 51.5% / 56.7% / 82.7% |
| Claude Haiku 5.5 | Basic | 34.7% / 65.8% / 82.7% |
| DeepSeek V4 Pro | Basic | 45.2% accuracy; AA-LCR 80.3%. Tiered conservatively, because AA defines its hallucination metric differently from the other rows |
| DeepSeek V4.1 Flash / GPT-6 Luna | Basic | 38.8% / 35.8% and 39.6% / 20.7%. Suitable only for strictly grounded RAG |
| Gemini 3.1 Flash-Lite | Basic [I] | Gemini 3.5 Flash-Lite: 26.5% / 73.3% / 76.0% |
| Mistral 5 Flash / Nano / Large 4 | Basic [I] | AA Index only |
| GPT-OSS 120B | Not recommended | 21.7% / 13.1% / 52.0% |

## Agentic / multi-step

Primary source: arena.ai Agent Arena (top 15 only). Second sources: AA AutomationBench and Terminal-Bench 4.1.

| Model | Tier | Agent Arena / AutomationBench / Terminal-Bench |
|---|---|---|
| Claude Fable 5.2 | Frontier | 1448 (#1) |
| GPT-6.3 Astra | Frontier | 1396 (#2) / 84.5% / 63.6% |
| Claude Opus 5.5 | Frontier | 1378 (#3) / 64.7% / 59.1% |
| Gemini 4 Neon | Frontier | 1342 (#4) / 89.3% / 65.2% |
| Gemini 4 Carbon | Frontier | 1314 (#5) / 77.5% / 66.2% |
| Claude Sonnet 5.5 | Strong | 1289 (#7) / 69.3% / 65.2% |
| Gemini Helium | Strong | 1285 (#9) / 85.2% / 61.6% |
| GPT-6.2 Sol | Strong | not in top 15 / 68.9% / 60.1% |
| DeepSeek V4.1 Flash | Strong | — / 75.8% / 53.0% |
| Mistral 5 Nano | Basic | — / 75.2% / 32.8% |
| Claude Haiku 5.5 / GPT-6 Luna | Basic | — / 45.9% / 33.3% and 12.6% |
| DeepSeek V4 Pro | Basic | — / 52.7% / 14.1% |
| Mistral 5 Flash / Large 4 | Basic [I] | No agentic scores |
| Gemini 3.1 Flash-Lite | Not recommended [I] | Gemini 3.5 Flash-Lite: 34.1% / 1.0% |
| GPT-OSS 120B | Not recommended | 0.0% / 0.0% |

---

## Judgment calls

1. **Classification is mostly inferred.** No public board compares Haiku 5.5, Luna, Mistral 5 Nano and Flash-Lite on structured output. Classification usually saturates at small-model quality, so all basic-tier models are allowed for "cheapest that works". Meterline's onboarding should replace these inferred placements with a ~200-example private eval per customer task.
2. **Reasoning effort matters as much as model choice.** AA scores most models at Max or xHigh effort, and scores fall sharply at lower effort (Haiku 5.5: Index 34 at Max, 17 at Low). Our tiers assume the model runs at its default or higher effort.
3. **Claude Fable 5.2** is placed Frontier everywhere. Agent Arena #1 is the only direct evidence; the other tasks are inferred from Anthropic positioning it above Opus 5.5.
4. **DeepSeek has no mid model.** The newer V4.1 Flash beats V4 Pro on most AA evals, so Flash gets the higher tier on code and agentic work despite being the "small" model.
5. **Groq open-weight models:**
   - GPT-OSS 120B is Basic only for classification. It scores 0% on Terminal-Bench 4.1 and AutomationBench.
   - GPT-OSS 20B and Qwen3.8 27B (preview) are **Not recommended everywhere**, because we found no current benchmark numbers. Without evidence, we don't recommend them.
   - Groq's Llama models are left out because their price is "Contact Sales".
6. **Cut-off for Frontier on chat:** ≥1500 Arena. #1 and #51 are about 77 Elo points apart, roughly a 61% head-to-head win rate, so for most chat traffic Strong is fine.
7. **Data caveat:** Benchmark pages were read in a research session on 2026-12-21. Every number above is reproducible from the listed URLs; re-check them before changing a tier.
