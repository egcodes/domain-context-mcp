import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAskQuestionTool } from "./tools/ask-question.js";

export const SERVER_NAME = "domain-context-mcp";
export const SERVER_VERSION = "1.0.0";

const INSTRUCTIONS = `This server is a business domain expert for the TeamName services. \
Use the ask_question tool for any question about business rules, workflows or service behavior, \
and answer only from the excerpts it returns.`;

export function createServer(knowledgeBase, { maxResults } = {}) {
  const server = new McpServer(
    { name: SERVER_NAME, version: SERVER_VERSION },
    { instructions: INSTRUCTIONS },
  );
  registerAskQuestionTool(server, knowledgeBase, {
    defaultMaxResults: maxResults,
  });
  return server;
}
