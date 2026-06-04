import { Router } from 'express'
import * as TeamController from '../controllers/teamsController';
import { validateIdV7 } from '../middleware/validateId';

const router = Router()

router.get('/:id', validateIdV7, TeamController.getTeamById)

export default router;