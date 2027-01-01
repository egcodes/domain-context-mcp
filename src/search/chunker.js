const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const FENCE = /^\s*(```|~~~)/;

/**
 * Splits a markdown/text document into excerpts. Every excerpt keeps the heading
 * path it belongs to (e.g. "Deployment Manager > Overview") so that answers can
 * cite where the information comes from. Sections longer than maxChars are split
 * on paragraph boundaries.
 */
export function chunkDocument(document, maxChars = 1500) {
  const sections = splitIntoSections(document.content);
  const chunks = [];
  for (const section of sections) {
    for (const text of splitLongText(section.text, maxChars)) {
      chunks.push({
        documentId: document.id,
        section: section.headings.join(" > "),
        text,
      });
    }
  }
  return chunks;
}

function splitIntoSections(content) {
  const sections = [];
  const headings = [];
  let lines = [];
  let inFence = false;

  const flush = () => {
    const text = lines.join("\n").trim();
    if (text) {
      sections.push({ headings: [...headings], text });
    }
    lines = [];
  };

  for (const line of content.replace(/\r\n?/g, "\n").split("\n")) {
    if (FENCE.test(line)) {
      inFence = !inFence;
    }
    const match = inFence ? null : HEADING.exec(line);
    if (match) {
      flush();
      const level = match[1].length;
      headings.length = Math.min(headings.length, level - 1);
      headings[level - 1] = match[2];
      // Remove gaps left by skipped heading levels (e.g. # followed by ###).
      for (let i = headings.length - 1; i >= 0; i--) {
        if (headings[i] === undefined) headings.splice(i, 1);
      }
    } else {
      lines.push(line);
    }
  }
  flush();
  return sections;
}

function splitLongText(text, maxChars) {
  if (text.length <= maxChars) {
    return [text];
  }
  const parts = [];
  let current = "";
  for (const paragraph of text.split(/\n{2,}/)) {
    for (const piece of hardSplit(paragraph, maxChars)) {
      if (current && current.length + piece.length + 2 > maxChars) {
        parts.push(current);
        current = piece;
      } else {
        current = current ? `${current}\n\n${piece}` : piece;
      }
    }
  }
  if (current) {
    parts.push(current);
  }
  return parts;
}

function hardSplit(paragraph, maxChars) {
  if (paragraph.length <= maxChars) {
    return [paragraph];
  }
  const pieces = [];
  for (let start = 0; start < paragraph.length; start += maxChars) {
    pieces.push(paragraph.slice(start, start + maxChars));
  }
  return pieces;
}
