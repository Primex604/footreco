import { useEffect } from 'react'
import './App.scss'
import Layout from './Layout'
import Landing from './components/landing/landing'
import MainSearch from './components/main-search/main-search'
import { dataLoaderService } from './services/dataLoaderService'
import { ThemeProvider } from './contexts/themeContext'
import { SelectionProvider } from './contexts/selectionContext'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Header from './components/header/header'
import Search from './components/search/search'

function App() {
	const location = useLocation();

	useEffect(() => {
		dataLoaderService.initializeCache();
	}, [])

	return (
		<ThemeProvider>
			<SelectionProvider>
				<Header />
				<AnimatePresence mode='popLayout'>
					<Routes location={location} key={location.pathname}>
						<Route path='/' element={<Layout left={<Landing side={'left'} />} right={<Landing side={'right'} />} />} />
						<Route path='/map' element={<MainSearch />} />
						<Route path='/test' element={<Layout left={<Landing side={'right'} />} right={<Landing side={'left'} />} />} />
						<Route path='/search' element={ <Layout left={<Search side={'left'} />} right={<Search side={'right'} />} /> } />
					</Routes>
				</AnimatePresence>
			</SelectionProvider>
		</ThemeProvider>
	)
}

export default App
