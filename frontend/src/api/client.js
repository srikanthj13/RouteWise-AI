import { invokeSidecarApi } from "../platform/backendBridge";

async function request(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const normalizedPath = path.startsWith("/api/v1") ? path : `/api/v1${path}`;
  let parsedBody = null;
  if (typeof options.body === "string" && options.body.trim()) {
    parsedBody = JSON.parse(options.body);
  } else if (options.body && typeof options.body === "object") {
    parsedBody = options.body;
  }
  return invokeSidecarApi(method, normalizedPath, parsedBody);
}

export default request;
