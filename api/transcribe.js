"use strict";

const { transcribeAudio } = require("../lib/ai");
const { readJsonBody, sendJson, handleApiError, methodNotAllowed } = require("../lib/api-handler");

module.exports = async (request, response) => {
  if (request.method !== "POST") {
    methodNotAllowed(response);
    return;
  }

  try {
    const body = await readJsonBody(request);
    const text = await transcribeAudio(body.audio || "", body.mimeType || "audio/webm");
    sendJson(response, 200, { text });
  } catch (error) {
    handleApiError(response, error);
  }
};
