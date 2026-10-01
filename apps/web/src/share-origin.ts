export function resolveShareOrigin(
  requestOrigin: string,
  configuredOrigin: string,
): string {
  const requestUrl = new URL(requestOrigin);
  const isLocal =
    requestUrl.hostname === "localhost" ||
    requestUrl.hostname.endsWith(".localhost") ||
    requestUrl.hostname === "127.0.0.1" ||
    requestUrl.hostname === "[::1]";

  return isLocal ? requestUrl.origin : new URL(configuredOrigin).origin;
}
