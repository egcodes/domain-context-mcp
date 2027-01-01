import { ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";

const ASK = JSON.stringify({
  jsonrpc: "2.0",
  id: 1,
  method: "tools/call",
  params: {
    name: "ask_question",
    arguments: { question: "Who approves large orders?" },
  },
});

function albEvent({ method = "POST", body, isBase64Encoded = false } = {}) {
  return {
    httpMethod: method,
    path: "/mcp",
    headers: {
      host: "example.com",
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    requestContext: { elb: { targetGroupArn: "arn" } },
    body,
    isBase64Encoded,
  };
}

describe("lambda handler", () => {
  const originalEnv = process.env;
  let handler;
  let send;

  beforeEach(async () => {
    process.env = {
      ...originalEnv,
      DOCS_SOURCE: "fs",
      DOCS_BUCKET: "bucket",
      AWS_REGION: "eu-central-1",
    };
    send = jest
      .spyOn(S3Client.prototype, "send")
      .mockImplementation(async (command) =>
        command instanceof ListObjectsV2Command
          ? { Contents: [{ Key: "orders.md" }] }
          : {
              Body: {
                transformToString: async () =>
                  "# Orders\n\nA sales manager approves large orders.",
              },
            },
      );
    await jest.isolateModulesAsync(async () => {
      jest.doMock("@aws-sdk/client-s3", () => ({
        S3Client,
        ListObjectsV2Command,
        GetObjectCommand: class {},
      }));
      ({ handler } = await import("../src/lambda.js"));
    });
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  it("answers from the S3 documents and reuses them on the next request", async () => {
    const first = await handler(albEvent({ body: ASK }));
    const second = await handler(albEvent({ body: ASK }));

    expect(first.statusCode).toBe(200);
    expect(JSON.parse(first.body).result.content[0].text).toContain(
      "A sales manager approves large orders.",
    );
    expect(second).toEqual(first);
    expect(send).toHaveBeenCalledTimes(2); // one list, one get
  });

  it("decodes base64 request bodies", async () => {
    const response = await handler(
      albEvent({
        body: Buffer.from(ASK).toString("base64"),
        isBase64Encoded: true,
      }),
    );

    expect(response.statusCode).toBe(200);
  });

  it("rejects a request without a body", async () => {
    const response = await handler(albEvent());

    expect(response.statusCode).toBe(400);
  });

  it("rejects GET instead of opening an endless stream", async () => {
    const response = await handler(albEvent({ method: "GET" }));

    expect(response).toMatchObject({
      statusCode: 405,
      headers: { allow: "POST" },
    });
  });
});
