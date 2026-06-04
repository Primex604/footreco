import { Router } from 'express'
import * as FederationsController from '../controllers/federationsController';
import { validateIdV7 } from '../middleware/validateId';

const router = Router()

router.get('/', FederationsController.fetchConfederations)

export default router;