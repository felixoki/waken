export const resolution = {
  ratio: (): number => {
    const dpr = window.devicePixelRatio || 1;
    return dpr / Math.max(1, Math.floor(dpr));
  },
};
