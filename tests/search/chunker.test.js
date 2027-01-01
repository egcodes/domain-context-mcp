import { chunkDocument } from "../../src/search/chunker.js";

describe("chunkDocument", () => {
  it("splits a markdown document by headings and keeps the heading path", () => {
    const content =
      "# Orders\nIntro text.\n\n## Approval\nManager approves.\n\n### Limits\n10k EUR.\n\n## Cancel\n14 days.";

    const chunks = chunkDocument({ id: "orders.md", content });

    expect(chunks).toEqual([
      { documentId: "orders.md", section: "Orders", text: "Intro text." },
      {
        documentId: "orders.md",
        section: "Orders > Approval",
        text: "Manager approves.",
      },
      {
        documentId: "orders.md",
        section: "Orders > Approval > Limits",
        text: "10k EUR.",
      },
      { documentId: "orders.md", section: "Orders > Cancel", text: "14 days." },
    ]);
  });

  it("returns text without headings as a single chunk with an empty section", () => {
    expect(chunkDocument({ id: "notes.txt", content: "plain text" })).toEqual([
      { documentId: "notes.txt", section: "", text: "plain text" },
    ]);
  });

  it("ignores headings inside code fences", () => {
    const content = "# Setup\n```bash\n# not a heading\nnpm install\n```";

    const chunks = chunkDocument({ id: "setup.md", content });

    expect(chunks).toHaveLength(1);
    expect(chunks[0].section).toBe("Setup");
    expect(chunks[0].text).toContain("# not a heading");
  });

  it("skips empty sections and handles skipped heading levels", () => {
    const content = "# Title\n### Deep\nbody";

    expect(chunkDocument({ id: "a.md", content })).toEqual([
      { documentId: "a.md", section: "Title > Deep", text: "body" },
    ]);
  });

  it("splits long sections on paragraph boundaries", () => {
    const paragraph = "word ".repeat(30).trim(); // 149 chars
    const content = `# Long\n${[paragraph, paragraph, paragraph].join("\n\n")}`;

    const chunks = chunkDocument({ id: "long.md", content }, 320);

    expect(chunks).toHaveLength(2);
    expect(chunks.every((chunk) => chunk.text.length <= 320)).toBe(true);
    expect(chunks.every((chunk) => chunk.section === "Long")).toBe(true);
  });

  it("hard splits a single paragraph that is longer than the limit", () => {
    const chunks = chunkDocument({ id: "x.md", content: "a".repeat(250) }, 100);

    expect(chunks.map((chunk) => chunk.text.length)).toEqual([100, 100, 50]);
  });
});
