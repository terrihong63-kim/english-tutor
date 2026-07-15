"use strict";

const { correctText } = require("../lib/ai");
const { readJsonBody, sendJson, handleApiError, methodNotAllowed } = require("../lib/api-handler");

module.exports = async (request, response) => {
  if (request.method !== "POST") {
    methodNotAllowed(response);
    return;
  }

  try {
    const body = await readJsonBody(request);
    const result = await correctText(body.text || "");
    sendJson(response, 200, {
      text: result.text || "",
      notes: Array.isArray(result.notes) ? result.notes : [],
      changes: Array.isArray(result.changes) ? result.changes : [],
    });
  } catch (error) {
    handleApiError(response, error);
  }
};
