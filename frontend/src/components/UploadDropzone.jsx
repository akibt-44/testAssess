import { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';

const ACCEPTED_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/tiff'];

export default function UploadDropzone({ onFileSelected, disabled }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const validateAndEmit = useCallback(
    (file) => {
      if (!file) return;
      if (!ACCEPTED_TYPES.includes(file.type)) {
        setError(`Unsupported file type: ${file.type || 'unknown'}. Use PDF, PNG, JPEG, or TIFF.`);
        return;
      }
      setError(null);
      onFileSelected(file);
    },
    [onFileSelected]
  );

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled) return;
    validateAndEmit(e.dataTransfer.files?.[0]);
  };

  return (
    <motion.div
      className={`dropzone ${isDragOver ? 'dropzone--active' : ''} ${disabled ? 'dropzone--disabled' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      animate={isDragOver ? { scale: 1.02 } : { scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      role="button"
      tabIndex={0}
    >
      <motion.div
        className="dropzone__icon"
        animate={isDragOver ? { y: -6 } : { y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 15 }}
      >
        ⬆
      </motion.div>
      <p className="dropzone__title">Drag a claim form here, or click to browse</p>
      <p className="dropzone__hint">PDF, PNG, JPEG, or TIFF — up to 15MB</p>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        hidden
        disabled={disabled}
        onChange={(e) => validateAndEmit(e.target.files?.[0])}
      />

      {error && (
        <motion.p
          className="dropzone__error"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {error}
        </motion.p>
      )}
    </motion.div>
  );
}
