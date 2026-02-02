/**
 * Contrato externo: lo que R y Python pueden enviar.
 * No asume estructuras complejas; tolera NULL/None en campos opcionales.
 */

/** Choices: vector simple, array de {value, label?}, o diccionario nombrado (label por value) */
export type RawChoices =
  | string[]
  | Array<{ value: string; label?: string }>
  | Record<string, string>;

/** Entrada cruda del widget; todos los campos opcionales excepto choices */
export interface RawInput {
  inputId?: string | null;
  choices: RawChoices;
  selected?: string | string[] | null;
  min_items?: number | null;
  max_items?: number | null;
}

/**
 * Modelo interno estable después de normalización.
 * Sin ambigüedad; listo para validación y render.
 */
export interface NormalizedModel {
  inputId: string;
  options: Array<{ value: string; label: string }>;
  selected: string[];
  min_items: number;
  max_items: number;
}

/**
 * Modelo para render: opciones con flag selected para evitar lógica condicional.
 */
export interface RenderOption {
  value: string;
  label: string;
  selected: boolean;
}

export interface RenderModel {
  inputId: string;
  options: RenderOption[];
  min_items: number;
  max_items: number;
}

/** Error de validación con mensaje claro */
export interface ValidationError {
  code: string;
  message: string;
}
