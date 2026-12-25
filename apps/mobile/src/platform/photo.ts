import { Directory, Paths, File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { CameraView } from "expo-camera";
import { cleanJpeg } from "@diary/contracts";

export function discardPhotos() {
  const dir = new Directory(Paths.cache, "ImageManipulator");
  if (dir.exists)
    for (const entry of dir.list())
      if (entry instanceof File && /\.jpe?g$/i.test(entry.name)) entry.delete();
}
export async function capture(camera: CameraView, tight: boolean) {
  const image = await camera.takePictureAsync({
    pictureRef: true,
    exif: false,
  });
  const side = Math.floor(
    Math.min(image.width, image.height) * (tight ? 0.72 : 1),
  );
  const ctx = ImageManipulator.manipulate(image);
  try {
    ctx.crop({
      originX: Math.floor((image.width - side) / 2),
      originY: Math.floor((image.height - side) / 2),
      width: side,
      height: side,
    });
    if (side > 1024) ctx.resize({ width: 1024, height: 1024 });
    const rendered = await ctx.renderAsync();
    try {
      const saved = await rendered.saveAsync({
        compress: 0.72,
        format: SaveFormat.JPEG,
      });
      const file = new File(saved.uri);
      try {
        const bytes = cleanJpeg(await file.bytes());
        let raw = "";
        for (let i = 0; i < bytes.length; i += 8192)
          raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
        return btoa(raw);
      } finally {
        if (file.exists) file.delete();
      }
    } finally {
      rendered.release();
    }
  } finally {
    ctx.release();
    image.release();
  }
}
