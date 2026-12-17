import { Router } from 'express';
import {
  listWebsites,
  createWebsite,
  getWebsite,
  updateWebsite,
  deleteWebsite,
  checkWebsiteNow,
  getWebsiteChecks,
} from '../controllers/websiteController.js';

const router = Router();

router.get('/', listWebsites);
router.post('/', createWebsite);
router.get('/:id', getWebsite);
router.put('/:id', updateWebsite);
router.delete('/:id', deleteWebsite);
router.post('/:id/check', checkWebsiteNow);
router.get('/:id/checks', getWebsiteChecks);

export default router;
