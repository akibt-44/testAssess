import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import ExtractionWorkspace from './components/ExtractionWorkspace.jsx';
import ClaimsHistory from './components/ClaimsHistory.jsx';
import { listClaims } from './api.js';

export default function App() {
  const [claims, setClaims] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const refreshHistory = useCallback(async () => {
    try {
      const result = await listClaims({ limit: 20 });
      setClaims(result.items);
    } catch {
      // History is a convenience view — a failed refresh shouldn't block
      // the upload/review/submit flow, so it's swallowed here rather than
      // surfaced as a blocking error.
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  return (
    <div className="app">
      <motion.header
        className="app__header"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1>TestAssess</h1>
        <p>Claim form intake — upload, extract, review, submit.</p>
      </motion.header>

      <main className="app__main">
        <ExtractionWorkspace onSubmitted={refreshHistory} />
        <ClaimsHistory claims={claims} loading={loadingHistory} />
      </main>
    </div>
  );
}
