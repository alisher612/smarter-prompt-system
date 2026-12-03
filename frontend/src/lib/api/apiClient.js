
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export class ApiClientError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.errors = errors;
  }
}

async function apiRequest(endpoint, options = {}) {
  if (!API_BASE_URL) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  const {
    method = "GET",
    body,
    headers = {},
    signal,
  } = options;

  const requestHeaders = {
    Accept: "application/json",
    ...headers,
  };

  const requestOptions = {
    method,
    credentials: "include",
    headers: requestHeaders,
    signal,
  };

  if (body !== undefined) {
    if (body instanceof FormData) {
      requestOptions.body = body;
    } else {
      requestHeaders["Content-Type"] = "application/json";
      requestOptions.body = JSON.stringify(body);
    }
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, requestOptions);
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    throw new Error(
      "Unable to connect to the server. Please check your connection and try again."
    );
  }

  const responseText = await response.text();

  let result = {};

  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      throw new ApiClientError(
        "The server returned an invalid response.",
        response.status
      );
    }
  }

  if (!response.ok || result.success === false) {
    const message =
      result.message || "Something went wrong. Please try again.";

    if (response.status === 503 && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("sps:maintenance", {
          detail: { message },
        })
      );
    }

    throw new ApiClientError(
      message,
      response.status,
      result.errors || []
    );
  }

  return result;
}

export default apiRequest;
