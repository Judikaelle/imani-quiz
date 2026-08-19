export const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
export const formatMultiplier = (m: number) => `×${String(m).replace(".", ",")}`;
