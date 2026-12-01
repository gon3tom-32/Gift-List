import { useState } from 'react';
import { useSignedUrl } from '../lib/photos';
import { Icon } from './Icon';
import { PhotoViewer } from './PhotoViewer';

/** A gift's picture. With `zoomName`, tapping it opens the full picture. */
export function GiftPhoto({
  path,
  alt,
  onAdd,
  zoomName,
}: {
  path: string | null;
  alt: string;
  onAdd?: () => void;
  zoomName?: string;
}) {
  const url = useSignedUrl(path);
  const [open, setOpen] = useState(false);
  if (url) {
    const img = <img className="gift-photo" src={url} alt={alt} loading="lazy" decoding="async" />;
    if (!zoomName) return img;
    return (
      <>
        <button
          type="button"
          className="photo-zoom"
          onClick={() => setOpen(true)}
          aria-label={`View ${zoomName} picture larger`}
        >
          {img}
        </button>
        {open && <PhotoViewer url={url} name={zoomName} onClose={() => setOpen(false)} />}
      </>
    );
  }
  if (path) return <div className="gift-photo placeholder" aria-hidden="true" />;
  return (
    <div className="gift-photo empty">
      <Icon name="camera" size={26} />
      {onAdd ? <span>Add a picture</span> : <span aria-hidden="true">No picture yet</span>}
    </div>
  );
}
