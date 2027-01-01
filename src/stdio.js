#!/usr/bin/env node

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { createDocumentSource } from "./docs/document-source-factory.js";
import { KnowledgeBase } from "./knowledge-base.js";
import { createServer } from "./server.js";

// stdout carries the MCP protocol, so all logging must go to stderr.
async function main() {
  const config = loadConfig();
  const knowledgeBase = new KnowledgeBase(createDocumentSource(config), {
    chunkSize: config.chunkSize,
  });

  const { documentCount, chunkCount, source } = await knowledgeBase.stats();
  console.error(
    `[domain-context-mcp] Loaded ${documentCount} documents (${chunkCount} excerpts) from ${source}`,
  );

  const server = createServer(knowledgeBase, { maxResults: config.maxResults });
  await server.connect(new StdioServerTransport());
  console.error("[domain-context-mcp] Ready on stdio");
}

main().catch((error) => {
  console.error("[domain-context-mcp] Failed to start:", error);
  process.exit(1);
});
