import { Router } from 'express'
import * as CountriesController from '../controllers/countriesController';
import { validateIdV7 } from '../middleware/validateId';

const router = Router()

// router.get('/allActive', CountriesController.fetchActiveCountries)
router.get('/name/:name', CountriesController.fetchCountryByName)
router.post('/allActive', CountriesController.fetchActiveCountries)
router.get('/:id/details', validateIdV7, CountriesController.getCountryDetail)
router.get('/:id/details/:region', validateIdV7, CountriesController.getInternationalDetail)
router.post('/popular', CountriesController.getPopularCountriesData)

export default router;