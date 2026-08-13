const express = require('express');
const { upload } = require('../utils/uploadStorage');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');
const { uploadClaim, confirmClaim, getClaim, listClaims } = require('../controllers/claimController');

const router = express.Router();

router.post('/', requireAuth, upload.single('document'), asyncHandler(uploadClaim));
router.post('/:claimId/confirm', requireAuth, asyncHandler(confirmClaim));
router.get('/:claimId', requireAuth, asyncHandler(getClaim));
router.get('/', requireAuth, asyncHandler(listClaims));

module.exports = router;
