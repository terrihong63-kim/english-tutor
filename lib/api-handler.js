"use strict";

async function readJsonBody(request) {
  if (request.body && typeof request.body === "object") {
    return request.body;
  }

  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function sendJson(response, statusCode, payload) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(payload));
}

function handleApiError(response, error) {
  sendJson(response, 500, { error: error.message || "Server error" });
}

function methodNotAllowed(response) {
  sendJson(response, 405, { error: "Method not allowed" });
}

module.exports = {
  readJsonBody,
  sendJson,
  handleApiError,
  methodNotAllowed,
};
