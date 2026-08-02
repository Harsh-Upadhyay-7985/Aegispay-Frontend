/** RFC 9457 shape every AegisPay service's @RestControllerAdvice returns. */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
}

export interface ApiError {
  status: number;
  title: string;
  detail: string;
}
