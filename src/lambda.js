import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { DocsSource, loadConfig } from "./config.js";
import { createDocumentSource } from "./docs/document-source-factory.js";
import { KnowledgeBase } from "./knowledge-base.js";
import { createServer } from "./server.js";

const config = loadConfig({ ...process.env, DOCS_SOURCE: DocsSource.S3 });

// Module scope, so warm invocations reuse the loaded documents.
const knowledgeBase = new KnowledgeBase(createDocumentSource(config), {
  chunkSize: config.chunkSize,
});

/**
 * AWS Lambda handler for Application Load Balancer (ALB) events.
 * It does not authenticate callers; the load balancer or network in front of it must.
 */
export async function handler(event) {
  // GET would open an SSE stream that never ends, and there are no sessions to DELETE.
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers: { allow: "POST" }, body: "" };
  }

  // Stateless mode: every request needs its own server and transport.
  const server = createServer(knowledgeBase, { maxResults: config.maxResults });
  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    const response = await transport.handleRequest(toRequest(event));
    return {
      statusCode: response.status,
      headers: Object.fromEntries(response.headers),
      body: await response.text(),
    };
  } finally {
    await server.close();
  }
}

function toRequest({ httpMethod, path, headers, body, isBase64Encoded }) {
  return new Request(`https://${headers.host}${path}`, {
    method: httpMethod,
    headers,
    body: Buffer.from(body ?? "", isBase64Encoded ? "base64" : "utf-8"),
  });
}
