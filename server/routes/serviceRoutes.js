import { Router } from 'express';
import {
  createService,
  getServices,
  getServiceById,
  updateService,
  deleteService,
  createServiceValidation,
  updateServiceValidation,
} from '../controllers/serviceController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';

const router = Router();

router.use(protect);

router.get('/', getServices);
router.get('/:id', validateObjectId(), getServiceById);
router.post('/', authorize('admin'), createServiceValidation, validate, createService);
router.put('/:id', authorize('admin'), validateObjectId(), updateServiceValidation, validate, updateService);
router.delete('/:id', authorize('admin'), validateObjectId(), deleteService);

export default router;
