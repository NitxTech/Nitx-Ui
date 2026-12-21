/**
 * Values for the Connect to MCP section of General Settings.
 *
 * Nitx runs one MCP server for every product, on the same host as the Nitx API,
 * so the section works out its URL from the environment the dashboard was built
 * for instead of each dashboard passing it.
 */

/** Where the MCP server answers on the API host. */
const MCP_PATH = "/mcp";

/** The key the CLI and JSON snippets register the server under. */
export const MCP_SERVER_NAME = "nitx";

/** The name people give the connector inside their AI app. */
export const MCP_CONNECTOR_NAME = "Nitx";

/** The page in Claude where a custom connector is added. */
export const CLAUDE_CONNECTORS_URL = "https://claude.ai/customize/connectors";

/** The page in ChatGPT where a custom MCP server is added. */
export const CHATGPT_PLUGINS_URL = "https://chatgpt.com/plugins";

const trimmed = (value?: string | null): string => (value ?? "").trim();

/**
 * The Nitx API base URL for this environment: the one the host passes, then
 * NEXT_PUBLIC_API_URL, then a guess from the page's hostname.
 */
export function resolveNitxApiBaseUrl(apiUrl?: string, hostname?: string): string {
  const fromEnv =
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : undefined;
  const given = trimmed(apiUrl) || trimmed(fromEnv);
  if (given) return given;

  const host =
    hostname ?? (typeof window !== "undefined" ? window.location.hostname : "");
  if (!host) return "";
  if (host.includes(".dev.") || host === "localhost" || host === "127.0.0.1") {
    return "https://api.dev.nitx.app";
  }
  if (host.endsWith(".nitx.app")) return "https://api.nitx.app";
  if (host.endsWith(".nitx.io")) return "https://api.nitx.io";
  return "https://api.dev.nitx.app";
}

export interface ResolveMcpUrlOptions {
  /** The URL the host passed as `mcpUrl`. Wins over everything else. */
  mcpUrl?: string;
  /** The API base URL the host passed as `apiUrl`. */
  apiUrl?: string;
  /** The page's hostname. Defaults to `window.location.hostname`. */
  hostname?: string;
}

/**
 * The MCP server URL to show: the host's `mcpUrl`, then NEXT_PUBLIC_MCP_URL,
 * then the API host with `/mcp`. A path on the API URL is dropped, because the
 * server answers at the root of the host.
 */
export function resolveMcpUrl(options: ResolveMcpUrlOptions = {}): string {
  const fromProp = trimmed(options.mcpUrl);
  if (fromProp) return fromProp;

  const fromEnv = trimmed(
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_MCP_URL : undefined,
  );
  if (fromEnv) return fromEnv;

  const apiBaseUrl = resolveNitxApiBaseUrl(options.apiUrl, options.hostname);
  if (!apiBaseUrl) return "";
  try {
    return new URL(MCP_PATH, apiBaseUrl).toString();
  } catch {
    return `${apiBaseUrl.replace(/\/+$/, "")}${MCP_PATH}`;
  }
}

/** A first request that the product's MCP tools can answer. */
export function getMcpStarterPrompt(platform?: string): string {
  if (platform === "signage") {
    return "Use Nitx to list my screens and tell me which ones are offline.";
  }
  if (platform === "studio") {
    return "Use Nitx to generate an image for a summer sale campaign.";
  }
  return "Use Nitx to show my spaces and how much of my plan I have used.";
}
