// Arena-only visual tuning. These values never affect simulation coordinates or damage.
export const PLAYER_ART_SCALE=.5;
export const PICKUP_ART_SCALE=1.5;
export const SANTA_ART_SCALE=1.5;
export const REFERENCE_SNOW_FINAL_SURFACE=-15;
// A smooth yellow pulse, under three cycles a second, with a steady reduced-motion mode.
export function electricPulse(time,reduced=false){
 return reduced?.58:.58+.27*Math.sin(2*Math.PI*1.6*time);
}
