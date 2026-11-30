import axios from "axios";

import { appState, setAuthToken } from "./appState";
import { getAuthToken } from "./authToken";
import { makeToBeLocalizedText, ToBeLocalizedText } from "./locales";

export interface ApiResponse<T> {
  requestError?: ToBeLocalizedText;
  errorCode?: string;
  response?: T;
  remaining?: number;
}

async function request<T>(
  path: string,
  method: "get" | "post",
  params?: any,
  body?: any,
  recaptchaToken?: string,
  transfer?: "upload" | "download"
): Promise<ApiResponse<T>> {
  let response: any;
  const requestToken = appState.token;
  try {
    response = await axios(window.apiEndpoint + "api/" + path, {
      withCredentials: true,
      method: method,
      params: params,
      data: transfer === "upload" ? body : body && JSON.stringify(body),
      responseType: transfer === "download" ? "blob" : undefined,
      headers: {
        "Content-Type": transfer === "upload" ? "application/octet-stream" : "application/json",
        Authorization: requestToken && `Bearer ${requestToken}`,
        ...(recaptchaToken ? { "X-Recaptcha-Token": recaptchaToken } : {})
      },
      validateStatus: () => true
    });
  } catch (e) {
    console.error(e);
    return {
      requestError: makeToBeLocalizedText("common.request_error.unknown", { text: e.message })
    };
  }

  if (response.status < 200 || response.status >= 300) {
    if (transfer === "download") {
      try {
        response.data = await new Response(response.data).json();
      } catch {
        response.data = undefined;
      }
    }
    const errorCode =
      typeof response.data?.message === "string" && /^HACK_[A-Z_]+$/.test(response.data.message)
        ? (response.data.message as string)
        : undefined;
    try {
      console.log("response.data:", response.data);
    } catch (e) {
      console.log("response:", response);
    }

    if (
      response.status === 401 &&
      response.data?.message === "login required" &&
      requestToken &&
      getAuthToken() === requestToken
    ) {
      setAuthToken("");
      location.reload();
    }

    if ([400, 401, 403, 429, 500, 502, 503, 504].includes(response.status))
      return {
        errorCode,
        requestError: makeToBeLocalizedText(`common.request_error.${response.status}`)
      };

    return {
      errorCode,
      requestError: makeToBeLocalizedText("common.request_error.unknown", {
        text: `${response.status} ${response.statusText}`
      })
    };
  }

  if (transfer === "download") {
    const remaining = response.headers["x-hack-download-remaining"];
    return { response: response.data, remaining: remaining == null ? undefined : Number(remaining) };
  }
  return response.data === "" ? {} : { response: response.data };
}

import * as api from "./api-generated";
export default api;

export function uploadApiFile<T>(path: string, file: File) {
  return request<T>(path, "post", null, file, undefined, "upload");
}

export function downloadApiFile(path: string, query?: Record<string, boolean>) {
  return request<Blob>(path, "get", query, undefined, undefined, "download");
}

export function createPostApi<BodyType, ResponseType>(
  path: string,
  recaptcha: true
): (requestBody: BodyType, recaptchaTokenPromise: Promise<string>) => Promise<ApiResponse<ResponseType>>;
export function createPostApi<BodyType, ResponseType>(
  path: string,
  recaptcha: false
): (requestBody: BodyType) => Promise<ApiResponse<ResponseType>>;

export function createPostApi<BodyType, ResponseType>(path: string, recaptcha: boolean) {
  return async (requestBody: BodyType, recaptchaTokenPromise?: Promise<string>): Promise<ApiResponse<ResponseType>> => {
    let recaptchaToken: string;
    try {
      recaptchaToken = await recaptchaTokenPromise;
    } catch (e) {
      return {
        requestError: makeToBeLocalizedText("common.request_error.401")
      };
    }

    return await request<ResponseType>(path, "post", null, requestBody, recaptchaToken);
  };
}

export function createGetApi<QueryType, ResponseType>(path: string) {
  return async (requestQuery: QueryType): Promise<ApiResponse<ResponseType>> => {
    return await request<ResponseType>(path, "get", requestQuery, null);
  };
}
