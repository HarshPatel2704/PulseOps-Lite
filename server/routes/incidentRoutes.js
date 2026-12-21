import { Router } from 'express';
import {
  createIncident,
  getIncidents,
  getIncidentById,
  assignIncident,
  acknowledgeIncident,
  resolveIncident,
  createIncidentValidation,
  assignValidation,
  statusValidation,
  resolveValidation,
} from '../controllers/incidentController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';

const router = Router();

router.use(protect);

router.post('/', createIncidentValidation, validate, createIncident);
router.get('/', getIncidents);
router.get('/:id', validateObjectId(), getIncidentById);
router.patch('/:id/assign', validateObjectId(), assignValidation, validate, assignIncident);
router.patch('/:id/acknowledge', validateObjectId(), statusValidation, validate, acknowledgeIncident);
router.patch('/:id/resolve', validateObjectId(), resolveValidation, validate, resolveIncident);

export default router;
