# Customer conversations

Conversation 1 — DevOps Engineer / Cloud Infrastructure Engineer
- Role: DevOps Engineer
- Company stage: Mid-sized technology company (100–250 employees)
- Approx. monthly LLM spend: $2,000–$6,000
- Date and format: 2026-12-21, 20-minute online discussion
Direct quotes
"We monitor infrastructure costs regularly, but LLM API spending is different because it depends heavily on how applications use tokens."

"We use caching wherever we have repeated requests, but we still need better visibility into which services are generating unnecessary API calls."

"Before moving to a cheaper model, I would want to check its latency, availability and failure rate under real application traffic."

Conversation insights:

The engineer manages cloud infrastructure and deployment pipelines for applications that integrate multiple LLM APIs. Their main responsibility is maintaining application reliability while controlling infrastructure expenses.

They use monitoring dashboards to track API consumption, but identifying the exact service responsible for unexpected spending can be challenging. Prompt caching is useful for repeated instructions, while batch processing is suitable for non-urgent workloads.

Before switching models, they would want performance benchmarks, availability information and monitoring during deployment.

Most surprising thing they said:

Even when the API cost decreases, additional latency and infrastructure overhead can make the overall application more expensive to operate.

What it changed in the product:
- Include latency and availability comparisons.
- Add service-level API cost tracking.
- Provide monitoring for model failures and retries.
- Show total operational cost instead of API cost alone.



Conversation 2 — Data Scientist / Applied AI Engineer
- Role: Data Scientist / Applied AI Engineer
- Company stage: AI-focused startup (20–50 employees)
- Approx. monthly LLM spend: $1,000–$4,000
- Date and format: 2026-12-21, 20-minute technical discussion
Direct quotes
"We don't select models based only on their pricing. We evaluate how accurately they perform on our actual business data."

"For some tasks, smaller models perform almost as well as larger models, especially when the task is clearly defined."

"I would like to see evaluation results across different categories because an average score can hide important failures."

Conversation insights:

The engineer works on AI-powered data analysis, document classification and information extraction applications. They experiment with different LLMs and evaluate them using internal datasets.

Their team uses larger models for complex reasoning and smaller models for repetitive tasks. Prompt caching is useful for repeated instructions, and batch processing helps with offline evaluation and large document-processing workloads.

One major challenge is that an alternative model might perform well overall but fail on specific categories of business data.

They would want Downshift to provide detailed evaluation reports rather than relying on a single quality score.

Most surprising thing they said:

An overall accuracy score can be misleading because a model might perform well on common cases while failing on a small but important category.

What it changed in the product:
- Add category-wise model evaluation.
- Support custom evaluation datasets.
- Display failure examples and error distributions.
- Allow different quality thresholds for different tasks.


Conversation 3 — Founder of an AI Automation Agency
- Role: Founder / AI Automation Consultant
- Company stage: Small agency (5–15 employees)
- Approx. monthly LLM spend: $500–$2,000
- Date and format: 2026-12-21, 15-minute online discussion
Direct quotes
"We work with different clients, and each client has different requirements. Sometimes we need a powerful model, while other times a cheaper model is completely sufficient."

"The biggest challenge is keeping track of spending across different client projects because API usage is distributed across multiple applications."

"I would be interested in switching models if I could demonstrate the savings to my clients without compromising the quality of their automation workflows."

Conversation insights:

The founder develops AI-powered automation solutions, including customer support assistants, lead qualification systems and document-processing workflows.

They use multiple LLM providers depending on project requirements and client budgets. One challenge is managing API spending across different client accounts and understanding which workflows consume the most tokens.

Caching is useful for applications with repeated instructions, while batch processing is used for background document processing and scheduled tasks.

The founder would like Downshift to provide client-level spending reports and clear recommendations about which models could reduce costs.

Most surprising thing they said:

Cost optimization is also a business requirement because clients expect transparent reporting about how much their AI automation systems cost to operate.

What it changed in the product:
- Add client-level cost tracking.
- Provide project-wise API spending reports.
- Support multiple provider accounts.
- Generate cost-saving recommendations.
- Include downloadable cost comparison reports.