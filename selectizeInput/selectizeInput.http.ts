/**
 * Web Val: HTTP real, query params, body JSON, respuesta JSON (schema estable).
 * Flujo: R/Python → Web Val → JSON → Widget reutilizable.
 * Sin imports relativos (Val Town = val aislado).
 */
import { Hono, type Context } from "https://esm.sh/hono@4.6.12";

// --- Contrato de entrada (lo que envían R/Python) ---
type RawChoices =
  | string[]
  | Array<{ value: string; label?: string }>
  | Record<string, string>;

interface RawInput {
  inputId?: string | null;
  choices: RawChoices;
  selected?: string | string[] | null;
  min_items?: number | null;
  max_items?: number | null;
}

// --- Modelo interno (después de normalizar) ---
interface NormalizedModel {
  inputId: string;
  options: Array<{ value: string; label: string }>;
  selected: string[];
  min_items: number;
  max_items: number;
}

// --- Schema estable de respuesta API (JSON) ---
interface ApiOption {
  value: string;
  label: string;
  selected: boolean;
}

interface ApiSuccessData {
  inputId: string;
  options: ApiOption[];
  min_items: number;
  max_items: number;
}

// --- Normalización ---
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

function normalize(raw: RawInput): NormalizedModel {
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
  return { inputId, options, selected, min_items, max_items };
}

// --- Validación ---
function validate(
  model: NormalizedModel
): { ok: true; model: NormalizedModel } | { ok: false; error: { code: string; message: string } } {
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

// --- Modelo interno → JSON estable para el widget ---
function toApiData(model: NormalizedModel): ApiSuccessData {
  const selectedSet = new Set(model.selected);
  return {
    inputId: model.inputId,
    options: model.options.map((o) => ({
      value: o.value,
      label: o.label,
      selected: selectedSet.has(o.value),
    })),
    min_items: model.min_items,
    max_items: model.max_items,
  };
}

// --- Parse: query params (GET) o body (POST) ---
async function parseRequest(c: Context): Promise<RawInput | Response> {
  const req = c.req;
  if (req.method === "POST") {
    try {
      const body = (await req.json()) as unknown;
      if (body === null || typeof body !== "object") {
        return jsonResponse(
          { ok: false, error: { code: "INVALID_BODY", message: "Body must be a JSON object with at least 'choices'." } },
          400
        );
      }
      if (!("choices" in body)) {
        return jsonResponse(
          { ok: false, error: { code: "MISSING_CHOICES", message: "Field 'choices' is required." } },
          400
        );
      }
      return body as RawInput;
    } catch {
      return jsonResponse(
        { ok: false, error: { code: "PARSE_ERROR", message: "Invalid JSON body." } },
        400
      );
    }
  }
  const url = new URL(req.url);
  const inputId = url.searchParams.get("inputId") ?? undefined;
  const choicesParam = url.searchParams.get("choices");
  const selectedParam = url.searchParams.get("selected");
  const min_items = url.searchParams.get("min_items");
  const max_items = url.searchParams.get("max_items");
  let choices: RawChoices;
  try {
    choices = choicesParam ? JSON.parse(choicesParam) : ["A", "B", "C"];
  } catch {
    return jsonResponse(
      { ok: false, error: { code: "PARSE_ERROR", message: "Query 'choices' must be valid JSON (array or object)." } },
      400
    );
  }
  let selected: string | string[] | undefined;
  if (selectedParam != null && selectedParam !== "") {
    try {
      const parsed = JSON.parse(selectedParam);
      selected = typeof parsed === "string" ? parsed : Array.isArray(parsed) ? parsed : undefined;
    } catch {
      selected = selectedParam;
    }
  }
  return {
    inputId: inputId || null,
    choices,
    selected: selected ?? null,
    min_items: min_items != null ? Number(min_items) : null,
    max_items: max_items != null ? Number(max_items) : null,
  };
}

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

// --- Handler API: parse → normalize → validate → JSON ---
async function apiHandler(c: Context): Promise<Response> {
  const parsed = await parseRequest(c);
  if (parsed instanceof Response) return parsed;
  const model = normalize(parsed);
  const result = validate(model);
  if (!result.ok) {
    return jsonResponse({ ok: false, error: result.error }, 400);
  }
  const data = toApiData(result.model);
  return jsonResponse({ ok: true, data }, 200);
}

// --- App: HTTP real, escalable a más rutas (UI, etc.) ---
const app = new Hono();

app.onError((err) => {
  throw err;
});

app.get("/", apiHandler);
app.post("/", apiHandler);
app.get("/api/selectize", apiHandler);
app.post("/api/selectize", apiHandler);

export default async function (req: Request): Promise<Response> {
  return app.fetch(req);
}
