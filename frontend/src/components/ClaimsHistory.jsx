import { AnimatePresence, motion } from 'framer-motion';
import { LABELS } from './FieldRow.jsx';

const STATUS_LABELS = {
  draft: 'Draft',
  extracted: 'Extracted',
  extraction_failed: 'Extraction failed',
  submitted: 'Submitted',
};

export default function ClaimsHistory({ claims, loading }) {
  return (
    <div className="history">
      <h3>Recent claims</h3>

      {loading && <p className="history__empty">Loading…</p>}
      {!loading && claims.length === 0 && (
        <p className="history__empty">No claims submitted yet — upload a claim form above to get started.</p>
      )}

      <div className="history__list">
        <AnimatePresence initial={false}>
          {claims.map((c) => (
            <motion.div
              key={c.claimId}
              className={`history__row history__row--${c.status}`}
              layout
              initial={{ opacity: 0, y: -12, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            >
              <div className="history__row-main">
                <span className="history__claim-id">{c.claimId}</span>
                <span className={`history__status-pill history__status-pill--${c.status}`}>
                  {STATUS_LABELS[c.status] || c.status}
                </span>
              </div>
              <div className="history__row-fields">
                {Object.entries(c.confirmedFields || c.fields || {}).map(([key, field]) => (
                  <span key={key} className="history__field-chip">
                    <strong>{LABELS[key] || key}:</strong> {String(field?.value ?? '—')}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
