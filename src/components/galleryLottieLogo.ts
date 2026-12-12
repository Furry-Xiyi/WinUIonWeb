import data from './galleryLottieLogoData.json';
import { renderVisual, type VisualData } from './animatedIconVisuals';

const visual = data as unknown as VisualData;

/** The original Gallery LottieLogo1 visual, ported from its MIT-licensed composition source. */
export function createGalleryLottieLogoSource() {
  return {
    name: 'LottieLogo1',
    duration: visual.duration,
    size: { width: visual.size[0]!, height: visual.size[1]! },
    render: (progress: number) => renderVisual(visual, progress, 'currentColor'),
  };
}
