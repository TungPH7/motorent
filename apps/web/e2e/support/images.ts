/** In the page: whether a picture has loaded, with pixels to show. */
export const loaded = (image: HTMLImageElement) => image.complete && image.naturalWidth > 0;
