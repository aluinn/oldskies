import {
  BufferAttribute,
  DynamicDrawUsage,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
} from 'three';

/** x, y, z and how far along the line this point is, from 0 to 1. */
const STRIDE = 4;

/**
 * A line through many points. Each stretch between two points is one stamped rectangle, which
 * the shader turns to face the screen, so the line keeps its width wherever you stand.
 */
export class Ribbon {
  readonly geometry = new InstancedBufferGeometry();
  private readonly data: Float32Array;
  private readonly buffer: InstancedInterleavedBuffer;

  constructor(private readonly capacity: number) {
    // Two spare points, because each stretch also looks at the point after it.
    this.data = new Float32Array((capacity + 2) * STRIDE);
    this.buffer = new InstancedInterleavedBuffer(this.data, STRIDE, 1);
    this.buffer.setUsage(DynamicDrawUsage);
    // Which end of the stretch, and which side of the line.
    const corners = new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]);
    this.geometry.setAttribute('position', new BufferAttribute(corners, 3));
    this.geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.geometry.setAttribute('aFrom', new InterleavedBufferAttribute(this.buffer, 4, 0));
    this.geometry.setAttribute('aTo', new InterleavedBufferAttribute(this.buffer, 4, STRIDE));
    this.geometry.setAttribute('aNext', new InterleavedBufferAttribute(this.buffer, 4, STRIDE * 2));
    this.geometry.instanceCount = 0;
  }

  /** Replace the points. The callback writes each one with set(x, y, z, along). */
  fill(count: number, write: (i: number, set: (x: number, y: number, z: number, along: number) => void) => void): void {
    const used = Math.min(count, this.capacity);
    for (let i = 0; i < used; i++) {
      write(i, (x, y, z, along) => {
        const at = i * STRIDE;
        this.data[at] = x;
        this.data[at + 1] = y;
        this.data[at + 2] = z;
        this.data[at + 3] = along;
      });
    }
    // Repeat the end, so the last stretch sees no corner after it.
    if (used > 0) this.data.copyWithin(used * STRIDE, (used - 1) * STRIDE, used * STRIDE);
    this.buffer.needsUpdate = true;
    this.geometry.instanceCount = Math.max(0, used - 1);
  }
}
