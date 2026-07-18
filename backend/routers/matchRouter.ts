import { Router } from 'express'
import * as MatchesController from '../controllers/matchesController';

const router = Router()

router.post('/today', MatchesController.getCurrentDayMatches);
router.get('/:id', MatchesController.getMatchdetail)

export default router;