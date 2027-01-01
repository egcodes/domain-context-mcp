import { SearchIndex } from "../../src/search/search-index.js";
import { tokenize } from "../../src/search/tokenizer.js";

const chunks = [
  {
    documentId: "orders.md",
    section: "Order Approval",
    text: "Orders above 10,000 EUR require manager approval.",
  },
  {
    documentId: "orders.md",
    section: "Cancellation",
    text: "Customers can cancel within 14 days.",
  },
  {
    documentId: "invoice-service.md",
    section: "Payment Terms",
    text: "Invoices are due within 30 days.",
  },
];

describe("tokenize", () => {
  it("lower-cases, removes stop words and stems plurals", () => {
    expect(
      tokenize("What are the Invoices and Policies of the deployments?"),
    ).toEqual(["invoice", "policy", "deployment"]);
  });

  it("returns an empty list for text with only stop words", () => {
    expect(tokenize("what is the")).toEqual([]);
  });
});

describe("SearchIndex", () => {
  const index = new SearchIndex(chunks);

  it("ranks the most relevant chunk first", () => {
    const results = index.search("When do I need approval for an order?");

    expect(results[0].chunk.section).toBe("Order Approval");
    expect(results[0].score).toBeGreaterThan(0);
  });

  it("matches words from the document name and section", () => {
    const results = index.search("payment terms invoice");

    expect(results[0].chunk.documentId).toBe("invoice-service.md");
  });

  it("limits the number of results", () => {
    expect(index.search("days", 1)).toHaveLength(1);
  });

  it("returns nothing when no word matches", () => {
    expect(index.search("kubernetes cluster")).toEqual([]);
    expect(index.search("what is the")).toEqual([]);
  });

  it("handles an empty index", () => {
    const empty = new SearchIndex([]);
    expect(empty.size).toBe(0);
    expect(empty.search("order")).toEqual([]);
  });
});
