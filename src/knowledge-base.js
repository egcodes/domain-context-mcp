import { chunkDocument } from "./search/chunker.js";
import { SearchIndex } from "./search/search-index.js";

/**
 * Loads the documents from a document source once (lazily, on first use) and keeps
 * a search index over them in memory.
 */
export class KnowledgeBase {
  constructor(documentSource, { chunkSize = 1500 } = {}) {
    this.documentSource = documentSource;
    this.chunkSize = chunkSize;
    this.loading = null;
  }

  async ready() {
    this.loading ??= this.load().catch((error) => {
      this.loading = null; // allow a retry on the next call
      throw error;
    });
    return this.loading;
  }

  async load() {
    const documents = await this.documentSource.loadDocuments();
    const chunks = documents.flatMap((document) =>
      chunkDocument(document, this.chunkSize),
    );
    return { documentCount: documents.length, index: new SearchIndex(chunks) };
  }

  async search(question, limit) {
    const { index } = await this.ready();
    return index.search(question, limit);
  }

  async stats() {
    const { documentCount, index } = await this.ready();
    return {
      documentCount,
      chunkCount: index.size,
      source: this.documentSource.describe(),
    };
  }
}
