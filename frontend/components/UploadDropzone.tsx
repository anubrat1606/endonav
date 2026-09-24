"use client";

import { useId, useRef, useState, type DragEvent } from "react";
import { UploadCloud } from "lucide-react";

interface UploadDropzoneProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
  accept?: string;
  label?: string;
  hint?: string;
}

export function UploadDropzone({
  onFileSelected,
  disabled = false,
  accept = "image/png, image/jpeg",
  label = "Drop a laparoscopic image here, or click to browse",
  hint = "JPG or PNG. This is a research prototype — use non-identifying sample or research-licensed imagery only.",
}: UploadDropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (file) onFileSelected(file);
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    handleFiles(e.dataTransfer.files);
  }

  return (
    <div>
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-150 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--color-ring)] ${
          disabled ? "cursor-not-allowed opacity-50" : ""
        } ${
          isDragging
            ? "border-[var(--color-primary)] bg-[var(--color-muted)]"
            : "border-[var(--color-border)] bg-[var(--color-background)] hover:bg-[var(--color-muted)]"
        }`}
      >
        <UploadCloud className="h-10 w-10 text-[var(--color-primary)]" aria-hidden="true" />
        <div>
          <p className="font-medium text-[var(--color-foreground)]">{label}</p>
          <p className="mt-1 text-sm text-[var(--color-foreground-muted)]">{hint}</p>
        </div>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          className="sr-only"
          disabled={disabled}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </label>
    </div>
  );
}
