"use strict";

const { elevateText } = require("../lib/ai");
const { readJsonBody, sendJson, handleApiError, methodNotAllowed } = require("../lib/api-handler");

module.exports = async (request, response) => {
  if (request.method !== "POST") {
    methodNotAllowed(response);
    return;
  }

  try {
    const body = await readJsonBody(request);
    const result = await elevateText(body.text || "");
    sendJson(response, 200, {
      text: result.text || "",
      vocabulary: Array.isArray(result.vocabulary) ? result.vocabulary : [],
    });
  } catch (error) {
    handleApiError(response, error);
  }
};
