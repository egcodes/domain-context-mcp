import { DocsSource } from "../config.js";
import { FsDocumentSource } from "./fs-document-source.js";
import { S3DocumentSource } from "./s3-document-source.js";

export function createDocumentSource(config) {
  if (config.docsSource === DocsSource.S3) {
    return new S3DocumentSource(config.docsBucket, config.docsPrefix);
  }
  return new FsDocumentSource(config.docsDir);
}
