import { Router } from 'express'
import * as TournamentController from '../controllers/tournamentController';
import { validateIdV7 } from '../middleware/validateId';
import { cacheMiddleware } from '../middleware/cache';

const router = Router()
const daySecs = 84600

router.get('/name/:name', cacheMiddleware(daySecs), TournamentController.fetchTournamentByName)
router.get('/:id/seasons', validateIdV7, cacheMiddleware(daySecs), TournamentController.getSeasons)
router.get('/:id/latest', validateIdV7, cacheMiddleware(daySecs), TournamentController.getTournamentSeasonData)
router.post('/:id/details', validateIdV7, cacheMiddleware(daySecs), TournamentController.getTournamentSeasonData)
router.get('/:id', validateIdV7, cacheMiddleware(daySecs), TournamentController.getTournamentSeasons)

export default router;