import { useEffect } from 'react'
import './App.scss'
import Layout from './Layout'
import Landing from './components/landing/landing'
import MainSearch from './components/main-search/main-search'
import { dataLoaderService } from './services/dataLoaderService'
import { ThemeProvider } from './contexts/themeContext'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import Header from './components/header/header'
import Search from './components/search/search'
import Container from './Container'
import MatchCompact from './components/match-compact/match-compact'
import { LayoutProvider } from './contexts/layoutContext'
import i18n from './i18n' //DON'T REMOVE
import { TranslationProvider } from './contexts/translationContext'
import SeasonData from './components/season-data/season-data'
import { useIdbStore } from './contexts/store'

function App() {
	const location = useLocation();
	const isStoreAvailable = useIdbStore((state:any) => state.isStoreAvailable)
	const setStoreAvailable = useIdbStore((state:any) => state.setStoreAvailable)

	useEffect(() => {
		const idbInit = async () => {
			setStoreAvailable(dataLoaderService.isDbAvailable())
			const isAvailable = await isStoreAvailable

			// if(isAvailable){
				dataLoaderService.initializeCache();
			// } else{
			// 	console.warn('Indexeddb not available, fallback to regular API call')
			// }
		}

		idbInit()
	}, [])

	return (
		<LayoutProvider>
			<ThemeProvider>
				<TranslationProvider>
					<AnimatePresence mode='popLayout'>
						<Routes location={location} key={location.pathname.split('/')[1] || '/'}>
							<Route element={<Layout /> }>
								<Route 
									path='/' 
									element={
										<Container 
											left={<Landing side={'left'} />} 
											right={<Landing side={'right'} />} 
										/>
									} 
								/>
								<Route path='/map' element={<MainSearch />} />
								<Route path='tournaments'>
									<Route 
										index
										element={
											<Container 
												left={<Search mode={'search'} />} 
												right={<Search mode={'country'} />} 
											/>
										}
									/>
									<Route path=':countryId'>
										<Route 
											index 
											element={
												<Container
													left={<Search mode={'search'} />} 
													right={<Search mode={'country'} />} 
												/>
											}
										/>
										<Route path=':tournamentId'>
											<Route
												index
												element={
													<Container
														left={<Search mode={'tournament'} />}
														right={<MatchCompact/>}
													/>
												}
											/>
											<Route
												path=':seasonId'
												element={
													<Container
														left={<SeasonData/>}
														right={<MatchCompact/>}
													/>
												}
											/>
										</Route>
									</Route>
								</Route>
							</Route>
						</Routes>
					</AnimatePresence>
				</TranslationProvider>
			</ThemeProvider>
		</LayoutProvider>
	)
}

export default App
