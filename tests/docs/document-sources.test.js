import path from "node:path";
import { GetObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { FsDocumentSource } from "../../src/docs/fs-document-source.js";
import { S3DocumentSource } from "../../src/docs/s3-document-source.js";
import { createDocumentSource } from "../../src/docs/document-source-factory.js";

const FIXTURES = path.resolve("tests/fixtures/docs");

describe("FsDocumentSource", () => {
  it("loads supported documents recursively with relative ids", async () => {
    const source = new FsDocumentSource(FIXTURES);

    const documents = await source.loadDocuments();

    expect(documents.map((document) => document.id)).toEqual([
      "order-process.md",
      "services/invoice-service.md",
    ]);
    expect(documents[0].content).toContain("# Order Process");
    expect(source.describe()).toBe(`folder ${FIXTURES}`);
  });
});

describe("S3DocumentSource", () => {
  it("pages through the bucket and loads supported documents", async () => {
    const send = jest.fn(async (command) => {
      if (command instanceof ListObjectsV2Command) {
        return command.input.ContinuationToken
          ? { Contents: [{ Key: "docs/b.txt" }], IsTruncated: false }
          : {
              Contents: [{ Key: "docs/a.md" }, { Key: "docs/image.png" }],
              IsTruncated: true,
              NextContinuationToken: "t",
            };
      }
      if (command instanceof GetObjectCommand) {
        return {
          Body: {
            transformToString: async () => `content of ${command.input.Key}`,
          },
        };
      }
      throw new Error("unexpected command");
    });
    const source = new S3DocumentSource("bucket", "docs/", { send });

    const documents = await source.loadDocuments();

    expect(documents).toEqual([
      { id: "a.md", content: "content of docs/a.md" },
      { id: "b.txt", content: "content of docs/b.txt" },
    ]);
    expect(send.mock.calls[0][0].input).toEqual({
      Bucket: "bucket",
      Prefix: "docs/",
      ContinuationToken: undefined,
    });
    expect(source.describe()).toBe("s3://bucket/docs/");
  });
});

describe("createDocumentSource", () => {
  it("creates the source that matches the config", () => {
    expect(
      createDocumentSource({ docsSource: "fs", docsDir: FIXTURES }),
    ).toBeInstanceOf(FsDocumentSource);
    expect(
      createDocumentSource({
        docsSource: "s3",
        docsBucket: "b",
        docsPrefix: "",
      }),
    ).toBeInstanceOf(S3DocumentSource);
  });
});
