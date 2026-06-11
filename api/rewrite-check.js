"use strict";

const { reviewRewrite } = require("../lib/ai");
const { readJsonBody, sendJson, handleApiError, methodNotAllowed } = require("../lib/api-handler");

module.exports = async (request, response) => {
  if (request.method !== "POST") {
    methodNotAllowed(response);
    return;
  }

  try {
    const body = await readJsonBody(request);
    const result = await reviewRewrite(body.rewrite || "", body.model || "");
    sendJson(response, 200, {
      corrected: result.corrected || "",
      advice: result.advice || "",
      percent:
        typeof result.percent === "number"
          ? Math.max(0, Math.min(100, Math.round(result.percent)))
          : 0,
    });
  } catch (error) {
    handleApiError(response, error);
  }
};
