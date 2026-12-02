export const WORLDS = {
  sea: {
    icon: 'anchor', prompt: 'Release to dive',
    metric: 'Dive depth', step: 25, unit: 'm',
    milestones: [[0, 'Sunlit waters'], [200, 'Twilight zone'], [1000, 'Midnight zone'], [4000, 'The abyss']],
  },
  atlas: {
    icon: 'clock', prompt: 'Release to travel through time',
    metric: 'Time travelled', step: 100, unit: 'years',
    milestones: [[0, 'Ancient world'], [500, 'Medieval era'], [1450, 'Age of print'], [1750, 'Industrial age'], [1900, 'Modern era'], [1990, 'Digital age'], [2050, 'The future']],
  },
  snake: {
    icon: 'wave', prompt: 'Release to grow the trail',
    metric: 'Trail length', step: 1, unit: 'cells', singular: 'cell',
    milestones: [[0, 'Starting tile'], [4, 'First bend'], [12, 'Crossing the arena'], [25, 'Full circuit']],
  },
  blocks: {
    icon: 'box', prompt: 'Release to stack a block',
    metric: 'Tower height', step: 1, unit: 'blocks', singular: 'block',
    milestones: [[0, 'Ground level'], [4, 'First floor'], [12, 'Lookout'], [25, 'Above the clouds']],
  },
  arcade: {
    icon: 'star', prompt: 'Release to score',
    metric: 'Arcade score', step: 100, unit: 'points',
    milestones: [[0, 'Round 1'], [500, 'Round 2'], [1500, 'Round 3'], [3000, 'Bonus round']],
  },
  space: {
    icon: 'plane', prompt: 'Release to launch',
    metric: 'Distance flown', step: 250, unit: 'km',
    milestones: [[0, 'Launchpad'], [250, 'Low orbit'], [2000, 'Beyond low orbit'], [35_000, 'High orbit']],
  },
  farm: {
    icon: 'food', prompt: 'Release to plant a row',
    metric: 'Rows planted', step: 1, unit: 'rows', singular: 'row',
    milestones: [[0, 'Seedbed'], [3, 'Kitchen garden'], [10, 'Market garden'], [25, 'Full field']],
  },
};

// [File size in MiB, base reward multiplier], with interpolation between sizes.
export const FILE_SCORE_CURVE = [[0, 1], [1, 1.5], [5, 2], [12, 3], [25, 4], [100, 5]];
export const MAX_FILE_MULTIPLIER = FILE_SCORE_CURVE.at(-1)[1];
const MIB = 1024 ** 2;
const STEP_PRECISION = 100;

export function stepUnits(steps = 0) {
  return Math.round(steps * STEP_PRECISION);
}

export function stepsFromUnits(units) {
  return units / STEP_PRECISION;
}

export function journeyAmount(world, steps) {
  return stepsFromUnits(stepUnits(steps) * WORLDS[world].step);
}

export function fileMultiplier(bytes) {
  const size = Math.max(0, bytes || 0) / MIB;
  const upperIndex = FILE_SCORE_CURVE.findIndex(([limit]) => limit > size);
  if (upperIndex === -1) return MAX_FILE_MULTIPLIER;
  const [lower, from] = FILE_SCORE_CURVE[upperIndex - 1];
  const [upper, to] = FILE_SCORE_CURVE[upperIndex];
  const scaled = from + (to - from) * (size - lower) / (upper - lower);
  return stepsFromUnits(stepUnits(scaled));
}

export function formatScoringSize(bytes) {
  if (bytes < 1024) return `${bytes.toLocaleString()} B`;
  const [divisor, unit] = bytes < MIB ? [1024, 'KiB'] : [MIB, 'MiB'];
  const size = Math.floor(bytes / divisor * 100) / 100;
  return `${size.toLocaleString()} ${unit}`;
}

export function formatDistance(world, amount) {
  const { unit, singular } = WORLDS[world];
  return `${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${amount === 1 && singular ? singular : unit}`;
}

export function formatMultiplier(steps) {
  return `×${steps.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export function journeyPoint(world, amount) {
  return world === 'atlas' ? `Year ${(amount + 1).toLocaleString()}` : formatDistance(world, amount);
}

export function milestonesReached(world, from, to) {
  return WORLDS[world].milestones
    .filter(([amount]) => amount > from && amount <= to)
    .map(([, name]) => name);
}

export function journeyAt(world, amount) {
  const { milestones } = WORLDS[world];
  const nextIndex = milestones.findIndex(([threshold]) => threshold > amount);
  const index = nextIndex === -1 ? milestones.length - 1 : nextIndex - 1;
  const [start, stage] = milestones[index];
  const next = milestones[nextIndex];
  const progress = next ? (amount - start) / (next[0] - start) : 0;
  return {
    point: journeyPoint(world, amount),
    stage,
    next: next?.[1],
    remaining: next ? next[0] - amount : 0,
    percent: 100 * (index + progress) / (milestones.length - 1),
  };
}
