import type { RawInput, NormalizedModel, RawChoices } from "../shared/types.ts";

/**
 * Convierte choices heterogéneos en array de { value, label }.
 * - Vector simple: value y label iguales.
 * - Array de objetos: usa value y label (label por defecto = value).
 * - Record: entradas → value = clave, label = valor.
 */
function normalizeChoices(raw: RawChoices): Array<{ value: string; label: string }> {
  if (Array.isArray(raw)) {
    const first = raw[0];
    if (first === null || first === undefined) return [];
    if (typeof first === "string") {
      return (raw as string[]).map((s) => ({ value: String(s), label: String(s) }));
    }
    return (raw as Array<{ value: string; label?: string }>).map((o) => ({
      value: String(o.value),
      label: o.label != null ? String(o.label) : String(o.value),
    }));
  }
  if (raw !== null && typeof raw === "object") {
    return Object.entries(raw).map(([value, label]) => ({
      value: String(value),
      label: String(label),
    }));
  }
  return [];
}

/**
 * Convierte selected en array de strings; tolera null/undefined y string único.
 * No filtra por choices; la validación comprueba coherencia.
 */
function normalizeSelected(raw: RawInput["selected"]): string[] {
  if (raw == null) return [];
  if (typeof raw === "string") return raw.trim() === "" ? [] : [raw.trim()];
  if (Array.isArray(raw)) {
    return raw
      .filter((s) => s != null && String(s).trim() !== "")
      .map((s) => String(s).trim());
  }
  return [];
}

/**
 * Normaliza la entrada cruda en modelo interno estable.
 * Aplica valores por defecto y elimina ambigüedad.
 */
export function normalize(raw: RawInput): NormalizedModel {
  const options = normalizeChoices(raw.choices);
  const selected = normalizeSelected(raw.selected);

  const min_items =
    raw.min_items != null && Number.isFinite(Number(raw.min_items))
      ? Math.max(0, Math.floor(Number(raw.min_items)))
      : 0;
  const max_items =
    raw.max_items != null && Number.isFinite(Number(raw.max_items))
      ? Math.max(0, Math.floor(Number(raw.max_items)))
      : options.length;

  const inputId =
    raw.inputId != null && String(raw.inputId).trim() !== ""
      ? String(raw.inputId).trim()
      : "selectize";

  return {
    inputId,
    options,
    selected,
    min_items,
    max_items,
  };
}
