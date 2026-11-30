import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useDeleteCrossoverData } from '@workspace/api-client-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

export function PrivacyControls() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const deletion = useDeleteCrossoverData({ mutation: { retry: false } });

  const removeData = async () => {
    setError('');
    try {
      await deletion.mutateAsync();
      await queryClient.cancelQueries();
      queryClient.clear();
      try { window.localStorage.removeItem('crossover.streak.v1'); } catch { /* Storage may be unavailable. */ }
      setOpen(false);
      // A full navigation discards unsaved component drafts as well as the
      // query cache, including when deletion starts on the home route.
      window.location.replace(import.meta.env.BASE_URL);
    } catch {
      setError("We couldn't delete your data. Please try again.");
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <button type="button" data-testid="button-delete-my-data" className="rounded-full px-2 py-1 text-xs font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">
          Delete my data
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your Crossover data?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes this browser's saved introduction, profile, deck, connections, public History entries, and local streak. Anonymous AI-call records are retained to enforce the global daily limit, but are unlinked from this browser. Data already sent to Anthropic cannot be deleted here.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deletion.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={deletion.isPending}
            onClick={(event) => { event.preventDefault(); void removeData(); }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deletion.isPending ? 'Deleting…' : 'Delete permanently'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
