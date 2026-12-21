import { Router } from 'express';
import {
  createAlert,
  getAlerts,
  getAlertById,
  updateAlertStatus,
  createAlertValidation,
  updateAlertStatusValidation,
} from '../controllers/alertController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';

const router = Router();

router.use(protect);

router.post('/', createAlertValidation, validate, createAlert);
router.get('/', getAlerts);
router.get('/:id', validateObjectId(), getAlertById);
router.patch('/:id/status', validateObjectId(), updateAlertStatusValidation, validate, updateAlertStatus);

export default router;
