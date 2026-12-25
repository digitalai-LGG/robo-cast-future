import { useId } from "react";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Table2, Trash2, X } from "lucide-react";

export type SpecRow = { label: string; value: string };
export type SpecTable = {
  title: string;
  columns: string[];
  rows: Array<{ label: string; values: string[] }>;
  sourceUrl?: string;
  note?: string;
};

const cellInput =
  "w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-brand/30 transition focus:border-brand focus:ring-2";
const iconButton =
  "grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-brand hover:text-brand disabled:opacity-30";
const addButton =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-brand/50 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-brand transition hover:bg-brand/10";
const resetButton =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground transition hover:border-brand hover:text-brand";

function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function toSpecRows(value: unknown): SpecRow[] {
  if (typeof value === "string") {
    try {
      return toSpecRows(JSON.parse(value));
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({ label: String(item.label ?? ""), value: String(item.value ?? "") }));
}

export function toSpecTables(value: unknown): SpecTable[] {
  if (typeof value === "string") {
    try {
      return toSpecTables(JSON.parse(value));
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => {
      const columns = Array.isArray(item.columns) ? item.columns.map(String) : [];
      return {
        title: String(item.title ?? ""),
        columns,
        rows: Array.isArray(item.rows)
          ? item.rows
              .filter(
                (row): row is Record<string, unknown> => Boolean(row) && typeof row === "object",
              )
              .map((row) => {
                const values = Array.isArray(row.values) ? row.values.map(String) : [];
                return {
                  label: String(row.label ?? ""),
                  values: columns.map((_, index) => values[index] ?? ""),
                };
              })
          : [],
        ...(item.sourceUrl ? { sourceUrl: String(item.sourceUrl) } : {}),
        ...(item.note ? { note: String(item.note) } : {}),
      };
    });
}

/** Removes blank rows and fills empty cells, so the public page never drops a table. */
export function cleanSpecRows(rows: SpecRow[]) {
  return rows
    .map((row) => ({ label: row.label.trim(), value: row.value.trim() }))
    .filter((row) => row.label && row.value);
}

export function cleanSpecTables(tables: SpecTable[]): { tables: SpecTable[]; error?: string } {
  const cleaned: SpecTable[] = [];
  for (const [index, table] of tables.entries()) {
    const title = table.title.trim();
    const columns = table.columns.map((column) => column.trim());
    const rows = table.rows
      .map((row) => ({
        label: row.label.trim(),
        values: columns.map((_, cellIndex) => (row.values[cellIndex] ?? "").trim() || "—"),
      }))
      .filter((row) => row.label);
    if (!title && rows.length === 0) continue;
    if (!title) return { tables, error: `Specification table ${index + 1} needs a title.` };
    if (columns.length === 0 || columns.some((column) => !column)) {
      return { tables, error: `Every column in “${title}” needs a name.` };
    }
    if (rows.length === 0) return { tables, error: `“${title}” needs at least one row.` };
    cleaned.push({
      title,
      columns,
      rows,
      ...(table.sourceUrl?.trim() ? { sourceUrl: table.sourceUrl.trim() } : {}),
      ...(table.note?.trim() ? { note: table.note.trim() } : {}),
    });
  }
  return { tables: cleaned };
}

export function SpecListEditor({
  label,
  rows,
  onChange,
  hint,
  isDefault,
  onReset,
}: {
  label: string;
  rows: SpecRow[];
  onChange: (rows: SpecRow[]) => void;
  hint?: string;
  isDefault?: boolean;
  onReset?: () => void;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          id={id}
          className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground"
        >
          {label}
        </p>
        {isDefault !== undefined && (
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.14em] ${isDefault ? "border-border text-muted-foreground" : "border-brand/40 bg-brand/10 text-brand"}`}
          >
            {isDefault ? "Default" : "Customized"}
          </span>
        )}
      </div>
      <div
        className="mt-2 rounded-2xl border border-border bg-card/60 p-3"
        role="group"
        aria-labelledby={id}
      >
        <div className="hidden grid-cols-[1.5rem_minmax(0,0.9fr)_minmax(0,1.1fr)_auto] gap-2 px-1 pb-2 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground sm:grid">
          <span>#</span>
          <span>Parameter</span>
          <span>Value</span>
          <span className="w-[6.5rem]" />
        </div>
        <ol className="grid gap-2">
          {rows.map((row, index) => (
            <li
              key={index}
              className="grid grid-cols-[1.5rem_minmax(0,1fr)] items-center gap-2 rounded-xl border border-border/70 bg-background/60 p-2 sm:grid-cols-[1.5rem_minmax(0,0.9fr)_minmax(0,1.1fr)_auto] sm:border-0 sm:bg-transparent sm:p-0"
            >
              <span className="font-mono text-[10px] text-brand/80">
                {String(index + 1).padStart(2, "0")}
              </span>
              <input
                value={row.label}
                placeholder="e.g. Payload"
                aria-label={`Parameter ${index + 1}`}
                onChange={(event) =>
                  onChange(
                    rows.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, label: event.target.value } : item,
                    ),
                  )
                }
                className={cellInput}
              />
              <input
                value={row.value}
                placeholder="e.g. 20 kg"
                aria-label={`Value ${index + 1}`}
                onChange={(event) =>
                  onChange(
                    rows.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, value: event.target.value } : item,
                    ),
                  )
                }
                className={`${cellInput} col-start-2 sm:col-start-auto`}
              />
              <div className="col-start-2 flex gap-1.5 sm:col-start-auto">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onChange(moveItem(rows, index, -1))}
                  className={iconButton}
                  aria-label="Move up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === rows.length - 1}
                  onClick={() => onChange(moveItem(rows, index, 1))}
                  className={iconButton}
                  aria-label="Move down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(rows.filter((_, itemIndex) => itemIndex !== index))}
                  className={`${iconButton} hover:border-destructive hover:text-destructive`}
                  aria-label={`Remove ${row.label || `row ${index + 1}`}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ol>
        {rows.length === 0 && (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            No specifications yet.
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChange([...rows, { label: "", value: "" }])}
            className={addButton}
          >
            <Plus className="h-3.5 w-3.5" /> Add specification
          </button>
          {onReset && isDefault === false && (
            <button type="button" onClick={onReset} className={resetButton}>
              <RotateCcw className="h-3.5 w-3.5" /> Use default
            </button>
          )}
        </div>
        {hint && <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

export function SpecTablesEditor({
  label,
  tables,
  onChange,
  hint,
  isDefault,
  onReset,
}: {
  label: string;
  tables: SpecTable[];
  onChange: (tables: SpecTable[]) => void;
  hint?: string;
  isDefault?: boolean;
  onReset?: () => void;
}) {
  function updateTable(index: number, patch: Partial<SpecTable>) {
    onChange(
      tables.map((table, tableIndex) => (tableIndex === index ? { ...table, ...patch } : table)),
    );
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          {label}
        </p>
        {isDefault !== undefined && (
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.14em] ${isDefault ? "border-border text-muted-foreground" : "border-brand/40 bg-brand/10 text-brand"}`}
          >
            {isDefault ? "Default" : "Customized"}
          </span>
        )}
      </div>
      <div className="mt-2 grid gap-3">
        {tables.map((table, tableIndex) => (
          <section
            key={tableIndex}
            className="min-w-0 rounded-2xl border border-border bg-card/60 p-3"
          >
            <div className="flex items-center gap-2">
              <Table2 className="h-4 w-4 shrink-0 text-brand" />
              <input
                value={table.title}
                placeholder="Table title, e.g. Standard wax models"
                aria-label={`Table ${tableIndex + 1} title`}
                onChange={(event) => updateTable(tableIndex, { title: event.target.value })}
                className={`${cellInput} font-semibold`}
              />
              <button
                type="button"
                onClick={() => onChange(tables.filter((_, index) => index !== tableIndex))}
                className={`${iconButton} hover:border-destructive hover:text-destructive`}
                aria-label={`Delete table ${table.title || tableIndex + 1}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-background/60">
              <table className="w-full min-w-[32rem] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border">
                    <th className="w-[34%] px-2 py-2 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                      Parameter
                    </th>
                    {table.columns.map((column, columnIndex) => (
                      <th key={columnIndex} className="px-1.5 py-1.5">
                        <div className="flex items-center gap-1">
                          <input
                            value={column}
                            placeholder={`Model ${columnIndex + 1}`}
                            aria-label={`Column ${columnIndex + 1} name`}
                            onChange={(event) =>
                              updateTable(tableIndex, {
                                columns: table.columns.map((item, index) =>
                                  index === columnIndex ? event.target.value : item,
                                ),
                              })
                            }
                            className={`${cellInput} px-2 py-1.5 text-xs font-semibold`}
                          />
                          <button
                            type="button"
                            disabled={table.columns.length <= 1}
                            onClick={() =>
                              updateTable(tableIndex, {
                                columns: table.columns.filter((_, index) => index !== columnIndex),
                                rows: table.rows.map((row) => ({
                                  ...row,
                                  values: row.values.filter((_, index) => index !== columnIndex),
                                })),
                              })
                            }
                            className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:text-destructive disabled:opacity-20"
                            aria-label={`Remove column ${column || columnIndex + 1}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      </th>
                    ))}
                    <th className="w-10 px-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateTable(tableIndex, {
                            columns: [...table.columns, ""],
                            rows: table.rows.map((row) => ({
                              ...row,
                              values: [...row.values, ""],
                            })),
                          })
                        }
                        className={iconButton}
                        aria-label="Add column"
                        title="Add model column"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-b border-border/60 last:border-0">
                      <td className="px-1.5 py-1.5">
                        <input
                          value={row.label}
                          placeholder="Parameter"
                          aria-label={`Row ${rowIndex + 1} parameter`}
                          onChange={(event) =>
                            updateTable(tableIndex, {
                              rows: table.rows.map((item, index) =>
                                index === rowIndex ? { ...item, label: event.target.value } : item,
                              ),
                            })
                          }
                          className={`${cellInput} px-2 py-1.5 text-xs`}
                        />
                      </td>
                      {table.columns.map((_, columnIndex) => (
                        <td key={columnIndex} className="px-1.5 py-1.5">
                          <input
                            value={row.values[columnIndex] ?? ""}
                            aria-label={`${row.label || `Row ${rowIndex + 1}`} value ${columnIndex + 1}`}
                            onChange={(event) =>
                              updateTable(tableIndex, {
                                rows: table.rows.map((item, index) =>
                                  index === rowIndex
                                    ? {
                                        ...item,
                                        values: table.columns.map((__, cellIndex) =>
                                          cellIndex === columnIndex
                                            ? event.target.value
                                            : (item.values[cellIndex] ?? ""),
                                        ),
                                      }
                                    : item,
                                ),
                              })
                            }
                            className={`${cellInput} px-2 py-1.5 text-xs`}
                          />
                        </td>
                      ))}
                      <td className="px-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateTable(tableIndex, {
                              rows: table.rows.filter((_, index) => index !== rowIndex),
                            })
                          }
                          className={`${iconButton} h-7 w-7 hover:border-destructive hover:text-destructive`}
                          aria-label={`Remove row ${row.label || rowIndex + 1}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <input
                value={table.note ?? ""}
                placeholder="Note under the table (optional)"
                aria-label="Table note"
                onChange={(event) => updateTable(tableIndex, { note: event.target.value })}
                className={`${cellInput} text-xs`}
              />
              <input
                value={table.sourceUrl ?? ""}
                placeholder="Source URL (optional)"
                aria-label="Table source URL"
                onChange={(event) => updateTable(tableIndex, { sourceUrl: event.target.value })}
                className={`${cellInput} font-mono text-xs`}
              />
            </div>
            <button
              type="button"
              onClick={() =>
                updateTable(tableIndex, {
                  rows: [...table.rows, { label: "", values: table.columns.map(() => "") }],
                })
              }
              className={`${addButton} mt-3`}
            >
              <Plus className="h-3.5 w-3.5" /> Add row
            </button>
          </section>
        ))}
        {tables.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            No comparison tables. The public page shows the Specifications list as its table.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              onChange([
                ...tables,
                { title: "", columns: ["Model 1"], rows: [{ label: "", values: [""] }] },
              ])
            }
            className={addButton}
          >
            <Plus className="h-3.5 w-3.5" /> Add comparison table
          </button>
          {onReset && isDefault === false && (
            <button type="button" onClick={onReset} className={resetButton}>
              <RotateCcw className="h-3.5 w-3.5" /> Use default
            </button>
          )}
        </div>
        {hint && <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}
