import { homedir } from "node:os";
import { join } from "node:path";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { chromeAccess } from "./chrome.js";
import { FLOW_ORIGIN } from "./flow.js";
import { createServer } from "./server.js";

const project = process.env.FLOW_IMAGES_PROJECT ?? "";
const outputDir = process.env.FLOW_IMAGES_OUTPUT ?? join(homedir(), "flow-images");
const chrome = chromeAccess(outputDir);
const server = createServer({ origin: FLOW_ORIGIN, project, outputDir, getPage: chrome.getPage, armDownload: chrome.armDownload });
server.server.onclose = () => { void chrome.close().catch(() => { process.exitCode = 1; }); };
await server.connect(new StdioServerTransport());
