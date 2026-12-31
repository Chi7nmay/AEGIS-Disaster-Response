// Local drill history only. An imported claim cannot change dispatch authority.
export function inspectReply(request, text, now = Date.now()) {
  const reject = reason => ({ reason, history: request.history });
  if (typeof text !== 'string' || text.length > 512 ||
      new TextEncoder().encode(text).length > 512) return reject('size');
  let fields;
  try { fields = JSON.parse(text); } catch { return reject('invalid'); }
  if (!Array.isArray(fields) || fields.length !== 8) return reject('invalid');
  const [kind, drill, id, revision, sequence, event, unit, until] = fields;
  if (kind !== 'reply/1' || ![drill, id].every(x =>
      typeof x === 'string' && /^[a-zA-Z0-9-]{1,64}$/.test(x)) ||
      ![revision, sequence, until].every(x => Number.isSafeInteger(x) && x > 0) ||
      !['assigned', 'released'].includes(event) ||
      typeof unit !== 'string' || !request.units.includes(unit)) return reject('invalid');
  if (drill !== request.drill || id !== request.id || revision !== request.revision)
    return reject('unmatched');
  if (!Number.isSafeInteger(request.expiresAt) || !Number.isSafeInteger(now) || now >= Math.min(until, request.expiresAt))
    return reject('expired');
  const relevant = request.history.filter(entry => entry.revision === revision);
  const old = relevant.find(entry => entry.sequence === sequence);
  if (old) return reject(old.unit === unit && old.event === event && old.until === until
    ? 'duplicate' : 'conflict');
  if (relevant.some(entry => entry.sequence > sequence)) return reject('stale');
  if (request.history.length >= 32) return reject('review-required');
  const observation = { revision, sequence, event, unit, until, receivedAt: now, verified: false };
  return { reason: 'unverified', history: [...request.history, observation] };
}
