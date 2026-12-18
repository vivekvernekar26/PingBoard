import { Router } from 'express';
import {
  listWebsites,
  createWebsite,
  getWebsite,
  updateWebsite,
  deleteWebsite,
  checkAllWebsites,
  checkWebsiteNow,
  getWebsiteChecks,
} from '../controllers/websiteController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listWebsites);
router.post('/', createWebsite);
router.post('/check-all', checkAllWebsites);
router.get('/:id', getWebsite);
router.put('/:id', updateWebsite);
router.delete('/:id', deleteWebsite);
router.post('/:id/check', checkWebsiteNow);
router.get('/:id/checks', getWebsiteChecks);

export default router;
