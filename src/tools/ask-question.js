import { z } from "zod";

export const TOOL_NAME = "ask_question";

const MAX_RESULTS_LIMIT = 20;

const DESCRIPTION = `Ask the domain expert a business question about the TeamName services and processes \
(e.g. business rules, workflows, responsibilities of a service, how features behave). \
Returns the most relevant excerpts from the domain documentation, with their sources. \
Answer the user only from these excerpts and cite the sources; if they do not cover the question, say so.`;

/**
 * Registers the ask_question tool. The tool retrieves the relevant
 * documentation excerpts; the calling model composes the final answer from them.
 */
export function registerAskQuestionTool(
  server,
  knowledgeBase,
  { defaultMaxResults = 5 } = {},
) {
  server.registerTool(
    TOOL_NAME,
    {
      title: "Ask a business question",
      description: DESCRIPTION,
      inputSchema: {
        question: z
          .string()
          .trim()
          .min(3)
          .describe("The business question, in natural language."),
        maxResults: z
          .number()
          .int()
          .min(1)
          .max(MAX_RESULTS_LIMIT)
          .optional()
          .describe(
            `How many document excerpts to return (default ${defaultMaxResults}).`,
          ),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ question, maxResults }) => {
      const results = await knowledgeBase.search(
        question,
        maxResults ?? defaultMaxResults,
      );
      return {
        content: [{ type: "text", text: formatAnswer(question, results) }],
      };
    },
  );
}

export function formatAnswer(question, results) {
  if (results.length === 0) {
    return [
      `No documentation was found for the question: "${question}".`,
      "Tell the user that the domain documentation does not cover this topic. Do not guess.",
    ].join("\n");
  }

  const excerpts = results.map(({ chunk }) => {
    return `### ${chunk.documentId}\n\n${chunk.text}`;
  });

  return [
    `Documentation excerpts relevant to the question: "${question}"`,
    "Answer using only these excerpts and cite them by document name. " +
      "If they do not fully answer the question, say which part is not covered.",
    "",
    ...excerpts,
  ].join("\n\n");
}
