import path from "node:path";

export const DocsSource = Object.freeze({
  FILESYSTEM: "fs",
  S3: "s3",
});

const DEFAULT_MAX_RESULTS = 5;
const DEFAULT_CHUNK_SIZE = 1500;

function toPositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Reads the server configuration from environment variables.
 *
 * DOCS_SOURCE  "fs" (default) or "s3"
 * DOCS_DIR     folder with the documents when DOCS_SOURCE=fs (default: ./docs)
 * DOCS_BUCKET  bucket with the documents when DOCS_SOURCE=s3
 * DOCS_PREFIX  optional key prefix inside DOCS_BUCKET
 * MAX_RESULTS  default number of document excerpts returned per question (default: 5)
 * CHUNK_SIZE   maximum characters per indexed excerpt (default: 1500)
 */
export function loadConfig(env = process.env) {
  const docsSource = (env.DOCS_SOURCE || DocsSource.FILESYSTEM).toLowerCase();
  if (!Object.values(DocsSource).includes(docsSource)) {
    throw new Error(
      `Unsupported DOCS_SOURCE "${env.DOCS_SOURCE}". Use "fs" or "s3".`,
    );
  }
  if (docsSource === DocsSource.S3 && !env.DOCS_BUCKET) {
    throw new Error("DOCS_BUCKET is required when DOCS_SOURCE=s3.");
  }

  return {
    docsSource,
    docsDir: path.resolve(env.DOCS_DIR || "docs"),
    docsBucket: env.DOCS_BUCKET,
    docsPrefix: env.DOCS_PREFIX || "",
    maxResults: toPositiveInt(env.MAX_RESULTS, DEFAULT_MAX_RESULTS),
    chunkSize: toPositiveInt(env.CHUNK_SIZE, DEFAULT_CHUNK_SIZE),
  };
}
