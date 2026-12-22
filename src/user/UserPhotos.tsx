import React, { useRef, useState } from 'react';
import { useFlock } from '../context/FlockContext';
import { compressImageFileToBase64, toImageSrc } from '../services/imageHelper';
import { userText } from './text';
import { Chip } from './ui';

export const UserPhotos: React.FC<{ onViewReceipt: (base64: string) => void }> = ({ onViewReceipt }) => {
  const { prefs, flockPhotos, addFlockPhoto, showToast } = useFlock();
  const t = userText(prefs.language);
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || busy) return;
    setBusy(true);
    try {
      await addFlockPhoto(
        await compressImageFileToBase64(file, { maxChars: 180_000, maxDimension: 1024 }),
      );
    } catch {
      showToast(t.saveFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-2">
      <input ref={ref} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} />
      <Chip active={false} onClick={() => ref.current?.click()} className="w-full">
        📷 {busy ? '…' : `${t.photos} — ${t.takePhoto}`}
      </Chip>
      <div className="grid grid-cols-4 gap-2">
        {flockPhotos.slice(0, 8).map((photo) => {
          const src = toImageSrc(photo.imageBase64);
          if (!src) return null;
          return (
            <button key={photo.id} type="button" onClick={() => onViewReceipt(src)} className="aspect-square cursor-pointer">
              <img src={src} alt={photo.caption || t.photos} className="w-full h-full object-cover rounded-xl" />
            </button>
          );
        })}
      </div>
    </section>
  );
};
