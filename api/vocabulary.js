"use strict";

const { defineVocabulary } = require("../lib/ai");
const { readJsonBody, sendJson, handleApiError, methodNotAllowed } = require("../lib/api-handler");

module.exports = async (request, response) => {
  if (request.method !== "POST") {
    methodNotAllowed(response);
    return;
  }

  try {
    const body = await readJsonBody(request);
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
  } catch (error) {
    handleApiError(response, error);
  }
};
