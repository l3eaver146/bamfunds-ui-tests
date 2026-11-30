import type { Page } from '@playwright/test';

/** The width and the height of a picture, in pixels. */
export interface PictureSize {
  readonly width: number;
  readonly height: number;
}

/** A colour as its amounts of red, green and blue, each from 0 to 255. */
export interface Colour {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
}

/**
 * Looks into a picture file with the browser itself, so the self-tests need no image library.
 * The picture goes to the browser inside a `data:` address. Such an address holds the whole file, so no request is made.
 */
export class PictureProbe {
  constructor(private readonly page: Page) {}

  size(picture: Buffer): Promise<PictureSize> {
    return this.page.evaluate(async (address) => {
      const image = new Image();
      image.src = address;
      await image.decode();
      return { width: image.naturalWidth, height: image.naturalHeight };
    }, this.addressOf(picture));
  }

  /** The colour of the point in the middle of the picture. */
  colourInTheMiddle(picture: Buffer): Promise<Colour> {
    return this.page.evaluate(async (address) => {
      const image = new Image();
      image.src = address;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const drawing = canvas.getContext('2d');
      if (drawing === null) {
        throw new Error('The browser gave no canvas to draw the picture on');
      }
      drawing.drawImage(image, 0, 0);
      const middle = drawing.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data;
      return { red: middle[0] ?? 0, green: middle[1] ?? 0, blue: middle[2] ?? 0 };
    }, this.addressOf(picture));
  }

  private addressOf(picture: Buffer): string {
    return `data:image/jpeg;base64,${picture.toString('base64')}`;
  }
}
