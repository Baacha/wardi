// Prints a latitude,longitude where Dhuhr is about the given number of minutes from now.
const adhan = require('../../www/vendor/adhan.umd.min.js');
const want = Date.now() + process.argv[2] * 6e4; let best;
for (let lng = -179; lng < 180; lng += .05) for (const d of [-864e5, 0, 864e5]) {
  const t = +new adhan.PrayerTimes(new adhan.Coordinates(5, lng), new Date(want + d), adhan.CalculationMethod.MuslimWorldLeague()).dhuhr, off = Math.abs(t - want);
  if (!best || off < best.off) best = { off, lng, t };
}
console.log(`5,${best.lng.toFixed(3)} ${Math.round(best.t / 1000)}`);
