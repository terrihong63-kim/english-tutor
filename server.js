"use strict";

require("dotenv").config();

const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const {
  getAIConfig,
  correctText,
  elevateText,
  defineVocabulary,
  checkPronunciation,
  transcribeAudio,
  speakText,
  reviewRewrite,
} = require("./lib/ai");
const { readJsonBody, sendJson, handleApiError } = require("./lib/api-handler");

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
const { aiEnabled, model: MODEL } = getAIConfig();

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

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
      sendJson(response, 200, getAIConfig());
      return;
    }

    if (request.method === "POST" && url.pathname.startsWith("/api/")) {
      const body = await readJsonBody(request);

      if (routeKey === "POST /api/correct") {
        const result = await correctText(body.text || "");
        sendJson(response, 200, {
          text: result.text || "",
          notes: Array.isArray(result.notes) ? result.notes : [],
          changes: Array.isArray(result.changes) ? result.changes : [],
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
    handleApiError(response, error);
  }
}

http.createServer(handleRequest).listen(PORT, () => {
  console.log(`Daily English Report Coach running at http://localhost:${PORT}`);
  console.log(
    aiEnabled
      ? `AI corrections enabled (${MODEL}).`
      : "AI disabled: set OPENAI_API_KEY in .env to enable corrections.",
  );
});
