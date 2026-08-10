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
import Container from './Container'
import MatchCompact from './components/match-compact/match-compact'
import { LayoutProvider } from './contexts/layoutContext'
import i18n from './i18n' //DON'T REMOVE
import { TranslationProvider } from './contexts/translationContext'

function App() {
	const location = useLocation();

	useEffect(() => {
		dataLoaderService.initializeCache();
	}, [])

	return (
		<LayoutProvider>
			<ThemeProvider>
				<TranslationProvider>
					<SelectionProvider>
						<Header />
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
									<Route path='search'>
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
											<Route
												path=':tournamentId'
												element={
													<Container
														left={<Search mode={'tournament'} />}
														right={<MatchCompact/>}
													/>
												}
											/>
										</Route>
									</Route>
								{/* 
								<Route index element={ <Layout left={<Search mode={'search'} />} right={<Search mode={'country'} />} /> } />
								<Route path=':countryId' element={ <Layout left={<Search mode={'search'} />} right={<Search mode={'country'} />} /> } />
								<Route path='tournament/:tourId' element={ <Layout left={<Search mode={'country'} />} right={<Search mode={'tournament'}/>} /> } />
								</Route> */}
								</Route>
							</Routes>
						</AnimatePresence>
					</SelectionProvider>
				</TranslationProvider>
			</ThemeProvider>
		</LayoutProvider>
	)
}

export default App
