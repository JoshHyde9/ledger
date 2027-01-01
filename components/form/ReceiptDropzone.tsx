"use client";

import { FileText, UploadCloud, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import { ACCEPT, checkFile } from "@/lib/receipts";
import { cn } from "@/lib/utils";

export function ReceiptDropzone({
  file,
  onChangeAction,
}: {
  file: File | null;
  onChangeAction: (f: File | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false),
    [err, setErr] = useState(""),
    [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file?.type.startsWith("image/") || /hei[cf]/i.test(file.type)) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const take = (f?: File) => {
    if (!f) return;
    const bad = checkFile(f);
    setErr(bad);
    if (!bad) onChangeAction(f);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files?.[0]);
      }}
    >
      <input
        ref={input}
        type="file"
        hidden
        accept={ACCEPT}
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {file ? (
        <div
          className={cn(
            "flex items-center gap-3 rounded-lg border p-3 transition-colors",
            over && "border-primary bg-primary/5",
          )}
        >
          {preview ? (
            <Image
              src={preview}
              alt="Receipt preview"
              className="size-14 shrink-0 rounded object-cover"
            />
          ) : (
            <FileText className="size-10 shrink-0 text-muted-foreground" />
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{file.name}</div>
            <div className="text-xs text-muted-foreground">
              {file.size < 1024 * 1024
                ? `${Math.max(1, Math.round(file.size / 1024))} KB`
                : `${(file.size / 1024 / 1024).toFixed(1)} MB`}{" "}
              · ready to attach
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => input.current?.click()}
          >
            Replace
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Remove receipt"
            onClick={() => {
              onChangeAction(null);
              setErr("");
            }}
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          tabIndex={0}
          aria-label="Upload a receipt or tax invoice"
          className={cn(
            "flex min-h-30 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition-colors hover:bg-muted/50",
            over && "border-primary bg-primary/5",
          )}
          onClick={() => input.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              input.current?.click();
            }
          }}
        >
          <UploadCloud className="mb-2 size-8 text-muted-foreground" />
          <p className="text-sm font-medium">
            Click to upload or drag and drop
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            PDF, PNG, JPG, WEBP or HEIC, up to 10 MB
          </p>
        </button>
      )}
      {err && <p className="mt-1 text-xs text-destructive">{err}</p>}
    </div>
  );
}
