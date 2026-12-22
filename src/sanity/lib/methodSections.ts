export function groupMethodSteps<T>(steps: T[] | undefined, getHeading: (step: T) => string | undefined) {
  const sections: {heading?: string; start: number; steps: T[]}[] = [];
  steps?.forEach((step, index) => {
    const heading = getHeading(step)?.trim();
    const current = sections[sections.length - 1];
    if (!current || heading) {
      sections.push({heading, start: index + 1, steps: [step]});
    } else {
      current.steps.push(step);
    }
  });
  return sections;
}
