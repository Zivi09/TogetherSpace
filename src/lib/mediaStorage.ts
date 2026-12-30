import { Platform } from 'react-native';

/**
 * Copies a temporary image URI (from ImagePicker / ImageManipulator) into
 * persistent app document storage so offline images survive OS cache eviction.
 * Falls back cleanly to the original URI if FileSystem is unavailable or on Web.
 */
export async function persistOfflineImage(
  sourceUri: string,
  subfolder = 'media'
): Promise<string> {
  if (!sourceUri || Platform.OS === 'web' || sourceUri.startsWith('http')) {
    return sourceUri;
  }

  const filename = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;

  try {
    // Expo SDK 54 legacy compatible API
    const legacyFs = require('expo-file-system/legacy');
    if (legacyFs?.documentDirectory && legacyFs?.copyAsync) {
      const dir = `${legacyFs.documentDirectory}${subfolder}/`;
      const info = await legacyFs.getInfoAsync(dir);
      if (!info.exists) {
        await legacyFs.makeDirectoryAsync(dir, { intermediates: true });
      }
      const dest = `${dir}${filename}`;
      await legacyFs.copyAsync({ from: sourceUri, to: dest });
      return dest;
    }
  } catch {
    // Try modern expo-file-system API or fall back
  }

  try {
    const fs = require('expo-file-system');
    if (fs?.Paths?.document && fs?.File && fs?.Directory) {
      const dir = new fs.Directory(fs.Paths.document, subfolder);
      if (!dir.exists) {
        dir.create();
      }
      const srcFile = new fs.File(sourceUri);
      const destFile = new fs.File(dir, filename);
      srcFile.copy(destFile);
      return destFile.uri || sourceUri;
    }
  } catch {
    // Fall back to original URI
  }

  return sourceUri;
}
