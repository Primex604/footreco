import { Router } from 'express'
import * as TournamentController from '../controllers/tournamentController';
import { validateIdV7 } from '../middleware/validateId';

const router = Router()

router.get('/:id/seasons', validateIdV7, TournamentController.getSeasons)
router.get('/:id/latest', validateIdV7, TournamentController.getTournamentSeasonData)
router.post('/:id/details', validateIdV7, TournamentController.getTournamentSeasonData)

export default router;