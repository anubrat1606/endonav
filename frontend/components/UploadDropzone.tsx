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

const FRIENDLY_TYPE_NAMES: Record<string, string> = { jpeg: "JPG", quicktime: "MOV" };

/** The `accept` attribute only filters the file picker — dropped files bypass it, so check here. */
function matchesAccept(file: File, accept: string): boolean {
  // Some OS/browser combos report no MIME type at all for valid files (e.g. .mov on Windows);
  // don't reject those here — the backend still validates.
  if (!file.type) return true;
  return accept.split(",").some((raw) => {
    const type = raw.trim().toLowerCase();
    if (!type) return false;
    if (type.startsWith(".")) return file.name.toLowerCase().endsWith(type);
    if (type.endsWith("/*")) return file.type.startsWith(type.slice(0, -1));
    return file.type === type;
  });
}

function describeAccept(accept: string): string {
  return accept
    .split(",")
    .map((raw) => raw.trim().split("/")[1] ?? "")
    .filter(Boolean)
    .map((sub) => FRIENDLY_TYPE_NAMES[sub] ?? sub.toUpperCase())
    .join(" or ");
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
  const [rejection, setRejection] = useState<string | null>(null);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    // Clear the input so choosing the same file again after a rejection still fires onChange.
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;

    if (file.size === 0) {
      setRejection("That file is empty. Please choose a different file.");
      return;
    }
    if (!matchesAccept(file, accept)) {
      setRejection(`That file type isn't supported. Please choose a ${describeAccept(accept)} file.`);
      return;
    }
    setRejection(null);
    onFileSelected(file);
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
      {rejection && (
        <p role="alert" className="mt-3 text-sm text-[var(--color-destructive)]">
          {rejection}
        </p>
      )}
    </div>
  );
}
