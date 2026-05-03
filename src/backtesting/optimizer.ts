export interface OptimizationResult<TParameters extends Record<string, number>> {
  parameters: TParameters;
  score: number;
}

export class Optimizer {
  gridSearch<TParameters extends Record<string, number>>(
    grid: Record<keyof TParameters, number[]>,
    evaluate: (parameters: TParameters) => number
  ): OptimizationResult<TParameters> {
    const entries = Object.entries(grid) as Array<[keyof TParameters, number[]]>;
    let best: OptimizationResult<TParameters> | null = null;

    const walk = (index: number, current: Partial<TParameters>): void => {
      if (index === entries.length) {
        const parameters = current as TParameters;
        const score = evaluate(parameters);
        if (!best || score > best.score) {
          best = { parameters, score };
        }
        return;
      }
      const [key, values] = entries[index] as [keyof TParameters, number[]];
      for (const value of values) {
        walk(index + 1, { ...current, [key]: value });
      }
    };

    walk(0, {});
    if (!best) {
      throw new Error("Optimizer received an empty parameter grid");
    }
    return best;
  }
}
