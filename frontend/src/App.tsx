import { useEffect } from 'react'
import './App.css'
import Header from './components/header/header'
import Landing from './components/landing/landing'
import MainSearch from './components/main-search/main-search'
import WorldMap from './components/world-map/world-map'
import { countryService } from './services/countryService'

function App() {
	useEffect(() => {
		countryService.initializeCache();
	}, [])

	return (
		<>
			<Header/>
			<MainSearch/>
			{/* <WorldMap/> */}
			{/* <Landing/> */}
		</>
	)
}

export default App
