import type { NormalizedModel, RenderModel } from "../shared/types.ts";

/**
 * Prepara datos para la UI: marca qué opciones están seleccionadas
 * para evitar lógica condicional en el render.
 */
export function toRenderModel(model: NormalizedModel): RenderModel {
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

/**
 * Genera HTML autocontenido: estructura clara, sin estado global ni dependencias externas.
 * Usa atributos data- para integración con clientes (R/Python) si lo necesitan.
 */
export function renderHtml(render: RenderModel): string {
  const optionsHtml = render.options
    .map(
      (o) =>
        `<option value="${escapeHtml(o.value)}"${o.selected ? " selected" : ""}>${escapeHtml(o.label)}</option>`
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Selectize – ${escapeHtml(render.inputId)}</title>
  <style>
    .selectize-widget { font-family: system-ui, sans-serif; font-size: 14px; }
    .selectize-widget select { min-width: 200px; padding: 6px 8px; border: 1px solid #ccc; border-radius: 4px; }
    .selectize-widget label { display: block; margin-bottom: 4px; font-weight: 500; }
  </style>
</head>
<body>
  <div class="selectize-widget" data-input-id="${escapeHtml(render.inputId)}" data-min-items="${render.min_items}" data-max-items="${render.max_items}">
    <label for="${escapeHtml(render.inputId)}">Selection</label>
    <select id="${escapeHtml(render.inputId)}" name="${escapeHtml(render.inputId)}" multiple>
${optionsHtml}
    </select>
  </div>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
