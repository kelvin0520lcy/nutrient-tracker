import { launchImageLibraryAsync } from "expo-image-picker";
import { Directory, Paths, File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { CameraView } from "expo-camera";
import { cleanJpeg } from "@diary/contracts";

export function discardPhotos() {
  for (const cache of ["ImageManipulator", "ImagePicker"]) {
    const dir = new Directory(Paths.cache, cache);
    if (dir.exists)
      for (const entry of dir.list())
        if (entry instanceof File && /\.jpe?g$/i.test(entry.name))
          entry.delete();
  }
}
export async function capture(camera: CameraView, tight: boolean) {
  const image = await camera.takePictureAsync({
    pictureRef: true,
    exif: false,
  });
  try {
    return await encode(image, image.width, image.height, tight);
  } finally {
    image.release();
  }
}
export async function pickPlate() {
  const picked = await launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
    exif: false,
  });
  if (picked.canceled) return;
  const image = picked.assets[0]!;
  const file = new File(image.uri);
  try {
    return await encode(image.uri, image.width, image.height, false);
  } finally {
    if (
      file.uri.startsWith(
        new Directory(Paths.cache, "ImagePicker").uri.replace(/\/$/, "") + "/",
      ) &&
      file.exists
    )
      file.delete();
  }
}
export async function thumbnail(photo: string) {
  const ctx = ImageManipulator.manipulate("data:image/jpeg;base64," + photo);
  try {
    ctx.resize({ width: 224, height: 224 });
    const rendered = await ctx.renderAsync();
    try {
      const out = await rendered.saveAsync({
        compress: 0.68,
        format: SaveFormat.JPEG,
        base64: true,
      });
      try {
        if (!out.base64 || out.base64.length > 130000)
          throw Error("Thumbnail unavailable");
        return out.base64;
      } finally {
        new File(out.uri).delete();
      }
    } finally {
      rendered.release();
    }
  } finally {
    ctx.release();
  }
}
async function encode(
  image: Parameters<typeof ImageManipulator.manipulate>[0],
  width: number,
  height: number,
  tight: boolean,
) {
  const side = Math.floor(Math.min(width, height) * (tight ? 0.72 : 1));
  const ctx = ImageManipulator.manipulate(image);
  try {
    ctx.crop({
      originX: Math.floor((width - side) / 2),
      originY: Math.floor((height - side) / 2),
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
  }
}
