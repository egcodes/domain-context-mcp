import { tokenize } from "./tokenizer.js";

const K1 = 1.5;
const B = 0.75;
const TITLE_WEIGHT = 3;

/**
 * In-memory BM25 index over document excerpts. Words from the document id and the
 * section headings are weighted higher than words from the body.
 */
export class SearchIndex {
  constructor(chunks) {
    this.entries = chunks.map((chunk) => {
      const titleTokens = tokenize(
        `${chunk.documentId.replace(/[-_/.]/g, " ")} ${chunk.section}`,
      );
      const tokens = [...tokenize(chunk.text)];
      for (let i = 0; i < TITLE_WEIGHT; i++) tokens.push(...titleTokens);
      return {
        chunk,
        termFrequencies: countTerms(tokens),
        length: tokens.length,
      };
    });

    this.averageLength =
      this.entries.reduce((sum, entry) => sum + entry.length, 0) /
      (this.entries.length || 1);
    this.documentFrequencies = new Map();
    for (const entry of this.entries) {
      for (const term of entry.termFrequencies.keys()) {
        this.documentFrequencies.set(
          term,
          (this.documentFrequencies.get(term) ?? 0) + 1,
        );
      }
    }
  }

  get size() {
    return this.entries.length;
  }

  search(query, limit = 5) {
    const queryTerms = [...new Set(tokenize(query))];
    if (queryTerms.length === 0) {
      return [];
    }
    return this.entries
      .map((entry) => ({
        chunk: entry.chunk,
        score: this.score(entry, queryTerms),
      }))
      .filter((result) => result.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  score(entry, queryTerms) {
    const total = this.entries.length;
    let score = 0;
    for (const term of queryTerms) {
      const frequency = entry.termFrequencies.get(term);
      if (!frequency) continue;
      const documentFrequency = this.documentFrequencies.get(term);
      const idf = Math.log(
        1 + (total - documentFrequency + 0.5) / (documentFrequency + 0.5),
      );
      const normalization =
        K1 * (1 - B + (B * entry.length) / this.averageLength);
      score += idf * ((frequency * (K1 + 1)) / (frequency + normalization));
    }
    return score;
  }
}

function countTerms(tokens) {
  const counts = new Map();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return counts;
}
