
/**
 * Compresses an image file to valid local storage limits (avoiding quota exceeded errors).
 * Resizes the image to a maximum dimension while maintaining aspect ratio,
 * and converts it to a JPEG with reduced quality.
 * 
 * @param base64Str - The original base64 encoded image string
 * @param maxWidth - Maximum width or height of the output image (default: 800px)
 * @param quality - JPEG quality from 0 to 1 (default: 0.7)
 * @returns Promise<string> - The compressed base64 image string
 */
export const compressImage = (base64Str: string, maxWidth = 800, quality = 0.7): Promise<string> => {
    return new Promise((resolve) => {
        const img = new Image();
        img.src = base64Str;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;

            if (width > maxWidth || height > maxWidth) {
                if (width > height) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                } else {
                    width = Math.round((width * maxWidth) / height);
                    height = maxWidth;
                }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.fillStyle = '#FFFFFF'; // Ensure transparent parts (if png) are white
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(img, 0, 0, width, height);
            }
            resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => {
            // If image loading fails, return original
            console.warn('Image compression failed, returning original.');
            resolve(base64Str);
        }
    });
};
