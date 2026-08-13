import { motion } from 'framer-motion';
import ConfidenceBadge from './ConfidenceBadge.jsx';

const LABELS = {
  policyNumber: 'Policy Number',
  claimantName: 'Claimant Name',
  dateOfLoss: 'Date of Loss',
  claimAmount: 'Claim Amount',
  incidentSummary: 'Incident Summary',
};

export default function FieldRow({ index, fieldKey, field, onChange }) {
  const isTextArea = fieldKey === 'incidentSummary';

  return (
    <motion.div
      className="field-row"
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.08, type: 'spring', stiffness: 260, damping: 22 }}
    >
      <div className="field-row__label-line">
        <label htmlFor={fieldKey}>{LABELS[fieldKey] || fieldKey}</label>
        <ConfidenceBadge confidence={field?.confidence ?? null} />
      </div>

      {isTextArea ? (
        <textarea
          id={fieldKey}
          rows={3}
          value={field?.value ?? ''}
          placeholder="Not detected — enter manually"
          onChange={(e) => onChange(fieldKey, e.target.value)}
        />
      ) : (
        <input
          id={fieldKey}
          type="text"
          value={field?.value ?? ''}
          placeholder="Not detected — enter manually"
          onChange={(e) => onChange(fieldKey, e.target.value)}
        />
      )}
    </motion.div>
  );
}

export { LABELS };
