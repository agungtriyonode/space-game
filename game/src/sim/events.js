// The world event queue: the simulation reports what happened as plain
// events; the renderer and the sound synth read them and the world never
// knows about screens or speakers. Events carry a tick so the log stays in
// order and the screenshot scenes can wait on one.
export function createEvents() {
  return [];
}

export function emit(events, tick, type, data) {
  events.push({ tick, type, data: data || {} });
}

export function drain(events) {
  if (events.length === 0) return events;
  events.length = 0;
  return events;
}
