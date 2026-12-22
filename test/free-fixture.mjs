import { aiAgent as create, estimate } from "../modules/jetgo/agent.mjs";
import { freePolicy } from "../modules/jetgo/free.mjs";
export { estimate };
// Fixtures simulate a reviewer who explicitly verified the mocked plans.
export function aiAgent(db, env, checkpoint, request, clock) {
  const agent = create(db, env, checkpoint, request, clock);
  const policy = freePolicy(db, env, clock || Date.now);
  const { providers } = policy.report();
  policy.save({
    consent: true,
    body: JSON.stringify({
      order: providers.map((p) => p.id),
      enabled: providers.filter((p) => p.configured).map((p) => p.id),
      automatic: false,
      markup: 100,
      limits: Object.fromEntries(providers.map((p) => [p.id, p.daily])),
    }),
  });
  return agent;
}
