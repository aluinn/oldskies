import { Observer, RotateVector, Rotation_HOR_ECL, Vector } from 'astronomy-engine';
import type { AstroTime } from 'astronomy-engine';
import { add, dot, normalize, scale, vec, type Vec3 } from './vec';

export interface Place {
  latitude: number;
  longitude: number;
  name: string;
}

export const LONDON: Place = { latitude: 51.5074, longitude: -0.1278, name: 'London' };

/** Your local north, east and straight up, written in the ecliptic frame used everywhere else. */
export interface HorizonFrame {
  north: Vec3;
  east: Vec3;
  up: Vec3;
}

export function horizonFrame(time: AstroTime, place: Place): HorizonFrame {
  const turn = Rotation_HOR_ECL(time, new Observer(place.latitude, place.longitude, 0));
  const axis = (x: number, y: number, z: number): Vec3 => {
    const v = RotateVector(turn, new Vector(x, y, z, time));
    return vec(v.x, v.y, v.z);
  };
  // astronomy-engine's horizon axes are north, west, up.
  return { north: axis(1, 0, 0), east: axis(0, -1, 0), up: axis(0, 0, 1) };
}

/** Degrees above the horizon, and degrees clockwise from north. No atmospheric refraction. */
export interface AltAz {
  altitude: number;
  azimuth: number;
}

const DEGREES = 180 / Math.PI;

export function toAltAz(direction: Vec3, frame: HorizonFrame): AltAz {
  const d = normalize(direction);
  const azimuth = Math.atan2(dot(d, frame.east), dot(d, frame.north)) * DEGREES;
  return {
    altitude: Math.asin(Math.max(-1, Math.min(1, dot(d, frame.up)))) * DEGREES,
    azimuth: (azimuth + 360) % 360,
  };
}

export function fromAltAz({ altitude, azimuth }: AltAz, frame: HorizonFrame): Vec3 {
  const alt = altitude / DEGREES;
  const az = azimuth / DEGREES;
  const level = add(scale(frame.north, Math.cos(az)), scale(frame.east, Math.sin(az)));
  return add(scale(level, Math.cos(alt)), scale(frame.up, Math.sin(alt)));
}
