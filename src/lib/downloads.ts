import { File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

import { logError, logWarning } from './diagnostics';

export type DownloadOutcome = 'saved' | 'shared' | 'failed';

const SAFE_NAME = /[^a-zA-Z0-9._-]+/g;

function filenameFrom(url: string, fallback: string): string {
  let name = '';
  try {
    const parsed = new URL(url);
    const last = parsed.pathname.split('/').filter(Boolean).pop();
    if (last) name = decodeURIComponent(last);
  } catch {
    // Fall through to the generated name.
  }

  const cleaned = name.replace(SAFE_NAME, '_').slice(-80);
  const stamp = Date.now().toString(36);
  return cleaned ? `${stamp}-${cleaned}` : `${stamp}-${fallback}`;
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 && dot > name.length - 7 ? name.slice(dot) : '';
}

/**
 * Downloads a file Telegram Web offered and either files it in the media
 * library or hands it to the share sheet.
 *
 * Telegram serves most media through `blob:` URLs, which cannot be fetched
 * over the network; those are rejected here rather than silently failing.
 */
export async function saveTelegramFile(
  url: string,
  suggestedName = 'download',
): Promise<DownloadOutcome> {
  if (!/^https?:/i.test(url)) {
    logWarning('downloads', `Refused non-HTTP download: ${url.slice(0, 60)}`);
    return 'failed';
  }

  let file: File;
  try {
    const name = filenameFrom(url, suggestedName);
    const destination = new File(Paths.cache, name);
    file = await File.downloadFileAsync(url, destination, { idempotent: true });
  } catch (error) {
    logError('downloads', error);
    return 'failed';
  }

  try {
    const permission = await MediaLibrary.requestPermissionsAsync(true);
    if (permission.granted) {
      await MediaLibrary.Asset.create(file.uri);
      removeQuietly(file);
      return 'saved';
    }
  } catch (error) {
    logWarning('downloads', error);
    // Fall through to the share sheet.
  }

  try {
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri);
      removeQuietly(file);
      return 'shared';
    }
  } catch (error) {
    logError('downloads', error);
  }

  return 'failed';
}

function removeQuietly(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch (error) {
    logWarning('downloads', error);
  }
}

/** Best-effort name for the WebView's `onFileDownload` payload. */
export function nameFromDownloadUrl(url: string): string {
  return extensionOf(filenameFrom(url, 'file')) || 'file';
}