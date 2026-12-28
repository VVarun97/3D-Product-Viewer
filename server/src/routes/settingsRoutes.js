import { Router } from 'express';
import {
  createSetting,
  deleteSetting,
  getSettingById,
  listSettings,
} from '../controllers/settingsController.js';
import {
  requireDatabase,
  validateObjectId,
  validateViewerSettingPayload,
} from '../middleware/validate.js';

const router = Router();

router.use(requireDatabase);

router.post('/', validateViewerSettingPayload, createSetting);
router.get('/', listSettings);
router.get('/:id', validateObjectId('id'), getSettingById);
router.delete('/:id', validateObjectId('id'), deleteSetting);

export default router;
