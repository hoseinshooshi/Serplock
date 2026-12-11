/**
 * Google Drive API Service
 * Handles uploading files, reports, and briefs to Google Drive with user confirmation.
 */
import { getAccessToken } from './auth.ts';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  createdTime?: string;
  size?: string;
}

/**
 * Creates a file on Google Drive (plain text, markdown, CSV, or json)
 */
export async function uploadFileToDrive(
  name: string,
  content: string,
  mimeType: string = 'text/plain'
): Promise<DriveFileItem> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Google Drive access token not found. Please sign in with Google to enable Drive exports.');
  }

  const metadata = {
    name,
    mimeType,
  };

  const boundary = '-------314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
    content +
    closeDelimiter;

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,createdTime,size', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartRequestBody,
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Google Drive API error (${res.status}): ${errorText}`);
  }

  return await res.json();
}

/**
 * Lists files created/accessible by this app on Google Drive
 */
export async function listAppDriveFiles(): Promise<DriveFileItem[]> {
  const token = await getAccessToken();
  if (!token) {
    return [];
  }

  try {
    const res = await fetch(
      'https://www.googleapis.com/drive/v3/files?pageSize=20&orderBy=createdTime%20desc&fields=files(id,name,mimeType,webViewLink,createdTime,size)&q=trashed%3Dfalse',
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!res.ok) {
      console.warn('Could not list drive files:', await res.text());
      return [];
    }

    const data = await res.json();
    return data.files || [];
  } catch (err) {
    console.warn('Error fetching Drive files:', err);
    return [];
  }
}
