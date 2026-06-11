"use strict";

const { checkPronunciation } = require("../lib/ai");
const { readJsonBody, sendJson, handleApiError, methodNotAllowed } = require("../lib/api-handler");

module.exports = async (request, response) => {
  if (request.method !== "POST") {
    methodNotAllowed(response);
    return;
  }

  try {
    const body = await readJsonBody(request);
    const result = await checkPronunciation(body.target || "", body.heard || "");
    sendJson(response, 200, {
      score:
        typeof result.score === "number"
          ? Math.max(0, Math.min(100, Math.round(result.score)))
          : 0,
      summary: result.summary || "",
      feedback: Array.isArray(result.feedback) ? result.feedback : [],
    });
  } catch (error) {
    handleApiError(response, error);
  }
};
