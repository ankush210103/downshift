import { Calculator } from "@/components/Calculator";

const FAQ = [
  {
    q: "Is my data stored?",
    a: "Your workload numbers are stored only when you create a report, so the share link works. We store the models, volumes and shares, never prompts. If you use the plain-English box, your description is sent to an AI provider (Google Gemini) to fill the form. We don't keep it, but on Google's free tier Google may use it to improve its products, so leave out anything confidential. Your email and company are stored only if you ask us to send the report, and they never appear on the public page.",
  },
  {
    q: "How accurate is this?",
    a: "The cost math is exact for the numbers you enter, at list prices we checked on each provider's official pricing page. The quality tiers come from public benchmarks (LMArena, Artificial Analysis, Vectara), which are a starting point, not a guarantee for your prompts. Test a recommendation on a sample of real traffic before switching.",
  },
  {
    q: "Do you use AI to calculate my savings?",
    a: "No. AI is only used to turn your plain-English description into form values, which you review and edit. Every cost and recommendation comes from deterministic code you can read on GitHub.",
  },
  {
    q: "Why would I trust a tool made by a company that sells LLM capacity?",
    a: "Because the math is open and the tool says so when you're already efficient. Meterline's discount is shown separately and never included in the headline savings.",
  },
  {
    q: "I don't know my token counts. What do I enter?",
    a: "Describe your workload in a sentence and we'll estimate them, marking every guess. Or check your provider's usage dashboard: total tokens divided by requests gives you the averages.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <section className="max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Stop overpaying for your LLM API.</h1>
        <p className="mt-4 text-lg text-muted">
          See which cheaper model does your job just as well, plus the caching, batch and routing savings you&apos;re
          missing. Free, no login, about 60 seconds.
        </p>
      </section>

      <div className="mt-10">
        <Calculator />
      </div>

      <section aria-labelledby="faq-h" className="mt-16 max-w-3xl">
        <h2 id="faq-h" className="text-2xl font-bold tracking-tight">
          Questions
        </h2>
        <div className="mt-4 divide-y divide-border rounded-xl border border-border bg-surface">
          {FAQ.map((f) => (
            <details key={f.q} className="p-4">
              <summary className="cursor-pointer font-medium">{f.q}</summary>
              <p className="mt-2 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
