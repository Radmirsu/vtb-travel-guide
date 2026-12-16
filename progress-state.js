// Keep the v2 preference format; completed answers and checklist entries from
// existing installations are read without a schema migration or reset.
export function restoreJourney(saved, stages) {
  const index = Number.isInteger(saved?.index) && saved.index >= 0 && saved.index < stages.length ? saved.index : 0;
  const answers = stages.map((stage, i) => {
    const answer = saved?.answers?.[i];
    return Number.isInteger(answer) && answer >= 0 && answer < stage.options.length ? answer : null;
  });
  return { index, answers };
}

export function journeyState(stages, answers, index) {
  const passed = stages.map((stage, i) => answers[i] === stage.correct);
  return {
    done: passed.filter(Boolean).length,
    finished: passed.every(Boolean),
    currentPassed: passed[index],
    states: passed.map((complete, i) => complete ? 'done' : i === index ? 'current' : 'ahead'),
  };
}
