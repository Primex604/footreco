import { Router } from 'express'
import * as CountriesController from '../controllers/countriesController';

const router = Router()

router.get('/test', CountriesController.test)
router.get('/allActive', CountriesController.fetchActiveCountries)
// router.get('/migrate', CountriesController.migrate) -- DO NOT USE Route for updating public ids for inserted countries before change

export default router;