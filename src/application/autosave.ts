export const AUTOSAVE_DELAY = 300;

export function createAutosave(save: () => void, delay = AUTOSAVE_DELAY) {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const cancel = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  const flush = () => {
    if (timer === null) return;
    cancel();
    save();
  };
  const schedule = () => {
    cancel();
    timer = setTimeout(flush, delay);
  };

  return { schedule, flush, cancel };
}
