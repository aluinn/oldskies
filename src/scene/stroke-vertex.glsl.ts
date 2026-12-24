import { BELOW_GROUND } from './shared';

/**
 * Places each stretch of a ribbon on screen, cutting off anything behind the eye. A shader can
 * define PLACE(p) to move every point first, and PEN_UP(from, to) to leave a stretch out.
 */
export const STROKE_VERTEX = /* glsl */ `
  ${BELOW_GROUND}
  uniform vec3 uScreen;
  uniform float uPixelRatio, uReach, uNearby;
  attribute vec4 aFrom, aTo, aNext;
  varying float vAcross, vAlong, vNearness, vDim, vFromCentre;
  flat varying float vLength;
  flat varying vec2 vPart;
  // 1 where the line turns a tight corner, which then needs a round join to fill the gap.
  flat varying float vCorner;

  #ifndef PLACE
    #define PLACE(p) (p)
  #endif
  #ifndef PEN_UP
    #define PEN_UP(from, to) false
  #endif

  void main() {
    if (PEN_UP(aFrom.w, aTo.w)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec3 start = PLACE(aFrom.xyz);
    vec3 finish = PLACE(aTo.xyz);
    vec4 a = modelViewMatrix * vec4(start, 1.0);
    vec4 b = modelViewMatrix * vec4(finish, 1.0);
    vPart = vec2(aFrom.w, aTo.w);
    const float EYE = -0.02;
    if (a.z > EYE && b.z > EYE) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    if (a.z > EYE) {
      float t = (EYE - b.z) / (a.z - b.z);
      a = mix(b, a, t);
      vPart.x = mix(vPart.y, vPart.x, t);
    } else if (b.z > EYE) {
      float t = (EYE - a.z) / (b.z - a.z);
      b = mix(a, b, t);
      vPart.y = mix(vPart.x, vPart.y, t);
    }

    vec4 pa = projectionMatrix * a;
    vec4 pb = projectionMatrix * b;
    vec2 middle = uScreen.xy * 0.5;
    vec2 sa = pa.xy / pa.w * middle;
    vec2 sb = pb.xy / pb.w * middle;
    vec2 run = sb - sa;
    float size = length(run);
    vec2 along = size > 0.0001 ? run / size : vec2(1.0, 0.0);
    vec2 across = vec2(-along.y, along.x);

    vec4 c = modelViewMatrix * vec4(PLACE(aNext.xyz), 1.0);
    vCorner = 0.0;
    if (c.z < EYE && distance(aNext.xyz, aTo.xyz) > 0.0) {
      vec4 pc = projectionMatrix * c;
      vec2 onward = pc.xy / pc.w * middle - sb;
      vCorner = step(dot(along, onward / max(length(onward), 0.0001)), 0.94);
    }

    bool atEnd = position.x > 0.5;
    vec3 here = atEnd ? b.xyz : a.xyz;
    // Nearer parts of a line are drawn a little heavier. uNearby is the middling distance.
    vNearness = clamp(pow(uNearby / max(length(here), 0.0001), 0.55), 0.45, 1.9);
    float reach = (uReach * vNearness + 1.0) * uPixelRatio;
    vec2 at = (atEnd ? sb + along * reach : sa - along * reach) + across * position.y * reach;

    vFromCentre = length(atEnd ? finish : start);
    vec3 world = (modelMatrix * vec4(atEnd ? finish : start, 1.0)).xyz;
    vDim = mix(0.35, 1.0, aboveGround(world - cameraPosition));
    vAcross = position.y * reach / uPixelRatio;
    vLength = size / uPixelRatio;
    vAlong = atEnd ? vLength + reach / uPixelRatio : -reach / uPixelRatio;
    gl_Position = vec4(at / middle, 0.0, 1.0);
  }
`;
