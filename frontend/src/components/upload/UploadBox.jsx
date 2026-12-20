import React, { useId, useRef, useState } from 'react';
import { UploadCloud, Trash2, AlertCircle, FileCheck } from 'lucide-react';

export default function UploadBox({ file, onFileSelect, onFileRemove, error, setError, disabled }) {
  const fileInputRef = useRef(null);
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (selectedFile) => {
    if (!selectedFile || disabled) return;

    setError('');
    if (/\.doc$/i.test(selectedFile.name)) {
      setError('Please convert your .doc file to PDF or DOCX before uploading.');
      return;
    }
    if (!/\.(pdf|docx)$/i.test(selectedFile.name)) {
      setError('Unsupported file type. Please upload a PDF or DOCX file.');
      return;
    }
    if (!selectedFile.size) {
      setError('The selected file is empty. Please choose a valid resume.');
      return;
    }

    // Size check (5MB max)
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('File size exceeds 5MB limit. Please select a smaller file.');
      return;
    }

    onFileSelect(selectedFile);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    if (e.dataTransfer.files?.length > 1) {
      setError('Please upload one resume at a time.');
    } else if (e.dataTransfer.files?.[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' bytes';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <div className="space-y-3">
      <label htmlFor={inputId} className="block text-sm font-semibold text-gray-200">
        Resume Document <span className="text-rose-400">*</span>
      </label>

      {!file ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`glass-card rounded-2xl border-2 border-dashed text-center transition-all ${
            isDragging
              ? 'border-blue-500 bg-blue-500/10 scale-[1.01]'
              : error
              ? 'border-rose-500/50 bg-rose-500/5'
              : 'border-white/15 hover:border-blue-400/50 hover:bg-white/5'
          }`}
        >
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            disabled={disabled}
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button type="button" disabled={disabled} onClick={() => fileInputRef.current?.click()}
            aria-describedby={error ? inputId + '-error' : inputId + '-help'}
            className="w-full p-6 sm:p-8 cursor-pointer rounded-2xl flex flex-col items-center justify-center space-y-4 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300">
            <span className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <UploadCloud aria-hidden="true" className="w-8 h-8" />
            </span>
            <span className="text-base font-semibold text-white">Choose resume file or drag and drop</span>
            <span id={inputId + '-help'} className="text-xs text-gray-400">PDF or DOCX, up to 5 MB</span>
          </button>
        </div>
      ) : (
        <div className="glass-card p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 flex items-center justify-between">
          <div className="flex items-center space-x-4 overflow-hidden">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
              <FileCheck className="w-6 h-6" />
            </div>
            <div className="truncate">
              <h4 className="text-sm font-semibold text-white truncate">{file.name}</h4>
              <div className="flex items-center space-x-2 text-xs text-gray-400 mt-0.5">
                <span className="uppercase font-mono px-1.5 py-0.5 rounded bg-white/10 text-emerald-300">
                  {file.name.split('.').pop()}
                </span>
                <span>•</span>
                <span>{formatFileSize(file.size)}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onFileRemove}
            disabled={disabled}
            className="p-2 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 hover:text-rose-300 transition-colors ml-4 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300"
            title="Remove File"
            aria-label="Remove File"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      )}

      {error && (
        <div id={inputId + '-error'} role="alert" className="flex items-center space-x-2 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
