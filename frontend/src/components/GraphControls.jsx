import { Download, FilePlus2, Upload } from "lucide-react";
import { useRef } from "react";

export function GraphControls({ onNew, onImportFile, onExport }) {
  const fileRef = useRef(null);

  function handleFile(event) {
    const file = event.target.files?.[0];
    if (file) onImportFile(file);
    event.target.value = ""; // let the same file be re-imported
  }

  return (
    <div className="graph-controls">
      <button type="button" onClick={onNew} aria-label="Start from scratch">
        <FilePlus2 size={14} aria-hidden="true" />
        <span>New</span>
      </button>
      <button type="button" onClick={() => fileRef.current?.click()} aria-label="Import graph">
        <Upload size={14} aria-hidden="true" />
        <span>Import</span>
      </button>
      <button type="button" onClick={onExport} aria-label="Export graph">
        <Download size={14} aria-hidden="true" />
        <span>Export</span>
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={handleFile}
        data-testid="import-input"
      />
    </div>
  );
}
