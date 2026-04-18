import { Router } from 'express'
import * as TeamController from '../controllers/teamsController';

const router = Router()

router.get('/:id', TeamController.getTeamById)

export default router;