import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';
import { UploadCloud, X } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { useCreateLocalDocument } from '../../hooks/useQueries';
import { apiError } from '../../lib/api';
import { validateUploadFile } from '../../utils/metrics';
import { Button } from '../ui/primitives';

export function UploadModal() {
  const navigate = useNavigate();
  const { uploadModalOpen, setUploadModalOpen, setActiveDocumentId } = useAppStore();
  const createDoc = useCreateLocalDocument();

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;
      const check = validateUploadFile(file);
      if (!check.valid) {
        toast.error(check.error || 'Invalid file');
        return;
      }
      try {
        const doc = await createDoc.mutateAsync({
          name: file.name,
          size: file.size,
          file,
          method: 'hybrid',
        });
        setActiveDocumentId(doc.id);
        setUploadModalOpen(false);
        toast.success(`Uploaded ${file.name} to DocLens backend`);
        navigate('/app/studio');
      } catch (err) {
        toast.error(apiError(err));
      }
    },
    [createDoc, navigate, setActiveDocumentId, setUploadModalOpen],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'application/pdf': ['.pdf'],
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/tiff': ['.tif', '.tiff'],
    },
  });

  if (!uploadModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      onClick={() => setUploadModalOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Upload document"
    >
      <div
        className="w-full max-w-md rounded-lg border border-(--border) bg-(--bg-surface) p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-(--fg)">
              Upload Document
            </h2>
            <p className="text-xs text-(--fg-muted)">
              Uploaded directly to the FastAPI backend and stored in PostgreSQL.
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setUploadModalOpen(false)}
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div
          {...getRootProps()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors ${
            isDragActive
              ? 'border-brand bg-amber-500/5'
              : 'border-(--border-strong) bg-(--bg-secondary)/50 hover:border-brand/60'
          }`}
        >
          <input {...getInputProps()} />
          <UploadCloud className="mb-3 h-8 w-8 text-brand" />
          <p className="text-sm font-medium text-(--fg)">
            {createDoc.isPending
              ? 'Uploading document…'
              : isDragActive
                ? 'Drop document to upload'
                : 'Drag & drop a document, or click to browse'}
          </p>
          <p className="mt-1 font-mono text-[11px] text-(--fg-muted)">
            PDF, PNG, JPEG, TIFF · max 25 MB
          </p>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setUploadModalOpen(false)}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
