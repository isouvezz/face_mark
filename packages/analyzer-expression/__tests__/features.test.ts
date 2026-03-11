import { describe, it, expect } from 'vitest';
import { blendshapesToMap, extractExpressionFeatures } from '../src/features.js';
import { createMockBlendshapes } from './helpers.js';

describe('blendshapesToMap', () => {
  it('converts array of BlendshapeEntry to a record', () => {
    const entries = createMockBlendshapes({ jawOpen: 0.5, mouthSmileLeft: 0.3 });
    const map = blendshapesToMap(entries);

    expect(map['jawOpen']).toBe(0.5);
    expect(map['mouthSmileLeft']).toBe(0.3);
    expect(map['_neutral']).toBe(0);
  });

  it('handles empty array', () => {
    const map = blendshapesToMap([]);
    expect(Object.keys(map)).toHaveLength(0);
  });
});

describe('extractExpressionFeatures', () => {
  it('extracts smile from mouthSmileLeft and mouthSmileRight', () => {
    const map = blendshapesToMap(
      createMockBlendshapes({ mouthSmileLeft: 0.6, mouthSmileRight: 0.8 }),
    );
    const features = extractExpressionFeatures(map);
    expect(features.smile).toBeCloseTo(0.7, 5);
  });

  it('extracts browTension from browDownLeft and browDownRight', () => {
    const map = blendshapesToMap(
      createMockBlendshapes({ browDownLeft: 0.4, browDownRight: 0.6 }),
    );
    const features = extractExpressionFeatures(map);
    expect(features.browTension).toBeCloseTo(0.5, 5);
  });

  it('extracts mouthOpen from jawOpen', () => {
    const map = blendshapesToMap(createMockBlendshapes({ jawOpen: 0.9 }));
    const features = extractExpressionFeatures(map);
    expect(features.mouthOpen).toBeCloseTo(0.9, 5);
  });

  it('extracts jawClench from mouthClose', () => {
    const map = blendshapesToMap(createMockBlendshapes({ mouthClose: 0.3 }));
    const features = extractExpressionFeatures(map);
    expect(features.jawClench).toBeCloseTo(0.3, 5);
  });

  it('defaults to 0 when blendshapes are missing', () => {
    const features = extractExpressionFeatures({});
    expect(features.smile).toBe(0);
    expect(features.browTension).toBe(0);
    expect(features.mouthOpen).toBe(0);
    expect(features.jawClench).toBe(0);
    expect(features.eyeWide).toBe(0);
    expect(features.lipPurse).toBe(0);
  });
});
