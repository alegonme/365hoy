// Both paths share the same reading and differ in their prompts and closing step.
export function getSteps(record, night, labels) {
  const steps = labels.steps;
  return [
    { label: steps[0], text: night ? labels.silenceN : labels.silenceM, seconds: 15, transition: true },
    { label: steps[1], reading: true },
    { label: steps[2], text: night ? record.reflectionN : record.reflectionM },
    { label: steps[3], text: night ? record.observeN : record.observeM, seconds: 30 },
    { label: steps[4], text: night ? record.prayerN : record.prayerM, extra: night ? record.gratitude : labels.own },
    { label: steps[5], text: labels.remain, seconds: 15 },
    { label: steps[night ? 7 : 6], text: night ? labels.close : record.intent }
  ];
}
