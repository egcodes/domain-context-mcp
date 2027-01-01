import { KnowledgeBase } from "../src/knowledge-base.js";

function sourceWith(loadDocuments) {
  return { loadDocuments, describe: () => "test source" };
}

describe("KnowledgeBase", () => {
  it("loads the documents only once", async () => {
    const loadDocuments = jest.fn(async () => [
      { id: "a.md", content: "# Refunds\nRefunds take 5 days." },
    ]);
    const knowledgeBase = new KnowledgeBase(sourceWith(loadDocuments));

    const [results] = await Promise.all([
      knowledgeBase.search("refund"),
      knowledgeBase.search("refund"),
    ]);

    expect(results[0].chunk.section).toBe("Refunds");
    expect(await knowledgeBase.stats()).toEqual({
      documentCount: 1,
      chunkCount: 1,
      source: "test source",
    });
    expect(loadDocuments).toHaveBeenCalledTimes(1);
  });

  it("retries loading after a failure", async () => {
    const loadDocuments = jest
      .fn()
      .mockRejectedValueOnce(new Error("bucket unavailable"))
      .mockResolvedValueOnce([{ id: "a.md", content: "refund" }]);
    const knowledgeBase = new KnowledgeBase(sourceWith(loadDocuments));

    await expect(knowledgeBase.search("refund")).rejects.toThrow(
      "bucket unavailable",
    );
    await expect(knowledgeBase.search("refund")).resolves.toHaveLength(1);
  });
});
