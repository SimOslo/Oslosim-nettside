// Light and weather presets, quality levels.
import { sunPosition } from './sky.js';
// cloud: [coverage, extinction/km, base km, top km]; cloud2: [cirrus, stratus blend, erosion, scale]
export const LIGHTS = {
  day:    { name: 'Midday', time: [3, 14, 12.25] },
  golden: { name: 'Afternoon', time: [3, 14, 14.3] },
  morning:{ name: 'Sunrise', time: [3, 14, 7.62] },
  night:  { name: 'Floodlights', time: [3, 14, 20.5], night: 1 },
};
export const SKIES = {
  clear:  { name: 'Clear' }, clouds: { name: 'Scattered clouds' }, overcast: { name: 'Overcast' }, snow: { name: 'Snowfall' }, fog: { name: 'Fog' },
};
export function weather(light, sky) {
  const L = LIGHTS[light], s = sunPosition(...L.time), w = { light, sky, sun: s, night: L.night || 0, haze: 1.6, sunScale: 1, cloud: [.40, 24, 1.35, 2.6], cloud2: [.75, 0, .34, 1], offset: [3, 7], over: [0, 1, 1, 1], glow: [0, 0, 0, 0], cloudShadow: 0, disk: 1, stars: 0, fogM: 1.5e-5, fogK: 1 / 700, fogH0: -330, skyE: [2.2, 3.0, 4.2], snowRate: 0, exposure: 1, fresh: .45, tree: .10, wb: .85 };
  const el = Math.max(0, s.dir.y); w.skyE = [2.6 * Math.pow(el, .5), 3.6 * Math.pow(el, .5), 5.4 * Math.pow(el, .5)];
  if (sky === 'clear') { w.cloud[0] = .12; w.cloud2[0] = .85; w.haze = 1.2; }
  if (sky === 'clouds') { w.cloud[0] = .53; w.cloud2[0] = .6; w.cloudShadow = 0; }
  const day = Math.pow(el, .7) * 3.6;
  if (sky === 'overcast') { w.over = [.985, day * .98, day * 1.0, day * 1.03]; w.sunScale = .05; w.disk = 0; w.skyE = [day * 2.4, day * 2.5, day * 2.6]; w.fogM = 3e-5; w.fresh = .7; w.tree = .3; }
  if (sky === 'snow') { w.over = [1, day * .8, day * .82, day * .85]; w.sunScale = 0.012; w.disk = 0; w.skyE = [day * 2.1, day * 2.2, day * 2.3]; w.fogM = 6.5e-4; w.fogK = 1 / 4000; w.snowRate = 1; w.fresh = 1; w.tree = 1; }
  if (sky === 'fog') { w.over = [1, day * .85, day * .87, day * .9]; w.sunScale = 0.03; w.disk = 0; w.skyE = [day * 2.1, day * 2.2, day * 2.3]; w.fogM = 3.2e-3; w.fogK = 1 / 130; w.fogH0 = -84; w.fresh = .8; w.tree = .75; }
  if (light === 'golden') w.wb = .55; if (light === 'morning') w.wb = .42;
  if (w.night) { w.sunScale = 0; w.disk = 0; const c = sky === 'clear' ? .35 : 1; w.glow = [.030 * c, .021 * c, .014 * c, 1]; w.skyE = [.05, .05, .05]; w.stars = sky === 'clear' ? .55 : sky === 'clouds' ? .22 : 0; w.over = sky === 'clear' || sky === 'clouds' ? [0, 0, 0, 0] : [1, .014, .0125, .011]; if (sky === 'fog') w.fogM = 2.6e-3; }
  return w;
}
export const QUALITY = {
  low:    { name: 'Low', scale: .7, sky: 512, noise3: 64, shadow: 2048, shadowFar: 2048, dyn: 512, crowd: .4, crowdNear: 1.2, treeFar: .35, treeNear: 8, ao: 0, bloom: 5, mblur: 0, dof: 0, city: .4, env: 256 },
  medium: { name: 'Medium', scale: .85, sky: 768, noise3: 64, shadow: 3072, shadowFar: 2048, dyn: 1024, crowd: .75, crowdNear: 2.6, treeFar: .7, treeNear: 14, ao: 1, bloom: 6, mblur: 1, dof: 1, city: .7, env: 256 },
  high:   { name: 'High', scale: 1, sky: 1024, noise3: 96, shadow: 4096, shadowFar: 4096, dyn: 1024, crowd: 1, crowdNear: 4.6, treeFar: 1, treeNear: 20, ao: 1, bloom: 6, mblur: 1, dof: 1, city: .85, env: 256 },
  ultra:  { name: 'Ultra', scale: 1.35, sky: 1536, noise3: 128, shadow: 6144, shadowFar: 4096, dyn: 2048, crowd: 1, crowdNear: 10, treeFar: 1.4, treeNear: 34, ao: 1, bloom: 7, mblur: 1, dof: 1, city: 1.2, env: 256 },
};
