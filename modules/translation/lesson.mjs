export function shuffled(list, rand = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function lesson(pool, stats, now = Date.now()) {
  const priority = (i) => (!stats[i] ? 1 : stats[i].due <= now ? 0 : 2);
  return shuffled(pool)
    .sort(
      (a, b) =>
        priority(a) - priority(b) ||
        (stats[a]?.due || 0) - (stats[b]?.due || 0),
    )
    .slice(0, 5);
}
export function review(stats, id, correct, now = Date.now()) {
  const level = correct ? Math.min(5, (stats[id]?.level || 0) + 1) : 0;
  return {
    ...stats,
    [id]: { level, due: now + [0, 1, 3, 7, 14, 30][level] * 86400000 },
  };
}
export function progress(p, score, now = new Date()) {
  const day =
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  return {
    ...p,
    xp: p.xp + score,
    streak: p.day === day ? p.streak : p.day === day - 1 ? p.streak + 1 : 1,
    day,
    rounds: p.rounds + 1,
  };
}
