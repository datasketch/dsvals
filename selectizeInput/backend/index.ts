import { Hono } from "https://esm.sh/hono@4.6.12";
import type { RawInput } from "../shared/types.ts";
import { normalize } from "./normalize.ts";
import { validate } from "./validate.ts";
import { toRenderModel, renderHtml } from "./render.ts";

const app = new Hono();

app.onError((err, c) => {
  throw err;
});

/**
 * orquestador HTTP (Hono)
 * Widget selector: request → parse → normalize → validate → render → response.
 * POST /widget: body JSON (RawInput).
 * GET /widget: query params para pruebas (choices como JSON string, etc.).
 */
app.all("/widget", async (c) => {
  let raw: RawInput;

  if (c.req.method === "POST") {
    try {
      const body = await c.req.json<unknown>();
      if (body === null || typeof body !== "object") {
        return c.json(
          { code: "INVALID_BODY", message: "Body must be a JSON object with at least 'choices'." },
          400
        );
      }
      if (!("choices" in body)) {
        return c.json(
          { code: "MISSING_CHOICES", message: "Field 'choices' is required." },
          400
        );
      }
      raw = body as RawInput;
    } catch {
      return c.json(
        { code: "PARSE_ERROR", message: "Invalid JSON body." },
        400
      );
    }
  } else {
    const inputId = c.req.query("inputId") ?? undefined;
    const choicesParam = c.req.query("choices");
    const selectedParam = c.req.query("selected");
    const min_items = c.req.query("min_items");
    const max_items = c.req.query("max_items");

    let choices: RawInput["choices"];
    try {
      choices = choicesParam ? JSON.parse(choicesParam) : ["A", "B", "C"];
    } catch {
      return c.json(
        { code: "PARSE_ERROR", message: "Query 'choices' must be valid JSON (array or object)." },
        400
      );
    }

    let selected: string | string[] | undefined;
    if (selectedParam !== undefined) {
      try {
        const parsed = JSON.parse(selectedParam);
        selected = typeof parsed === "string" ? parsed : Array.isArray(parsed) ? parsed : undefined;
      } catch {
        selected = selectedParam;
      }
    }

    raw = {
      inputId: inputId || null,
      choices,
      selected: selected ?? null,
      min_items: min_items != null ? Number(min_items) : null,
      max_items: max_items != null ? Number(max_items) : null,
    };
  }

  const model = normalize(raw);
  const result = validate(model);

  if (!result.ok) {
    return c.json({ code: result.error.code, message: result.error.message }, 400);
  }

  const renderModel = toRenderModel(result.model);
  const html = renderHtml(renderModel);

  return c.html(html);
});

export { app };
