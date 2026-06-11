"use strict";

const { speakText } = require("../lib/ai");
const { readJsonBody, handleApiError, methodNotAllowed } = require("../lib/api-handler");

module.exports = async (request, response) => {
  if (request.method !== "POST") {
    methodNotAllowed(response);
    return;
  }

  try {
    const body = await readJsonBody(request);
    const audio = await speakText(body.text || "");
    response.statusCode = 200;
    response.setHeader("Content-Type", "audio/mpeg");
    response.setHeader("Content-Length", audio.length);
    response.setHeader("Cache-Control", "no-store");
    response.end(audio);
  } catch (error) {
    handleApiError(response, error);
  }
};
