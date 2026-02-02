import type { NormalizedModel, ValidationError } from "../shared/types.ts";

/**
 * Resultado de validación: ok con modelo o error con mensaje claro.
 */
export type ValidationResult =
  | { ok: true; model: NormalizedModel }
  | { ok: false; error: ValidationError };

/**
 * Reglas de negocio mínimas: coherencia min/max y selección válida.
 * Errores tempranos y claros.
 */
export function validate(model: NormalizedModel): ValidationResult {
  if (model.min_items > model.max_items) {
    return {
      ok: false,
      error: {
        code: "MIN_MAX_INCOHERENT",
        message: `min_items (${model.min_items}) cannot be greater than max_items (${model.max_items}).`,
      },
    };
  }

  if (model.max_items === 0 && model.selected.length > 0) {
    return {
      ok: false,
      error: {
        code: "NO_SELECTION_ALLOWED",
        message: "When max_items is 0, no items may be selected.",
      },
    };
  }

  if (model.max_items > model.options.length) {
    return {
      ok: false,
      error: {
        code: "MAX_EXCEEDS_OPTIONS",
        message: `max_items (${model.max_items}) cannot exceed number of choices (${model.options.length}).`,
      },
    };
  }

  const invalid = model.selected.filter((v) => !model.options.some((o) => o.value === v));
  if (invalid.length > 0) {
    return {
      ok: false,
      error: {
        code: "INVALID_SELECTION",
        message: `Selected value(s) not in choices: ${invalid.join(", ")}.`,
      },
    };
  }

  if (model.selected.length < model.min_items) {
    return {
      ok: false,
      error: {
        code: "BELOW_MIN_ITEMS",
        message: `At least ${model.min_items} item(s) must be selected; got ${model.selected.length}.`,
      },
    };
  }

  if (model.selected.length > model.max_items) {
    return {
      ok: false,
      error: {
        code: "ABOVE_MAX_ITEMS",
        message: `At most ${model.max_items} item(s) may be selected; got ${model.selected.length}.`,
      },
    };
  }

  return { ok: true, model };
}
