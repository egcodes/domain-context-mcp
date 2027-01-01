import fs from "node:fs/promises";
import path from "node:path";
import { isSupportedDocument } from "./supported-files.js";

/**
 * Loads documents from a local folder (recursively).
 * Document ids are paths relative to the folder, with forward slashes.
 */
export class FsDocumentSource {
  constructor(rootDir) {
    this.rootDir = rootDir;
  }

  describe() {
    return `folder ${this.rootDir}`;
  }

  async loadDocuments() {
    const entries = await fs.readdir(this.rootDir, {
      recursive: true,
      withFileTypes: true,
    });
    const files = entries
      .filter((entry) => entry.isFile() && isSupportedDocument(entry.name))
      .map((entry) => path.join(entry.parentPath, entry.name))
      .sort();

    return Promise.all(
      files.map(async (file) => ({
        id: path.relative(this.rootDir, file).split(path.sep).join("/"),
        content: await fs.readFile(file, "utf8"),
      })),
    );
  }
}
