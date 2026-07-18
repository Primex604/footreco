import { Router } from 'express'
import * as MigrationController from '../controllers/migrationController';

const router = Router()

router.get('/countries', MigrationController.migrateCountries)
router.get('/teams', MigrationController.migrateTeams)
router.get('/tournaments', MigrationController.migrateTournaments)
router.get('/matches', MigrationController.migrateMatches)
// router.get('/migrate', CountriesController.migrate) -- DO NOT USE Route for updating public ids for inserted countries before change

export default router;