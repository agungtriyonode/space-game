// Resources and the score. Fuel, time, hull and data are the four numbers
// the whole game turns on. The score is normalised 0-100 so no single
// resource decorates the rest: data 40, fuel 25, time 20, hull 15. The win
// condition never comes from the score — it comes from bringing Veil data home.
import { TUNING } from '../core/consts.js';
import { DATA_VALUES } from './mapdata.js';

export function dataTotal(scanned) {
  let total = 0;
  for (const id of scanned) total += DATA_VALUES[id] || 0;
  return total;
}

/** Normalised expedition score, 0-100, with its parts for the debrief. */
export function computeScore(ship, timeLeft, scanned) {
  const data = dataTotal(scanned);
  const dataPart = (data / TUNING.SCORE_DATA_MAX) * TUNING.SCORE_W_DATA;
  const fuelPart = (ship.fuel / TUNING.FUEL_MAX) * TUNING.SCORE_W_FUEL;
  const timePart = (Math.max(0, timeLeft) / TUNING.TIME_WINDOW) * TUNING.SCORE_W_TIME;
  const hullPart = (Math.max(0, ship.hull) / TUNING.HULL_MAX) * TUNING.SCORE_W_HULL;
  const total = Math.round(dataPart + fuelPart + timePart + hullPart);
  return {
    total,
    data,
    parts: {
      data: Math.round(dataPart * 10) / 10,
      fuel: Math.round(fuelPart * 10) / 10,
      time: Math.round(timePart * 10) / 10,
      hull: Math.round(hullPart * 10) / 10,
    },
  };
}
