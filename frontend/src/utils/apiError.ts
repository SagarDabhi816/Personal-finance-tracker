import axios from "axios";

export const getApiErrorMessage = (
  error: unknown,
  fallback: string,
): string => {
  if (!axios.isAxiosError<{ message?: unknown }>(error)) return fallback;

  const message = error.response?.data?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
};
