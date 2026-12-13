import axios, { AxiosError, type AxiosResponse } from "axios";
import type { ApiResponse } from "@/types/api";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    code: string,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export const apiClient = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },
});

apiClient.interceptors.request.use((config) => {
  config.headers = config.headers ?? {};
  config.headers["X-Requested-With"] = "XMLHttpRequest";

  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }

  return config;
});

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError<ApiResponse<{ fieldErrors?: Record<string, string> } | null>>) => {
    if (error.response) {
      const { status, data } = error.response;
      const requestUrl = error.config?.url ?? "";
      const isAuthCheck =
        requestUrl.includes("/auth/me") || requestUrl.includes("/auth/login");

      if (status === 401 && !isAuthCheck && unauthorizedHandler) {
        unauthorizedHandler();
      }

      const message =
        data?.message || "Request failed. Please try again.";
      const code = data?.code || "REQUEST_FAILED";
      const fieldErrors =
        data?.data &&
        typeof data.data === "object" &&
        "fieldErrors" in data.data
          ? data.data.fieldErrors
          : undefined;

      return Promise.reject(
        new ApiClientError(message, status, code, fieldErrors)
      );
    }

    if (error.code === "ECONNABORTED") {
      return Promise.reject(
        new ApiClientError(
          "Request timed out. Please try again.",
          408,
          "REQUEST_TIMEOUT"
        )
      );
    }

    return Promise.reject(
      new ApiClientError(
        "Unable to reach the server. Check your connection.",
        0,
        "NETWORK_ERROR"
      )
    );
  }
);
