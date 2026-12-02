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

export const FILE_SCORE_THRESHOLDS = [0, 1, 5, 20, 100];
const MIB = 1024 ** 2;

export function fileMultiplier(bytes) {
  return Math.max(1, FILE_SCORE_THRESHOLDS.findLastIndex((minimum) => bytes >= minimum * MIB) + 1);
}

export function formatScoringSize(bytes) {
  if (bytes < 1024) return `${bytes.toLocaleString()} B`;
  const [divisor, unit] = bytes < MIB ? [1024, 'KiB'] : [MIB, 'MiB'];
  const size = Math.floor(bytes / divisor * 100) / 100;
  return `${size.toLocaleString()} ${unit}`;
}

export function formatDistance(world, amount) {
  const { unit, singular } = WORLDS[world];
  return `${amount.toLocaleString()} ${amount === 1 && singular ? singular : unit}`;
}

export function journeyAt(world, amount) {
  const { milestones } = WORLDS[world];
  const nextIndex = milestones.findIndex(([threshold]) => threshold > amount);
  const [start, stage] = milestones.at(nextIndex === -1 ? -1 : nextIndex - 1);
  const next = milestones[nextIndex];
  const point = world === 'atlas' ? `Year ${(amount + 1).toLocaleString()}` : formatDistance(world, amount);
  return {
    point,
    stage,
    next: next?.[1],
    percent: next ? Math.round((amount - start) / (next[0] - start) * 100) : 100,
  };
}
