"use strict";

const { getAIConfig } = require("../lib/ai");
const { sendJson, methodNotAllowed } = require("../lib/api-handler");

module.exports = async (request, response) => {
  if (request.method !== "GET") {
    methodNotAllowed(response);
    return;
  }

  sendJson(response, 200, getAIConfig());
};
