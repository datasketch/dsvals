/**
 * Schema estable de la API del Web Val.
 * R / Python → Web Val (HTTP real) → JSON (este schema) → Widget reutilizable.
 */

/** Opción en la respuesta: value, label, selected (listo para render). */
export interface ApiOption {
  value: string;
  label: string;
  selected: boolean;
}

/** Payload de éxito: datos listos para que el widget renderice. */
export interface ApiSuccessData {
  inputId: string;
  options: ApiOption[];
  min_items: number;
  max_items: number;
}

/** Respuesta 200: ok + data. */
export interface ApiSuccessResponse {
  ok: true;
  data: ApiSuccessData;
}

/** Respuesta 400: ok false + error. */
export interface ApiErrorResponse {
  ok: false;
  error: { code: string; message: string };
}

export type ApiResponse = ApiSuccessResponse | ApiErrorResponse;
