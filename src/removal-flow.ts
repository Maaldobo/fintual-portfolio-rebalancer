import type { Portfolio } from "./portfolio.ts";
export type Ask = (question: string) => Promise<string>;
/** User interaction belongs here, not inside the allocation arithmetic. */
export async function removalFlow(portfolio: Portfolio, ask: Ask, persist?: (data: unknown) => Promise<void>): Promise<boolean> {
  const original = portfolio.configuration();
  const symbols = (await ask("¿Qué símbolos deseas quitar del objetivo? Sepáralos por comas: ")).split(",").map(s=>s.trim());
  if ((await ask(`¿Confirmas quitar ${symbols.join(", ")} del objetivo? [si/no]: `)).trim().toLowerCase() !== "si") return false;
  const draft = portfolio.beginRemoval(symbols);
  try {
    for (;;) {
      const mode = (await ask(`Se liberan ${draft.preview().freedPercentage} puntos porcentuales. ¿Cómo repartirlos? [proporcional/manual/cancelar]: `)).trim().toLowerCase();
      if (mode === "cancelar") { draft.cancel(); return false; }
      if (mode !== "proporcional" && mode !== "manual") continue;
      try {
        if (mode === "proporcional") draft.redistribute({ kind:"proportional" });
        else {
          const percentages: Record<string,string> = {};
          for (const row of draft.preview().allocations) percentages[row.symbol] = (await ask(`Nuevo porcentaje total para ${row.symbol}: `)).trim();
          draft.redistribute({ kind:"custom", percentages });
        }
        break;
      } catch (error) { await ask(`No se puede guardar: ${(error as Error).message}. Pulsa Enter para corregir: `); }
    }
    const final = draft.preview().allocations.map(a=>`${a.symbol} ${a.percentage}%`).join(", ");
    if ((await ask(`Distribución nueva: ${final}. ¿Guardar esta configuración? [si/no]: `)).trim().toLowerCase() !== "si") { draft.cancel(); return false; }
    draft.commit(true);
    if (persist) {
      try {
        await persist(portfolio.snapshot());
      } catch (error) { portfolio.configure(original.positions, original.allocations); throw error; }
    }
    return true;
  } catch (error) { if (!draft.preview().closed) draft.cancel(); throw error; }
}
