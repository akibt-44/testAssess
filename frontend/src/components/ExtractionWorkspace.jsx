import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import UploadDropzone from './UploadDropzone.jsx';
import FieldRow, { LABELS } from './FieldRow.jsx';
import { uploadClaim, confirmClaim } from '../api.js';

const FIELD_ORDER = ['policyNumber', 'claimantName', 'dateOfLoss', 'claimAmount', 'incidentSummary'];

// Stages: idle -> uploading -> scanning -> review -> submitting -> submitted
export default function ExtractionWorkspace({ onSubmitted }) {
  const [stage, setStage] = useState('idle');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [claim, setClaim] = useState(null);
  const [fields, setFields] = useState({});
  const [error, setError] = useState(null);

  const isImage = useMemo(() => file && file.type.startsWith('image/'), [file]);

  async function handleFileSelected(selectedFile) {
    setError(null);
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setStage('uploading');
    setUploadProgress(0);

    try {
      const result = await uploadClaim(selectedFile, (pct) => {
        setUploadProgress(pct);
        if (pct >= 100) setStage('scanning');
      });

      setClaim(result);
      setFields(result.fields || {});

      if (result.status === 'extraction_failed') {
        setError(result.extractionError || 'Extraction failed for this document.');
      }
      setStage('review');
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Upload failed');
      setStage('idle');
    }
  }

  function handleFieldChange(key, value) {
    setFields((prev) => ({
      ...prev,
      [key]: { ...prev[key], value },
    }));
  }

  async function handleSubmit() {
    setStage('submitting');
    setError(null);
    try {
      const result = await confirmClaim(claim.claimId, fields);
      setStage('submitted');
      onSubmitted?.(result);
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Submit failed');
      setStage('review');
    }
  }

  function handleReset() {
    setStage('idle');
    setFile(null);
    setPreviewUrl(null);
    setClaim(null);
    setFields({});
    setError(null);
    setUploadProgress(0);
  }

  return (
    <div className="workspace">
      {stage === 'idle' && (
        <UploadDropzone onFileSelected={handleFileSelected} disabled={false} />
      )}

      {stage !== 'idle' && (
        <div className="workspace__panels">
          <motion.div
            className="panel panel--document"
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h3>Uploaded document</h3>
            <div className="document-preview">
              {isImage ? (
                <img src={previewUrl} alt="Uploaded claim form" />
              ) : (
                <embed src={previewUrl} type="application/pdf" />
              )}
            </div>
            <p className="document-preview__name">{file?.name}</p>
          </motion.div>

          <motion.div
            className="panel panel--fields"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <AnimatePresence mode="wait">
              {stage === 'uploading' && (
                <motion.div key="uploading" className="status-block" exit={{ opacity: 0 }}>
                  <h3>Uploading…</h3>
                  <div className="progress-bar">
                    <motion.div
                      className="progress-bar__fill"
                      animate={{ width: `${uploadProgress}%` }}
                      transition={{ ease: 'easeOut' }}
                    />
                  </div>
                  <p>{uploadProgress}%</p>
                </motion.div>
              )}

              {stage === 'scanning' && (
                <motion.div key="scanning" className="status-block" exit={{ opacity: 0 }}>
                  <h3>Scanning &amp; extracting fields…</h3>
                  <div className="scan-pulse">
                    {[0, 1, 2].map((i) => (
                      <motion.span
                        key={i}
                        className="scan-pulse__dot"
                        animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.2 }}
                      />
                    ))}
                  </div>
                  <p>Reading text layer / running OCR, then parsing known fields…</p>
                </motion.div>
              )}

              {(stage === 'review' || stage === 'submitting') && (
                <motion.div key="review" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <h3>Extracted fields — review &amp; confirm</h3>
                  {error && <p className="error-text">{error}</p>}
                  <div className="field-list">
                    {FIELD_ORDER.map((key, i) => (
                      <FieldRow
                        key={key}
                        index={i}
                        fieldKey={key}
                        field={fields[key]}
                        onChange={handleFieldChange}
                      />
                    ))}
                  </div>
                  <div className="workspace__actions">
                    <button className="btn btn--ghost" onClick={handleReset} disabled={stage === 'submitting'}>
                      Discard
                    </button>
                    <button className="btn btn--primary" onClick={handleSubmit} disabled={stage === 'submitting'}>
                      {stage === 'submitting' ? 'Submitting…' : 'Confirm & Submit'}
                    </button>
                  </div>
                </motion.div>
              )}

              {stage === 'submitted' && (
                <motion.div
                  key="submitted"
                  className="status-block status-block--success"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                >
                  <motion.div
                    className="success-check"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.5 }}
                  >
                    ✓
                  </motion.div>
                  <h3>Claim {claim?.claimId} submitted</h3>
                  <p>Stored in the database. It now appears in the claims history below.</p>
                  <button className="btn btn--primary" onClick={handleReset}>
                    Upload another
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </div>
  );
}

export { LABELS };
