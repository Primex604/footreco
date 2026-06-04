import styles from './landing.module.scss';
import { Link } from 'react-router-dom';

function Landing({side}:any) {
	const leagues = [
		{ id: 'eng', name: 'Premier League', flag: '🇬🇧', color: '#3d195b', url: '/test' },
		{ id: 'esp', name: 'La Liga', flag: '🇪🇸', color: '#ee1c25', url: '/test'  },
		{ id: 'ita', name: 'Serie A', flag: '🇮🇹', color: '#008fd7', url: '/test'  },
		{ id: 'ger', name: 'Bundesliga', flag: '🇩🇪', color: '#d2021b', url: '/test'  },
	];

	const handleQuickOption = () => {
		
	}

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
					</aside>

					<main className={styles.feed}>
						<header className={styles.feedHeader}>
							<h1>LATEST <span>UPDATES</span></h1>
							<div className={styles.datePicker}>TODAY, 13 APR</div>
						</header>

						{leagues.map(l => (
							<section key={l.id} className={styles.leagueSection}>
								<div className={styles.leagueBar} style={{ '--brand': l.color } as any}>
									<span>{l.name}</span>
									<button>VIEW TABLE</button>
								</div>

								<div className={styles.matchList}>
									{/* Ejemplo de fila de partido tipo Promiedos */}
									<div className={styles.matchRow}>
										<span className={styles.time}>20:45</span>
										<span className={styles.team}>Arsenal</span>
										<span className={styles.score}>0 - 0</span>
										<span className={styles.team}>Chelsea</span>
										<span className={styles.live}>LIVE</span>
									</div>
								</div>
							</section>
						))}
					</main>
				</>
			)}
		</div>
	);
};

export default Landing;