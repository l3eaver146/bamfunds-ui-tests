import { Control } from './control';

/** An image on a page. */
export class Picture extends Control {
  /** `true` when the browser has got the image file and can draw it. A broken image is still "visible". */
  isLoaded(): Promise<boolean> {
    return this.read('the loaded state', () =>
      this.locator.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    );
  }
}
