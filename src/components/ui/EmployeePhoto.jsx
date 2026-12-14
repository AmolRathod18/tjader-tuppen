import React, { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { supabase } from '../../lib/supabase';
import { isSupportedPhoto, normalizePhoto, photoPath, PROFILE_PHOTO_BUCKET, PROFILE_PHOTO_TYPES } from '../../lib/employeePhoto';
import './EmployeePhoto.css';

const words = {
  en: {
    label: 'Profile photo', pick: 'Upload photo', change: 'Change photo', busy: 'Saving photo…',
    help: 'JPG, PNG or WebP, up to 10 MB. Visible to this employee and admins only.',
    invalid: 'Choose a valid JPG, PNG or WebP image under 10 MB.',
    failed: 'Could not save the photo. Check that private photo storage is enabled and try again.',
    saved: 'Profile photo saved.',
  },
  sv: {
    label: 'Profilbild', pick: 'Ladda upp bild', change: 'Byt bild', busy: 'Sparar bild…',
    help: 'JPG, PNG eller WebP, högst 10 MB. Visas bara för den anställda och administratörer.',
    invalid: 'Välj en giltig JPG-, PNG- eller WebP-bild på högst 10 MB.',
    failed: 'Bilden kunde inte sparas. Kontrollera den privata bildlagringen och försök igen.',
    saved: 'Profilbilden har sparats.',
  },
};

export function useEmployeePhoto({ employeeId, ownUserId } = {}) {
  const [owner, setOwner] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [revision, setRevision] = useState(0);
  const path = photoPath(employeeId ?? (owner?.key === ownUserId ? owner?.id : null));
  useEffect(() => {
    if (!ownUserId) return;
    let active = true;
    (async () => {
      try {
        const { data, error } = await supabase.rpc('ep_my_photo_employee_id');
        if (active && !error && photoPath(data)) setOwner({ key: ownUserId, id: data });
      } catch { /* The rest of the profile works without photo storage. */ }
    })();
    return () => { active = false; };
  }, [ownUserId]);
  useEffect(() => {
    if (!path) return;
    let active = true;
    let url;
    (async () => {
      try {
        const { data, error } = await supabase.storage.from(PROFILE_PHOTO_BUCKET)
          .download(path, undefined, { cache: 'no-store' });
        if (error || !active || !data) return;
        url = URL.createObjectURL(data);
        setPhoto({ path, url, revision });
      } catch { /* An unset or unavailable photo falls back to initials. */ }
    })();
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [path, revision, ownUserId]);
  return { path, url: path && photo?.path === path && photo.revision === revision ? photo.url : '', reload: () => setRevision(value => value + 1) };
}

export function EmployeePhoto({ url, name, fallback, className = '' }) {
  const initials = fallback ?? (String(name || '').trim().split(/\s+/).filter(Boolean)
    .slice(0, 2).map(part => part[0]).join('').toUpperCase() || '–');
  return <span className={`employee-picture ${className}`} aria-hidden="true">
    {url ? <img src={url} alt="" /> : initials}
  </span>;
}

export function EmployeePhotoUpload({ path, url, reload }) {
  const { lang } = useLanguage();
  const copy = words[lang] || words.en;
  const input = useRef(null);
  const uploading = useRef(false);
  const [state, setState] = useState({ busy: false, error: '', notice: '' });
  const upload = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!path || !file || uploading.current) return;
    if (!isSupportedPhoto(file)) { setState({ busy: false, error: copy.invalid, notice: '' }); return; }
    uploading.current = true;
    setState({ busy: true, error: '', notice: '' });
    try {
      let blob;
      try { blob = await normalizePhoto(file); }
      catch { setState({ busy: false, error: copy.invalid, notice: '' }); return; }
      const { error } = await supabase.storage.from(PROFILE_PHOTO_BUCKET)
        .upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '0' });
      if (error) throw error;
      reload();
      setState({ busy: false, error: '', notice: copy.saved });
    } catch {
      setState({ busy: false, error: copy.failed, notice: '' });
    } finally {
      uploading.current = false;
    }
  };
  if (!path) return null;
  return <div className="employee-photo-upload">
    <input type="file" ref={input} hidden accept={PROFILE_PHOTO_TYPES.join(',')} onChange={upload} />
    <button type="button" className="btn btn-outline btn-sm" onClick={() => input.current?.click()} disabled={state.busy}>
      <Camera size={15} aria-hidden="true" /> {state.busy ? copy.busy : url ? copy.change : copy.pick}
    </button>
    <small>{copy.help}</small>
    {state.error && <p className="employee-photo-error" role="alert">{state.error}</p>}
    {state.notice && <p role="status">{state.notice}</p>}
  </div>;
}
