# Daily English Report Coach

A website for practicing daily English reports with a three-step workflow:

1. Write a daily report and receive an AI-corrected version.
2. Generate a more interpretive, higher-level English suggestion, tap vocabulary
   words for English definitions and examples, and read it aloud for
   pronunciation feedback.
3. Rewrite the report, compare it with the suggestion, and receive advice for
   another rewrite.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy the example env file and add your OpenAI API key:

```bash
cp .env.example .env
```

3. Start the app:

```bash
python3 server.py
```

If you have Node installed, you can also run:

```bash
npm start
```

4. Open [http://localhost:8080](http://localhost:8080).

The server keeps your API key on the backend. The browser calls `/api/*`
routes, and the app falls back to built-in rule-based feedback if AI is
unavailable.

Optional env vars:

- `OPENAI_API_KEY` — required for AI corrections
- `OPENAI_MODEL` — defaults to `gpt-4o-mini`
- `PORT` — defaults to `8080`

## Test

```bash
npm test
```

The test suite uses Node's built-in test runner to verify the rule-based
fallback logic for correction, elevated rewrite, and similarity scoring.
