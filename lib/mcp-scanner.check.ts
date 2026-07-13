import assert from "node:assert";
import { parseMcpConfig } from "./mcp-scanner";

const sample = {
  mcpServers: {
    fs: { command: "npx", args: ["-y", "server-filesystem"] },
    web: { url: "https://example.com/mcp", type: "sse" },
    off: { command: "x", enabled: false },
  },
};
const r = parseMcpConfig(sample, "/tmp/mcp.json", "cursor", "global");
assert.equal(r.length, 3);
assert.equal(r.find((x) => x.name === "fs")!.transport, "stdio");
assert.equal(r.find((x) => x.name === "web")!.transport, "sse");
assert.equal(r.find((x) => x.name === "off")!.enabled, false);
console.log("OK mcp parser");
