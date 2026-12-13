import type { EventItem } from '../types/api';

interface BookDialogProps {
  event: EventItem;
  onClose: () => void;
  onSuccess: () => void;
}

export function BookDialog(_props: BookDialogProps) {
  return <div role="dialog" aria-modal="true" />;
}
