import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ACCESS_REQUIRED, apiClient, apiError, setAccessKey } from '../../lib/api';
import { Button } from '../ui/primitives';

export function WorkspaceAccess() {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const qc = useQueryClient();

  useEffect(() => {
    const requireAccess = () => setOpen(true);
    window.addEventListener(ACCESS_REQUIRED, requireAccess);
    return () => window.removeEventListener(ACCESS_REQUIRED, requireAccess);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-60 grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-label="Workspace access">
      <form className="w-full max-w-sm space-y-4 rounded-lg border border-(--border) bg-(--bg-surface) p-6"
        onSubmit={async (event) => {
          event.preventDefault();
          setError('');
          setPending(true);
          setAccessKey(key);
          try {
            await apiClient.get('/api/v1/system/status');
            setKey('');
            setOpen(false);
            await qc.invalidateQueries();
          } catch (failure) {
            setAccessKey('');
            setError(apiError(failure));
          } finally {
            setPending(false);
          }
        }}>
        <h2 className="text-lg font-semibold">Workspace access</h2>
        <label className="block text-sm" htmlFor="workspace-access-key">Access key</label>
        <input id="workspace-access-key" className="w-full rounded border border-(--border) bg-(--bg) p-2"
          type="password" required autoComplete="off" value={key} onChange={(event) => setKey(event.target.value)} />
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <Button type="submit" disabled={pending}>{pending ? 'Checking…' : 'Connect'}</Button>
      </form>
    </div>
  );
}
