export const axes = ['NOTES', 'PEAK', 'SLIDE', 'HAND-TRIP', 'HOLD', 'CHORD']
export const max = 200
export const noMinimums = axes.map(() => 0)

// Called only when at least one minimum is active.
export function matchesRadar(values, minimums) {
  return minimums.every((min, i) => Number.isFinite(values?.[i]) && values[i] >= min)
}
