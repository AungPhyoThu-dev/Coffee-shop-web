import { useRef, useState, type DragEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Link2,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

const MAX_IMAGES = 4;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

interface ProductImageUploaderProps {
  images: string[];
  onChange: (nextImages: string[]) => void;
  cloudinaryConfigured: boolean | null;
  error?: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function ProductImageUploader({
  images,
  onChange,
  cloudinaryConfigured,
  error,
}: ProductImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [showUrlField, setShowUrlField] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;

    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) {
      toast.error(`You can upload up to ${MAX_IMAGES} images per product.`);
      return;
    }

    const toProcess = list.slice(0, remaining);
    if (list.length > remaining) {
      toast.info(`Only the first ${remaining} image(s) were added (max ${MAX_IMAGES}).`);
    }

    setUploading(true);
    const uploaded: string[] = [];

    try {
      for (const file of toProcess) {
        if (!ALLOWED_TYPES.has(file.type)) {
          toast.error(`${file.name}: Only JPG, PNG, and WebP files are allowed.`);
          continue;
        }
        if (file.size > MAX_SIZE_BYTES) {
          toast.error(`${file.name}: Image must be 5 MB or smaller.`);
          continue;
        }

        const dataUrl = await readFileAsDataUrl(file);
        const res = await fetch('/api/admin/upload-image', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl, filename: file.name }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          url?: string;
          error?: string;
          code?: string;
        };

        if (!res.ok || !payload.url) {
          if (payload.code === 'CLOUDINARY_NOT_CONFIGURED') {
            setShowUrlField(true);
          }
          toast.error(payload.error || `Failed to upload ${file.name}.`);
          break;
        }

        uploaded.push(payload.url);
      }

      if (uploaded.length > 0) {
        onChange([...images, ...uploaded].slice(0, MAX_IMAGES));
        toast.success(
          uploaded.length === 1
            ? 'Image uploaded to Cloudinary.'
            : `${uploaded.length} images uploaded to Cloudinary.`,
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (images.length >= MAX_IMAGES) {
      toast.error(`Maximum ${MAX_IMAGES} images allowed.`);
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('Invalid protocol');
      }
    } catch {
      toast.error('Please enter a valid https:// or http:// image URL.');
      return;
    }
    onChange([...images, trimmed]);
    setUrlInput('');
  };

  const moveImage = (from: number, to: number) => {
    if (to < 0 || to >= images.length || from === to) return;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const removeImage = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  const handleDropZone = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.length) {
      void handleFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-subtle">
          JPG, PNG, or WebP · Max 5 MB each · Up to {MAX_IMAGES} images ({images.length}/{MAX_IMAGES})
        </p>
        <button
          type="button"
          onClick={() => setShowUrlField((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-coffee hover:underline underline-offset-4 cursor-pointer"
        >
          <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showUrlField ? 'Hide URL input' : 'Add by URL'}</span>
        </button>
      </div>

      {cloudinaryConfigured === false && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 leading-relaxed">
          Cloudinary upload credentials aren’t set yet. Add{' '}
          <code className="font-mono font-medium">CLOUDINARY_CLOUD_NAME</code>,{' '}
          <code className="font-mono font-medium">CLOUDINARY_API_KEY</code>, and{' '}
          <code className="font-mono font-medium">CLOUDINARY_API_SECRET</code> in{' '}
          <strong>Settings → Secrets</strong> for direct uploads, or add image URLs below.
        </div>
      )}

      {showUrlField && (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="https://res.cloudinary.com/.../product.jpg"
            className="flex-1 h-10 px-3.5 text-sm bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none focus:border-coffee"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            disabled={images.length >= MAX_IMAGES}
            className="h-10 px-4 text-xs font-medium text-cream bg-coffee hover:bg-coffee-hover rounded-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            Add URL
          </button>
        </div>
      )}

      {images.length < MAX_IMAGES && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDropZone}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          aria-label="Upload product images"
          className={`rounded-xl border border-dashed px-6 py-8 text-center transition-colors cursor-pointer ${
            dragActive
              ? 'border-coffee bg-surface-beige/70'
              : 'border-line bg-canvas/70 hover:border-coffee/50 hover:bg-surface-beige/40'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              if (e.target.files) void handleFiles(e.target.files);
            }}
            className="hidden"
          />
          <div className="w-10 h-10 mx-auto rounded-full bg-surface-beige text-coffee flex items-center justify-center mb-3">
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
            )}
          </div>
          <p className="text-sm font-medium text-ink">
            {uploading ? 'Uploading to Cloudinary…' : 'Click or drag images to upload'}
          </p>
          <p className="mt-1 text-xs text-ink-subtle">
            Drag thumbnails below to reorder. First image becomes the cover photo.
          </p>
        </div>
      )}

      {images.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) {
                  moveImage(dragIndex, idx);
                  setDragIndex(null);
                }
              }}
              onDragEnd={() => setDragIndex(null)}
              className="group relative rounded-xl overflow-hidden border border-line bg-surface-beige aspect-square"
            >
              <img
                src={url}
                alt={`Product image ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />

              {idx === 0 && (
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-coffee/90 text-cream text-[10px] font-medium tracking-wide">
                  Cover
                </span>
              )}

              <button
                type="button"
                onClick={() => removeImage(idx)}
                aria-label={`Remove image ${idx + 1}`}
                className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/95 text-ink hover:text-red-700 border border-line inline-flex items-center justify-center shadow-xs cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/55 to-transparent flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveImage(idx, idx - 1)}
                  aria-label={`Move image ${idx + 1} left`}
                  className="w-6 h-6 rounded bg-white/95 text-ink disabled:opacity-40 inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === images.length - 1}
                  onClick={() => moveImage(idx, idx + 1)}
                  aria-label={`Move image ${idx + 1} right`}
                  className="w-6 h-6 rounded bg-white/95 text-ink disabled:opacity-40 inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-ink-subtle">
          <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>No images added yet.</span>
        </div>
      )}

      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
