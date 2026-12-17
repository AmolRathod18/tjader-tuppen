# Kev: public website chat

The Kev button appears in the lower left on public pages only. Customers can type questions in English or Swedish. Kev answers with approved service descriptions, coverage and enquiry guidance, or offers to open WhatsApp for the team. It does not give prices, promise dates or send messages. The WhatsApp quote template can be edited before the visitor sends it.

Chat messages stay in browser memory by default. **Read aloud** is offered where the browser provides a local voice matching the site language. There is no microphone or cloud speech integration.

The built-in answers work without an API key. Optional AI matching classifies a visitor’s question into a predefined topic. It never presents free-form model output. It is hidden unless configured, and the visitor then has to switch it on. Only the current question is sent; no names, contact details or confidential information should be typed into it. The request uses store:false, which is not a promise of zero provider retention. Review the site privacy notice and [OpenAI API data controls](https://platform.openai.com/docs/guides/your-data) before enabling.

Set server-only Vercel variables in preview first (never prefix with VITE_):

- KEV_AI_ENABLED=true
- OPENAI_API_KEY (a project-specific key)
- UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (write access)
- KEV_AI_MODEL (optional; otherwise gpt-4.1-mini)

The backend stops before any model call if the durable quota store is unavailable. The namespace allows 30 AI attempts per UTC day; use a separate preview store and add platform rate limiting before public rollout. Test with synthetic questions. Ordinary local Vite preview has built-in answers but no hosted AI route. Run node --test tests for automated coverage.
