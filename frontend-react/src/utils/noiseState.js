// How loud a room is, compared with the limit its staff have set.
// The page takes its colour from the key and its words from the label.

// A room is quiet below this share of its limit
const QUIET_SHARE = 0.7;

export const noiseState = (level, limit) => {
  if (level === null) return { key: 'waiting', label: 'Waiting' };
  if (level > limit) return { key: 'loud', label: 'Too loud' };
  if (level >= limit * QUIET_SHARE) return { key: 'lively', label: 'Lively' };
  return { key: 'quiet', label: 'Quiet' };
};

// Where a level stands between two others, from 0 to 1
export const shareBetween = (level, low, high) =>
  Math.min(1, Math.max(0, (level - low) / (high - low)));
