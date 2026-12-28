import { Router } from 'express';
import {
  deleteModel,
  getModelById,
  listModels,
  uploadModel,
} from '../controllers/modelController.js';
import { uploadModelFile } from '../middleware/upload.js';
import { requireDatabase, validateObjectId } from '../middleware/validate.js';

const router = Router();

router.post('/upload', uploadModelFile.single('model'), uploadModel);
router.get('/', requireDatabase, listModels);
router.get('/:id', requireDatabase, validateObjectId('id'), getModelById);
router.delete('/:id', requireDatabase, validateObjectId('id'), deleteModel);

export default router;
