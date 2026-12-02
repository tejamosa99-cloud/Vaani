import { t } from "../i18n.js";

/** "Show AI reasoning": what the AI answered, what the code-side rules changed, and the final order. */
export default function AiReasoning({ result, lang = "en" }) {
  if (!result?.order) return null;
  const view = {
    ai: result.source === "mock" ? "mock mode (fixed answers)" : result.source,
    ...(result.scan ? { scan_json: result.modelOrder, code_decision: { ...result.scan, choices: result.scan.choices?.map((c) => ({ id: c.product.id, name: c.product.name, strength: c.strength, her_medicine: c.mine })) } } : { ai_answer: result.modelOrder }),
    code_checks: result.checks?.length ? result.checks : ["No changes: the AI answer passed every rule."],
    final_order: result.order,
  };
  return (
    <details className="vaani-reasoning">
      <summary>{t("ui.showAiReasoning", lang)}</summary>
      <pre>{JSON.stringify(view, null, 2)}</pre>
    </details>
  );
}
