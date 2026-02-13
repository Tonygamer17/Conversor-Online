import { useRef, useState } from "react";

interface FileDropzoneProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
}

function formatBytes(bytes: number): string {
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index += 1;
  }
  return `${size.toFixed(size >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
}

function fileKey(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

export function FileDropzone({ files, onFilesChange }: FileDropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const addFiles = (incoming: File[]) => {
    const known = new Set(files.map(fileKey));
    const unique = incoming.filter((file) => !known.has(fileKey(file)));
    onFilesChange([...files, ...unique]);
  };

  const removeFile = (indexToRemove: number) => {
    onFilesChange(files.filter((_, index) => index !== indexToRemove));
  };

  return (
    <div className="dropzone-wrap">
      <div
        className={`dropzone ${dragging ? "dragging" : ""}`}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(Array.from(event.dataTransfer.files));
        }}
      >
        <div className="dropzone-icon" aria-hidden="true">
          ⤓
        </div>
        <p className="dropzone-title">Arraste e solte ou clique para selecionar</p>
        <p className="helper">Formatos: PDF, DOCX, PNG, JPG</p>
        <p className="helper">Limite: ate 25MB por arquivo</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="sr-only"
          onChange={(event) => {
            addFiles(Array.from(event.target.files || []));
            event.currentTarget.value = "";
          }}
        />
      </div>

      {files.length > 0 ? (
        <ul className="selected-files">
          {files.map((file, index) => (
            <li key={fileKey(file)} className="selected-file-item">
              <div>
                <p className="file-name">{file.name}</p>
                <p className="helper">{formatBytes(file.size)}</p>
              </div>
              <button className="ghost-btn" type="button" onClick={() => removeFile(index)}>
                Remover
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
