import { motion } from 'framer-motion';

function tier(confidence) {
  if (confidence == null) return { label: 'n/a', className: 'confidence-badge--unknown' };
  if (confidence >= 0.85) return { label: 'high', className: 'confidence-badge--high' };
  if (confidence >= 0.6) return { label: 'medium', className: 'confidence-badge--medium' };
  return { label: 'low', className: 'confidence-badge--low' };
}

export default function ConfidenceBadge({ confidence }) {
  const { label, className } = tier(confidence);
  const pct = confidence != null ? Math.round(confidence * 100) : null;

  return (
    <motion.span
      className={`confidence-badge ${className}`}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      title={pct != null ? `${pct}% confidence` : 'No confidence score'}
    >
      {pct != null ? `${pct}%` : label}
    </motion.span>
  );
}
