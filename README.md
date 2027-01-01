# domain-context-mcp

An [MCP (Model Context Protocol)](https://modelcontextprotocol.io) server that acts as a **business domain expert**.
MCP clients (Claude Code, Claude Desktop, IDE assistants, …) send it business questions, and it answers them from its
documents.

Built with Node.js 24 (JavaScript, ESM) on the official
[`@modelcontextprotocol/sdk`](https://github.com/modelcontextprotocol/typescript-sdk).

## Business rules

- **Answers come only from the documents.** The server never makes up knowledge. For each question it finds the most
  relevant excerpts in its documents and returns them with their sources. It tells the calling model to answer only
  from those excerpts, to cite them, and to say which parts of the question they do not cover.
- **If nothing matches, the answer says so.** When no document matches the question, the tool replies that the
  documentation does not cover the topic and tells the model not to guess.
- **Every excerpt has a source.** Each excerpt is labelled `<document path> — <heading path>`, for example
  `order-process.md — Order Process > Order Approval`.
- **No LLM or API key is needed.** The server only retrieves; the client's model writes the final answer.
- **Read-only.** The tool never changes documents or any other state (`readOnlyHint: true`).
- **Supported documents:** `.md`, `.markdown` and `.txt`. Other files are ignored. Subfolders are supported.
- **Documents load once, lazily.** The first call loads and indexes them; later calls use the in-memory index. If
  loading fails (for example, S3 is unreachable), the next call tries again. To pick up changed documents, restart
  the server.

## Tools

| Tool                    | Input                                                        | Output                                                                           |
| ----------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `ask_question` | `question` (string, required), `maxResults` (1–20, optional) | Markdown with the top matching excerpts and sources, plus answering instructions |

## How it works

1. **Load:** documents are read from a local folder or from an S3 bucket/prefix (`src/docs`).
2. **Chunk:** each markdown document is split at its headings. Each excerpt keeps its heading path. Sections longer
   than `CHUNK_SIZE` are split by paragraph (`src/search/chunker.js`). Headings inside code fences are ignored.
3. **Index and rank:** excerpts are ranked with BM25 keyword scoring. Words in the document name and headings count
   three times as much as body words. Stop words are removed and plurals are stemmed lightly
   (`src/search/search-index.js`, `src/search/tokenizer.js`).
4. **Answer:** the tool returns the top `maxResults` excerpts (`src/tools/ask-question.js`).

## Project structure

```
src/
  stdio.js                     local entry point (stdio transport, logs to stderr only)
  lambda.js                    AWS Lambda entry point (Streamable HTTP transport, documents from S3)
  server.js                    creates the McpServer and registers the tools
  config.js                    environment configuration
  knowledge-base.js            lazy document loading + search index
  docs/                        document sources (filesystem, S3) and factory
  search/                      chunker, tokenizer, BM25 index
  tools/ask-question.js
docs/                          default document folder (put your documents here)
tests/                         Jest tests (+ fixtures/docs sample documents)
```

## Configuration

| Variable      | Default  | Description                                                          |
| ------------- | -------- | -------------------------------------------------------------------- |
| `DOCS_SOURCE` | `fs`     | `fs` (local folder) or `s3`                                          |
| `DOCS_DIR`    | `./docs` | Document folder when `DOCS_SOURCE=fs`                                |
| `DOCS_BUCKET` |          | Bucket name, required when `DOCS_SOURCE=s3`                          |
| `DOCS_PREFIX` | (empty)  | Optional key prefix inside the bucket                                |
| `MAX_RESULTS` | `5`      | Default number of excerpts returned per question                     |
| `CHUNK_SIZE`  | `1500`   | Maximum characters per excerpt                                       |

S3 uses the standard AWS credential chain (`AWS_PROFILE`, environment variables, IAM role) and `AWS_REGION`.

## Usage

```bash
npm install
npm start                                     # run on stdio with ./docs
DOCS_DIR=/absolute/path/to/knowledge-base npm run inspect   # try it in the MCP Inspector
```

### Add to Claude Code

```bash
claude mcp add domain-context -e DOCS_DIR=/absolute/path/to/docs -- node /absolute/path/to/domain-context-mcp/src/stdio.js
```

### Add to any MCP client (JSON config)

Documents from a local folder:

```json
{
  "mcpServers": {
    "domain-context": {
      "command": "node",
      "args": ["/absolute/path/to/domain-context-mcp/src/stdio.js"],
      "env": {
        "DOCS_SOURCE": "fs",
        "DOCS_DIR": "/absolute/path/to/knowledge-base"
      }
    }
  }
}
```

Documents from S3:

```json
{
  "mcpServers": {
    "domain-context": {
      "command": "node",
      "args": ["/absolute/path/to/domain-context-mcp/src/stdio.js"],
      "env": {
        "DOCS_SOURCE": "s3",
        "DOCS_BUCKET": "my-docs-bucket",
        "DOCS_PREFIX": "docs/",
        "AWS_REGION": "eu-central-1"
      }
    }
  }
}
```

## Run on AWS Lambda

`src/lambda.js` serves the same tool over HTTP, so clients do not need the server or the documents locally.

- **Packaging:** run `make build` (or `make build-win` on Windows) to package the server and production dependencies into `package/`.
- **Endpoint:** an Application Load Balancer (ALB) or API Gateway with the Lambda as target. Only `POST` is supported.
- **Authentication:** the handler does not authenticate callers. The load balancer or network must restrict access,
  otherwise anyone who can reach the endpoint can read the documents.
- **Documents:** always read from S3; `DOCS_SOURCE` and `DOCS_DIR` are ignored. `DOCS_BUCKET` is required, the other
  variables work as described in [Configuration](#configuration).
- **Permissions:** the execution role needs `s3:ListBucket` on the bucket and `s3:GetObject` on the documents.
- **Changed documents:** each Lambda instance keeps its documents in memory until AWS recycles it. Redeploy or change
  the function configuration to load them immediately.

## Development

```bash
npm test          # Jest + coverage (reports in unit_test_reports/)
npm run prettier  # check formatting
npm run format    # fix formatting
make build        # package for deployment (package/)
make build-win    # package for deployment on Windows (package/)
```

## License

MIT — see [LICENSE](LICENSE).
