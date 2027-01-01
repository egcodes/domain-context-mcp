import {
  GetObjectCommand,
  ListObjectsV2Command,
  S3Client,
} from "@aws-sdk/client-s3";
import { isSupportedDocument } from "./supported-files.js";

/**
 * Loads documents from an S3 bucket, optionally limited to a key prefix.
 * Document ids are the object keys without the prefix.
 */
export class S3DocumentSource {
  constructor(bucket, prefix = "", s3Client = new S3Client({})) {
    this.bucket = bucket;
    this.prefix = prefix;
    this.s3Client = s3Client;
  }

  describe() {
    return `s3://${this.bucket}/${this.prefix}`;
  }

  async loadDocuments() {
    const keys = await this.listKeys();
    return Promise.all(
      keys.map(async (key) => {
        const response = await this.s3Client.send(
          new GetObjectCommand({ Bucket: this.bucket, Key: key }),
        );
        return {
          id: key.slice(this.prefix.length).replace(/^\/+/, ""),
          content: await response.Body.transformToString("utf-8"),
        };
      }),
    );
  }

  async listKeys() {
    const keys = [];
    let continuationToken;
    do {
      const response = await this.s3Client.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: this.prefix || undefined,
          ContinuationToken: continuationToken,
        }),
      );
      for (const object of response.Contents ?? []) {
        if (isSupportedDocument(object.Key)) {
          keys.push(object.Key);
        }
      }
      continuationToken = response.IsTruncated
        ? response.NextContinuationToken
        : undefined;
    } while (continuationToken);
    return keys.sort();
  }
}
