import path from "node:path";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  it("uses defaults", () => {
    expect(loadConfig({})).toEqual({
      docsSource: "fs",
      docsDir: path.resolve("docs"),
      docsBucket: undefined,
      docsPrefix: "",
      maxResults: 5,
      chunkSize: 1500,
    });
  });

  it("reads S3 settings", () => {
    const config = loadConfig({
      DOCS_SOURCE: "S3",
      DOCS_BUCKET: "bucket",
      DOCS_PREFIX: "docs/",
      MAX_RESULTS: "8",
    });

    expect(config).toMatchObject({
      docsSource: "s3",
      docsBucket: "bucket",
      docsPrefix: "docs/",
      maxResults: 8,
    });
  });

  it("falls back to defaults for invalid numbers", () => {
    expect(loadConfig({ MAX_RESULTS: "abc", CHUNK_SIZE: "-1" })).toMatchObject({
      maxResults: 5,
      chunkSize: 1500,
    });
  });

  it("rejects an unknown source", () => {
    expect(() => loadConfig({ DOCS_SOURCE: "ftp" })).toThrow(
      'Unsupported DOCS_SOURCE "ftp"',
    );
  });

  it("requires a bucket for S3", () => {
    expect(() => loadConfig({ DOCS_SOURCE: "s3" })).toThrow(
      "DOCS_BUCKET is required",
    );
  });
});
