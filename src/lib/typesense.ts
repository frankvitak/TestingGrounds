import { Client } from "typesense";

let client: Client | null = null;

export function getTypesenseClient(): Client {
  if (!client) {
    client = new Client({
      nodes: [
        {
          host: process.env.TYPESENSE_HOST!,
          port: parseInt(process.env.TYPESENSE_PORT || "443"),
          protocol: (process.env.TYPESENSE_PROTOCOL || "https") as "https" | "http",
        },
      ],
      apiKey: process.env.TYPESENSE_API_KEY!,
      additionalHeaders: {
        "X-TS-AUTH": process.env.TYPESENSE_HEADER_AUTH!,
      },
      connectionTimeoutSeconds: 5,
    });
  }
  return client;
}
