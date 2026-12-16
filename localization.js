import { copy as guideCopy } from './content.js';
import { journeyCopy } from './journey.js';
import { upgradeCopy } from './upgrade-content.js';
import { progressCopy } from './progress-content.js';

export const copy = {};
for (const language of ['ru', 'zh']) {
  const words = { ...guideCopy[language], ...journeyCopy[language], ...upgradeCopy[language], ...progressCopy[language] };
  words.problems = {
    ...words.problems,
    unknown: {
      title: words.unknownTitle, first: words.unknownFirst,
      steps: words.unknownSteps, phrase: 'unknown',
    },
  };
  words.problems.declined = { ...words.problems.declined, phrase: 'declined' };
  copy[language] = words;
}
