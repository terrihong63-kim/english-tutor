"use strict";

require("dotenv").config();

const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

async function callOpenAI(systemPrompt, userPrompt) {
  if (!API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`OpenAI request failed (${response.status}): ${detail}`);
  }

  const payload = await response.json();
  const content = payload.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("OpenAI returned an empty response");
  }

  return JSON.parse(content);
}

async function correctText(text) {
  return callOpenAI(
    [
      "You are an English writing coach for daily reports.",
      "Correct grammar, spelling, punctuation, word choice, and awkward phrasing.",
      "Preserve the writer's meaning and tone.",
      'Return JSON: {"text":"corrected writing","notes":["short explanation of each major change"]}.',
      "Keep notes concise, practical, and specific.",
    ].join(" "),
    text,
  );
}

async function elevateText(text) {
  return callOpenAI(
    [
      "You are an English writing coach helping learners study stronger daily reports.",
      "Rewrite the text in more interpretive, higher-level English.",
      "Use richer vocabulary, smoother transitions, and a brief reflective closing sentence.",
      "Preserve the original meaning.",
      "Pick 4-8 useful elevated vocabulary words that actually appear in the rewrite.",
      'Return JSON: {"text":"elevated version","vocabulary":[{"word":"word","definition":"simple English definition","pronunciation":"simple syllable guide like in-TUR-pruh-tiv","synonyms":["synonym 1","synonym 2"],"examples":["example sentence 1","example sentence 2","example sentence 3"]}]}.',
      "Give exactly 2-3 example sentences, 2-3 synonyms, and one easy pronunciation guide for each vocabulary item.",
    ].join(" "),
    text,
  );
}

async function defineVocabulary(word, context) {
  return callOpenAI(
    [
      "You are an English vocabulary coach.",
      "Explain the word in plain English for an English learner.",
      "Give 2-3 short example sentences, 2-3 useful synonyms, and one simple pronunciation guide.",
      'Return JSON: {"word":"word","definition":"English definition","pronunciation":"simple syllable guide like in-TUR-pruh-tiv","synonyms":["synonym 1","synonym 2"],"examples":["example sentence 1","example sentence 2","example sentence 3"]}.',
    ].join(" "),
    `Word: ${word}\nContext sentence: ${context}`,
  );
}

async function checkPronunciation(target, heard) {
  return callOpenAI(
    [
      "You are an English pronunciation coach.",
      "Compare what the learner should read aloud with what speech recognition heard.",
      "Identify likely mispronounced, skipped, or unclear words.",
      "Give practical pronunciation tips using simple English and rough phonetic hints when helpful.",
      'Return JSON: {"score":0-100,"summary":"one sentence overview","feedback":[{"word":"target word","issue":"what went wrong","tip":"how to say it better"}]}.',
      "Keep feedback focused on the most important 3-8 issues.",
    ].join(" "),
    `Target text:\n${target}\n\nSpeech recognition heard:\n${heard}`,
  );
}

function buildMultipartForm(fields, files) {
  const boundary = `coach-${randomUUID()}`;
  const chunks = [];

  for (const [name, value] of Object.entries(fields)) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`,
      ),
    );
  }

  for (const [name, file] of Object.entries(files)) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${name}"; filename="${file.filename}"\r\nContent-Type: ${file.contentType}\r\n\r\n`,
      ),
    );
    chunks.push(file.content);
    chunks.push(Buffer.from("\r\n"));
  }

  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return {
    body: Buffer.concat(chunks),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

async function transcribeAudio(audioBase64, mimeType) {
  if (!API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const audioBytes = Buffer.from(audioBase64, "base64");
  if (audioBytes.length < 1000) {
    throw new Error("Recording was too short. Read for at least a few seconds.");
  }

  const normalizedMimeType = mimeType || "audio/webm";
  let filename = "reading.webm";
  let contentType = "audio/webm";

  if (normalizedMimeType.includes("mp4") || normalizedMimeType.includes("aac")) {
    filename = "reading.mp4";
    contentType = "audio/mp4";
  } else if (normalizedMimeType.includes("wav")) {
    filename = "reading.wav";
    contentType = "audio/wav";
  } else if (normalizedMimeType.includes("ogg")) {
    filename = "reading.ogg";
    contentType = "audio/ogg";
  }

  const form = buildMultipartForm(
    { model: "whisper-1", language: "en" },
    { file: { filename, content: audioBytes, contentType } },
  );

  const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": form.contentType,
    },
    body: form.body,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Transcription failed (${response.status}): ${detail}`);
  }

  const payload = await response.json();
  const text = String(payload.text || "").trim();
  if (!text) {
    throw new Error("No speech was detected in the recording. Try again in a quiet room.");
  }

  return text;
}

async function speakText(text) {
  if (!API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const cleaned = String(text || "").trim();
  if (!cleaned) {
    throw new Error("Nothing to speak.");
  }

  const response = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "tts-1",
      input: cleaned,
      voice: "nova",
      response_format: "mp3",
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Speech request failed (${response.status}): ${detail}`);
  }

  const audio = Buffer.from(await response.arrayBuffer());
  if (!audio.length) {
    throw new Error("Speech audio was empty.");
  }

  return audio;
}

async function reviewRewrite(rewrite, model) {
  return callOpenAI(
    [
      "You are an English writing coach reviewing a learner rewrite.",
      "Compare the learner rewrite with the model answer.",
      "Correct the learner rewrite for grammar and clarity.",
      "Give practical advice for another rewrite.",
      'Return JSON: {"corrected":"grammar-correct rewrite","advice":"specific next-step feedback","percent":0-100}.',
      "Percent should estimate how closely the rewrite matches the model in meaning, structure, and tone.",
    ].join(" "),
    `Model answer:\n${model}\n\nLearner rewrite:\n${rewrite}`,
  );
}

async function readBody(request) {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

async function serveStatic(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const pathname = decodeURIComponent(url.pathname);
  const relativePath = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.join(ROOT, relativePath);

  if (!filePath.startsWith(ROOT)) {
    sendJson(response, 403, { error: "Forbidden" });
    return;
  }

  try {
    const file = await fs.readFile(filePath);
    const extension = path.extname(filePath);
    response.writeHead(200, {
      "Content-Type": MIME_TYPES[extension] || "application/octet-stream",
    });
    response.end(file);
  } catch (error) {
    if (error.code === "ENOENT") {
      sendJson(response, 404, { error: "Not found" });
      return;
    }

    throw error;
  }
}

async function handleRequest(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const routeKey = `${request.method} ${url.pathname}`;

  try {
    if (routeKey === "GET /api/health") {
      sendJson(response, 200, {
        aiEnabled: Boolean(API_KEY),
        model: MODEL,
      });
      return;
    }

    if (request.method === "POST" && url.pathname.startsWith("/api/")) {
      const body = await readBody(request);

      if (routeKey === "POST /api/correct") {
        const result = await correctText(body.text || "");
        sendJson(response, 200, {
          text: result.text || "",
          notes: Array.isArray(result.notes) ? result.notes : [],
        });
        return;
      }

      if (routeKey === "POST /api/elevate") {
        const result = await elevateText(body.text || "");
        sendJson(response, 200, {
          text: result.text || "",
          vocabulary: Array.isArray(result.vocabulary) ? result.vocabulary : [],
        });
        return;
      }

      if (routeKey === "POST /api/vocabulary") {
        const result = await defineVocabulary(body.word || "", body.context || "");
        const examples = Array.isArray(result.examples)
          ? result.examples
          : result.example
            ? [result.example]
            : [];
        sendJson(response, 200, {
          word: result.word || body.word || "",
          definition: result.definition || "",
          pronunciation: result.pronunciation || "",
          synonyms: Array.isArray(result.synonyms) ? result.synonyms : [],
          examples: examples.filter(Boolean).slice(0, 3),
        });
        return;
      }

      if (routeKey === "POST /api/pronunciation-check") {
        const result = await checkPronunciation(body.target || "", body.heard || "");
        sendJson(response, 200, {
          score:
            typeof result.score === "number"
              ? Math.max(0, Math.min(100, Math.round(result.score)))
              : 0,
          summary: result.summary || "",
          feedback: Array.isArray(result.feedback) ? result.feedback : [],
        });
        return;
      }

      if (routeKey === "POST /api/transcribe") {
        const text = await transcribeAudio(body.audio || "", body.mimeType || "audio/webm");
        sendJson(response, 200, { text });
        return;
      }

      if (routeKey === "POST /api/speak") {
        const audio = await speakText(body.text || "");
        response.writeHead(200, {
          "Content-Type": "audio/mpeg",
          "Content-Length": audio.length,
          "Cache-Control": "no-store",
        });
        response.end(audio);
        return;
      }

      if (routeKey === "POST /api/rewrite-check") {
        const result = await reviewRewrite(body.rewrite || "", body.model || "");
        sendJson(response, 200, {
          corrected: result.corrected || "",
          advice: result.advice || "",
          percent:
            typeof result.percent === "number"
              ? Math.max(0, Math.min(100, Math.round(result.percent)))
              : 0,
        });
        return;
      }

      sendJson(response, 404, { error: "Not found" });
      return;
    }

    if (request.method === "GET") {
      await serveStatic(request, response);
      return;
    }

    sendJson(response, 405, { error: "Method not allowed" });
  } catch (error) {
    sendJson(response, 500, { error: error.message || "Server error" });
  }
}

http.createServer(handleRequest).listen(PORT, () => {
  console.log(`Daily English Report Coach running at http://localhost:${PORT}`);
  console.log(
    API_KEY
      ? `AI corrections enabled (${MODEL}).`
      : "AI disabled: set OPENAI_API_KEY in .env to enable corrections.",
  );
});
