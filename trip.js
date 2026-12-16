export const fundKeys = ['rub', 'yuan', 'card'];
export const taskKeys = ['carrier', 'reserve', 'memo'];

export function buildPlan(words, stage, funds, cardStatus = 'unchecked') {
  const has = key => funds.includes(key);
  const usableCard = has('card') && cardStatus === 'confirmed';
  const primaryKey = has('rub') ? 'rub' : usableCard ? 'card' : has('yuan') ? 'yuan' : has('card') ? 'card' : 'none';
  const primary = primaryKey === 'card' ? words.cardPlans[cardStatus] : words.plan[primaryKey];
  let backup = words.cardPlans.noReady;
  if (primaryKey === 'rub' && usableCard) backup = words.cardPlans.backup;
  else if (primaryKey !== 'yuan' && has('yuan')) backup = words.plan.backupYuan;
  const confirmation = [words.plan.confirmBase];
  if (has('card')) confirmation.push(words.plan.confirmCard);
  if (has('yuan')) confirmation.push(words.plan.confirmYuan);
  return { timing: words.stageIntro[stage === 'airport' ? 'arrival' : stage], primary, backup, confirmation };
}
