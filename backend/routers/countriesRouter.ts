import { Router } from 'express'
import * as CountriesController from '../controllers/countriesController';
import { validateIdV7 } from '../middleware/validateId';

const router = Router()

router.get('/allActive', CountriesController.fetchActiveCountries)
router.get('/:id/details', validateIdV7, CountriesController.getCountryDetail)
router.post('/popular', CountriesController.getPopularCountriesData)

export default router;