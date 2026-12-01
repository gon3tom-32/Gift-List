import { useEffect, useRef } from 'react';
import { Icon } from './Icon';

/** A full-screen look at one picture. Tap anywhere, press Escape or use Close to go back. */
export function PhotoViewer({ url, name, onClose }: { url: string; name: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const onCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    dialog.addEventListener('cancel', onCancel);
    return () => dialog.removeEventListener('cancel', onCancel);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      className="photo-viewer"
      aria-label={`Picture of ${name}`}
      // The picture sits inside a sheet; keep taps here from reaching it.
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <button type="button" className="icon-btn photo-viewer-close" onClick={onClose} aria-label="Close picture">
        <Icon name="close" />
      </button>
      <img src={url} alt={name} />
      <p className="photo-viewer-name">{name}</p>
    </dialog>
  );
}
