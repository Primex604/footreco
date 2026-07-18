import { useEffect, useState } from 'react';
import { matchService } from '../../services/matchService';
import styles from './landing.module.scss';
import { Link } from 'react-router-dom';
import { countryService } from '../../services/countryService';

function Landing({side}:any) {
	const [latestData, setLatest] = useState([])
	const [currentLatest, setCurrentLatest] = useState(0)
	const date = new Date();
	
	useEffect(() => {
		const loadLatestData = async () => {
			const data = await matchService.getTodayMatches()

			if(data.length !== 0){
				setLatest(data)
			}
		}

		if(latestData.length === 0){
			loadLatestData()
		}
	}, [])
	const leagues = [
		{ id: 'eng', name: 'Premier League', flag: '🇬🇧', color: '#3d195b', url: '/test' },
		{ id: 'esp', name: 'La Liga', flag: '🇪🇸', color: '#ee1c25', url: '/test'  },
		{ id: 'ita', name: 'Serie A', flag: '🇮🇹', color: '#008fd7', url: '/test'  },
		{ id: 'ger', name: 'Bundesliga', flag: '🇩🇪', color: '#d2021b', url: '/test'  },
	];

	const timeToMinutes = (timeString: string) => {
		const [hours, minutes] = timeString.split(':').map(Number);
		return (hours * 60) + minutes;
	};

	const handleQuickOption = () => {
		
	}

	console.log(latestData)

	return (
		<div className={styles.dashboard}>
			{/* Columna Izquierda: Acceso Rápido (Funnel) */}
			{(side === 'left' || !side) && (
				<>
					<aside className={styles.sidebar}>
						<h3 className={styles.sectionTitle}>TOP LEAGUES</h3>
						<nav>
							{leagues.map(l => (
								<Link to={l.url} viewTransition key={l.id} className={styles.sideItem}>
									<span className={styles.flag}>{l.flag}</span>
									{l.name}
								</Link>
							))}
						</nav>

						<h3 className={styles.sectionTitle}>TOOLS</h3>
						<nav>
							<Link to={'/search'} viewTransition className={styles.sideItem}>
								<span>Search</span>
							</Link>
						</nav>
					</aside>
					
				</>
			)}

			{(side === 'right' || !side) && (
				<>
					<aside className={styles.widgets}>
						<div className={styles.widgetCard}>
							<h4>ON THIS DAY (1910)</h4>
							<p>The biggest archive record of April 13th...</p>
						</div>
						<div>
							{latestData.map((t:any, index) => (
								<p key={index}>{t.szn_label}</p>
							))}
						</div>
					</aside>

					<main className={styles.feed}>
						<header className={styles.feedHeader}>
							<h1>LATEST <span>UPDATES</span></h1>
							
							<div className={styles.datePicker}>
								{`${date.toLocaleString(navigator.language ||'en-US', { weekday: 'short' })} ${date.getDate()}, ${date.toLocaleString(navigator.language || 'en-US', { month: 'long' })}, ${date.getFullYear()}`}
							</div>
						</header>

						{latestData.length !== 0 && (
							<>
								{console.log((latestData[currentLatest] as any).matchday_data)}								
								{(latestData[currentLatest] as any).matchday_data.map((mat:any) => {
									const matchtime = new Date(mat.matchdate).toLocaleTimeString(navigator.language || 'en-US', {
										hour: '2-digit',
										minute: '2-digit',
										hour12: false
									})
									const currentTime = date.toLocaleTimeString(navigator.language || 'en-US', {
										hour: '2-digit',
										minute: '2-digit',
										hour12: false
									})
									console.log(mat)
									console.log(matchtime)
									console.log(timeToMinutes(matchtime))
									console.log(timeToMinutes(currentTime))

									return(
										<section key={mat.match_number} className={styles.leagueSection}>
											{/* <div className={styles.leagueBar}>
												<span>{(latestData[currentLatest] as any).szn_label}</span>
												<button>VIEW TABLE</button>
											</div> */}

											<div className={styles.matchList}>
												<div className={styles.matchRow}>
													<div className={styles.schedule}>
														<span className={styles.time}>{matchtime}</span>

														<span className={styles.live}>LIVE</span>
													</div>
													<img src={countryService.getFlag(mat.home_logo)} width={25}/>
													<span className={styles.team}>{mat.home_team}</span>
													<div className={styles.scoreBox}>
														<span className={styles.score}>{mat.match_end != null ? mat.match_end : ' '}</span>
														<span className={styles.score}>{mat.home_score != null ? mat.home_score : ' '}  - {mat.away_score != null ? mat.away_score : ' '}</span>
														{mat.home_pens !== null && mat.away_pens !== null && (
															<span className={styles.score}>({mat.home_pens})  ({mat.away_pens})</span>
														)}
													</div>
													<span className={styles.team}>{mat.away_team}</span>
													<img src={countryService.getFlag(mat.away_logo)} width={25}/>
													<span className={styles.live}>{mat.match_status}</span>
												</div>
											</div>
										</section>
									)
								})}
							</>
						)}

						{/* {latestData[currentLatest].matchday_data.map(l => (
							<section key={l.id} className={styles.leagueSection}>
								<div className={styles.leagueBar} style={{ '--brand': l.color } as any}>
									<span>{l.name}</span>
									<button>VIEW TABLE</button>
								</div>

								<div className={styles.matchList}>
									<div className={styles.matchRow}>
										<span className={styles.time}>20:45</span>
										<span className={styles.team}>Arsenal</span>
										<span className={styles.score}>0 - 0</span>
										<span className={styles.team}>Chelsea</span>
										<span className={styles.live}>LIVE</span>
									</div>
								</div>
							</section>
						))} */}
					</main>
				</>
			)}
		</div>
	);
};

export default Landing;