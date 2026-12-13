import type { EventItem } from '../../types/api';

interface EventFormProps {
  initialEvent?: EventItem | null;
  onSaved: () => void;
  onCancel: () => void;
}

export function EventForm({ initialEvent }: EventFormProps) {
  return (
    <form>
      <button type="submit">{initialEvent ? 'Save changes' : 'Create event'}</button>
    </form>
  );
}
