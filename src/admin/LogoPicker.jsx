import { useEffect, useState } from 'react';
import Crest from '../components/Crest';

/** Choose or drop a team logo and see it before saving. */
export default function LogoPicker({ team, file, onFile, onRemove }) {
  const [preview, setPreview] = useState(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const drop = (e) => {
    e.preventDefault();
    setOver(false);
    if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]);
  };

  return (
    <div
      className={over ? 'logo-picker wide over' : 'logo-picker wide'}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      {preview ? <img className="crest" src={preview} alt="New logo preview" width="96" height="96" /> : <Crest team={team} size={96} />}
      <div>
        <label className="field">
          <span>Team logo: choose a file or drop it here</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => onFile(e.target.files[0] ?? null)} />
        </label>
        <p>PNG, JPG or WebP. A square picture with a transparent background looks best.</p>
        {(file || team.logo_url) && (
          <button type="button" className="button ghost small" onClick={onRemove}>Remove logo</button>
        )}
      </div>
    </div>
  );
}
