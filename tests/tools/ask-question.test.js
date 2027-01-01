import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { FsDocumentSource } from "../../src/docs/fs-document-source.js";
import { KnowledgeBase } from "../../src/knowledge-base.js";
import { createServer } from "../../src/server.js";
import { TOOL_NAME } from "../../src/tools/ask-question.js";

describe("ask_question tool", () => {
  let client;

  beforeAll(async () => {
    const knowledgeBase = new KnowledgeBase(
      new FsDocumentSource(path.resolve("tests/fixtures/docs")),
    );
    const server = createServer(knowledgeBase, { maxResults: 2 });
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();
    client = new Client({ name: "test-client", version: "1.0.0" });
    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);
  });

  afterAll(async () => {
    await client.close();
  });

  it("is listed with its input schema and read-only hint", async () => {
    const { tools } = await client.listTools();

    expect(tools).toHaveLength(1);
    expect(tools[0].name).toBe(TOOL_NAME);
    expect(tools[0].inputSchema.required).toEqual(["question"]);
    expect(tools[0].annotations.readOnlyHint).toBe(true);
  });

  it("answers with the relevant excerpts and their sources", async () => {
    const result = await client.callTool({
      name: TOOL_NAME,
      arguments: { question: "Which orders need manager approval?" },
    });

    const text = result.content[0].text;
    expect(result.isError).toBeFalsy();
    expect(text).toContain("### order-process.md");
    expect(text).not.toContain("### [1]");
    expect(text).not.toContain(" — Order Process > Order Approval");
    expect(text).toContain("require approval by a sales manager");
  });

  it("respects maxResults", async () => {
    const result = await client.callTool({
      name: TOOL_NAME,
      arguments: { question: "days order invoice", maxResults: 1 },
    });

    const headings = result.content[0].text.match(/^### .+$/gm);
    expect(headings).toHaveLength(1);
    expect(headings[0]).not.toMatch(/^### \[\d+\]/);
  });

  it("says so when the documents do not cover the question", async () => {
    const result = await client.callTool({
      name: TOOL_NAME,
      arguments: { question: "kubernetes cluster sizing" },
    });

    expect(result.content[0].text).toContain("No documentation was found");
  });

  it("rejects an invalid question", async () => {
    const result = await client.callTool({
      name: TOOL_NAME,
      arguments: { question: "" },
    });

    expect(result.isError).toBe(true);
  });
});
