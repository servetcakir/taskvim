import { profilePhotoLimit } from "./guest-profile";

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxFileSize = 5 * 1024 * 1024;
const photoSize = 192;

export async function resizeProfilePhoto(file: File): Promise<string> {
  if (!imageTypes.has(file.type) || file.size === 0 || file.size > maxFileSize) {
    throw new Error("Choose a JPG, PNG or WebP image up to 5 MB.");
  }

  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (!width || !height || width * height > 40_000_000) throw new Error("Choose a smaller image.");

    const canvas = document.createElement("canvas");
    canvas.width = photoSize;
    canvas.height = photoSize;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not process the image.");
    const side = Math.min(width, height);
    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, photoSize, photoSize);
    context.drawImage(image, (width - side) / 2, (height - side) / 2, side, side, 0, 0, photoSize, photoSize);
    const result = canvas.toDataURL("image/jpeg", 0.8);
    if (result.length > profilePhotoLimit) throw new Error("Choose a smaller image.");
    return result;
  } finally {
    URL.revokeObjectURL(source);
  }
}
