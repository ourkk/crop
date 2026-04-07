import { describe, expect, it } from 'vitest';

import {
  getCropBoxRect,
  getFittedPreviewSize,
} from '../src/components/videoCropLayout';

describe('videoCropLayout', () => {
  it('fits landscape video by available width', () => {
    const size = getFittedPreviewSize(500, 300, 1920, 1080);

    expect(size.width).toBeCloseTo(500);
    expect(size.height).toBeCloseTo(281.25);
  });

  it('fits portrait video by available height', () => {
    const size = getFittedPreviewSize(300, 500, 1080, 1920);

    expect(size.width).toBeCloseTo(281.25);
    expect(size.height).toBeCloseTo(500);
  });

  it('maps crop area to preview pixels', () => {
    expect(
      getCropBoxRect([100, 200, 400, 600], 1080, 1920, {
        width: 281.25,
        height: 500,
      }),
    ).toEqual({
      left: 26.041666666666668,
      top: 52.083333333333336,
      width: 104.16666666666667,
      height: 156.25,
    });
  });
});
