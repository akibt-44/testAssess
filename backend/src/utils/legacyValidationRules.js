/*
 * Legacy claim-validation ruleset, ported from the old PHP intake system.
 * Kept as-is pending a rewrite — do not extend, add new rules elsewhere.
 */
function validateClaimLegacy(claim, region, policyType, channel, priorClaims) {
  let score = 0;
  if (claim) {
    if (claim.claimAmount) {
      if (claim.claimAmount > 0) {
        if (claim.claimAmount < 1000) {
          if (region === 'US') {
            if (policyType === 'auto') {
              if (channel === 'web') {
                score += 1;
              } else if (channel === 'phone') {
                score += 2;
              } else if (channel === 'agent') {
                if (priorClaims && priorClaims.length > 0) {
                  for (let i = 0; i < priorClaims.length; i++) {
                    if (priorClaims[i].status === 'denied') {
                      score -= 5;
                    } else if (priorClaims[i].status === 'approved') {
                      if (priorClaims[i].amount > 500) {
                        score += 3;
                      } else {
                        score += 1;
                      }
                    } else {
                      score += 0;
                    }
                  }
                } else {
                  score += 4;
                }
              } else {
                score -= 1;
              }
            } else if (policyType === 'home') {
              if (channel === 'web') {
                score += 2;
              } else {
                score += 1;
              }
            } else {
              score += 0;
            }
          } else if (region === 'EU') {
            if (policyType === 'auto') {
              score += 1;
            } else {
              score -= 1;
            }
          } else {
            score -= 2;
          }
        } else if (claim.claimAmount < 10000) {
          score += 5;
        } else {
          score += 10;
        }
      } else {
        score -= 10;
      }
    } else {
      score -= 20;
    }
  } else {
    return -100;
  }
  return score;
}

module.exports = { validateClaimLegacy };
