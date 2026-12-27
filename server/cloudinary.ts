import crypto from 'node:crypto';

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function readEnvValue(key: string): string {
  const raw = process.env[key];
  if (!raw) return '';
  return raw.trim().replace(/^['"]|['"]$/g, '').trim();
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    readEnvValue('CLOUDINARY_CLOUD_NAME') &&
      readEnvValue('CLOUDINARY_API_KEY') &&
      readEnvValue('CLOUDINARY_API_SECRET'),
  );
}

function hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export interface ValidatedDataUrlImage {
  mimeType: string;
  buffer: Buffer;
}

export function validateImageDataUrl(dataUrl: string): ValidatedDataUrlImage {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    throw new Error('Only JPG, PNG, and WebP images are supported.');
  }

  const mimeType = match[1].toLowerCase();
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    throw new Error('Only JPG, PNG, and WebP images are supported.');
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) {
    throw new Error('Image file is empty.');
  }
  if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Image size must be 5 MB or smaller.');
  }
  if (!hasValidImageSignature(buffer, mimeType)) {
    throw new Error('Image content does not match a valid JPG, PNG, or WebP file.');
  }

  return { mimeType, buffer };
}

export async function uploadImageToCloudinary(
  dataUrl: string,
  folder = 'alder-cafe/products',
): Promise<{ url: string; publicId: string }> {
  // Always validate image type, size, and binary signature before uploading
  validateImageDataUrl(dataUrl);

  const cloudName = readEnvValue('CLOUDINARY_CLOUD_NAME');
  const apiKey = readEnvValue('CLOUDINARY_API_KEY');
  const apiSecret = readEnvValue('CLOUDINARY_API_SECRET');

  if (!cloudName || !apiKey || !apiSecret) {
    const err = new Error(
      'Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Settings → Secrets, or paste an image URL instead.',
    );
    (err as Error & { code?: string }).code = 'CLOUDINARY_NOT_CONFIGURED';
    throw err;
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash('sha1')
    .update(`${paramsToSign}${apiSecret}`, 'utf8')
    .digest('hex');

  const form = new FormData();
  form.append('file', dataUrl);
  form.append('api_key', apiKey);
  form.append('timestamp', timestamp);
  form.append('folder', folder);
  form.append('signature', signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: 'POST',
      body: form,
    },
  );

  const payload = (await res.json().catch(() => ({}))) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!res.ok || !payload.secure_url) {
    const rawMsg = payload.error?.message || 'Cloudinary image upload failed.';
    if (/unknown api key/i.test(rawMsg)) {
      throw new Error(
        `Cloudinary rejected the key for cloud "${cloudName}" (${rawMsg}). Check that CLOUDINARY_CLOUD_NAME matches this API key in Settings → Secrets.`,
      );
    }
    throw new Error(rawMsg);
  }

  return {
    url: payload.secure_url,
    publicId: payload.public_id ?? '',
  };
}
