import { D, nonNegativeDecimal } from "./decimal.ts";
import type { Allocation } from "./types.ts";
export type Redistribution = { kind: "proportional" } | { kind: "custom"; percentages: Readonly<Record<string, string>> };

/** An isolated draft. Removing targets never deletes still-owned positions. */
export class RemovalDraft {
  #remaining: Allocation[];
  #removed: string[];
  #freed: string;
  #resolved: Allocation[] | undefined;
  #closed = false;
  #apply: (targets: readonly Allocation[]) => void;

  constructor(targets: readonly Allocation[], symbols: readonly string[], apply: (targets: readonly Allocation[]) => void) {
    this.#apply = apply;
    const selected = symbols.map(s => s.trim().toUpperCase());
    if (!selected.length || new Set(selected).size !== selected.length) throw new Error("Select distinct symbols to remove");
    for (const symbol of selected) if (!targets.some(a => a.stock.symbol === symbol)) throw new Error(`Unknown target: ${symbol}`);
    this.#remaining = targets.filter(a => !selected.includes(a.stock.symbol));
    if (!this.#remaining.length) throw new Error("Cannot remove every target: at least one investment target is required");
    this.#removed = selected;
    this.#freed = targets.filter(a => selected.includes(a.stock.symbol)).reduce((s,a) => s.plus(a.percentage), new D(0)).toFixed();
  }
  #open(): void { if (this.#closed) throw new Error("Draft is closed"); }
  preview() {
    return { removed: [...this.#removed], freedPercentage: this.#freed,
      allocations: (this.#resolved ?? this.#remaining).map(a => ({ symbol: a.stock.symbol, percentage: a.percentage })),
      ready: this.#resolved !== undefined, closed: this.#closed };
  }
  redistribute(policy: Redistribution): void {
    this.#open();
    this.#resolved = undefined;
    let next: Allocation[];
    if (policy.kind === "proportional") {
      // Largest remainder in 1e-8 percentage-point units: exact 100%, stable ties.
      const units = this.#remaining.map(a => ({ a, weight: BigInt(new D(a.percentage).times(100000000).toFixed(0)) }));
      const sum = units.reduce((s,r) => s+r.weight, 0n);
      if (sum === 0n) throw new Error("Remaining weights are zero; choose custom percentages");
      const rows = units.map(r => ({ ...r, value: r.weight*10000000000n/sum, remainder: r.weight*10000000000n%sum }));
      let left = 10000000000n-rows.reduce((s,r) => s+r.value,0n);
      const priority = [...rows].sort((a,b) => a.remainder===b.remainder ? (a.a.stock.symbol<b.a.stock.symbol ? -1 : 1) : a.remainder>b.remainder ? -1 : 1);
      for (const row of priority) { if (left===0n) break; row.value++; left--; }
      next = rows.map(r => ({ stock:r.a.stock, percentage:new D(r.value.toString()).div(100000000).toFixed() }));
    } else {
      const entries = Object.entries(policy.percentages);
      if (entries.length !== this.#remaining.length || entries.some(([s]) => !this.#remaining.some(a => a.stock.symbol===s))) throw new Error("Provide exactly the remaining symbols");
      next = this.#remaining.map(a => ({ stock:a.stock, percentage:nonNegativeDecimal(policy.percentages[a.stock.symbol]!,"Percentage").toFixed() }));
      if (next.some(a => new D(a.percentage).gt(100)) || !next.reduce((s,a) => s.plus(a.percentage),new D(0)).eq(100)) throw new Error("Percentages must total exactly 100%");
    }
    this.#resolved = next;
  }
  commit(confirmed: boolean): void {
    this.#open();
    if (confirmed !== true) throw new Error("Explicit save confirmation required");
    if (!this.#resolved) throw new Error("Choose how to redistribute before saving");
    this.#apply(this.#resolved);
    this.#closed = true;
  }
  cancel(): void { this.#open(); this.#closed = true; }
}
