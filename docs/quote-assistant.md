# Kev: public website chat

Kev is available on public pages. The built-in replies answer common company questions without an API key. Optional conversational AI answers differently phrased questions, follows up on the recent conversation, and can answer ordinary general-knowledge questions. It has no live search, admin access, or messaging ability. Company details come from the public catalogue and approved reference facts. The company must confirm exact pricing, availability, certifications and job-specific details.

The AI switch is hidden until the server is configured. A visitor must opt in first. With AI on, only the current question and up to two earlier question-and-answer turns from that opt-in session are sent to OpenAI. Switching it off clears that context. Do not enter personal or confidential information. The API uses store:false; this does not promise zero provider retention. Review the site's privacy notice and OpenAI API data controls before enabling. Read-aloud uses available local browser voices.

Configure server-only variables on a Vercel Preview environment first (never use a VITE_ prefix):

- KEV_AI_ENABLED=true
- OPENAI_API_KEY (dedicated project key)
- UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (write access)
- KEV_AI_MODEL (optional; defaults to gpt-4.1-mini)

Use a separate Redis for Preview. The route fails closed without Redis and allows up to 30 provider requests per UTC day. Use a dedicated OpenAI project budget and add deployment-side per-client rate limits before public rollout. No credentials belong in chat or code. Ordinary Vite serves the built-in chat only. Use the preview to test a general question, a follow-up, a company question, and an unknown company price using no personal details. If offline or rate-limited, Kev returns the built-in response and shows a notice. Run node --test tests and npm run build for automated checks.
