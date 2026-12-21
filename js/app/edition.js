export let edition = null;
export let copy = null;
export let content = null;

export function useEdition(chosen) {
  edition = chosen;
  copy = chosen.copy;
  content = chosen.content;
}

export const featureParts = (hook, ...args) => edition.features.flatMap((feature) => feature[hook]?.(...args) ?? []);

export const anyFeature = (hook, ...args) => edition.features.some((feature) => feature[hook]?.(...args));
