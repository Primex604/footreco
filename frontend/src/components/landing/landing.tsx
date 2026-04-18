import styles from './landing.module.scss';

function Landing() {
	const leagues = [
		{ id: 'eng', name: 'Premier League', flag: '🇬🇧', color: '#3d195b' },
		{ id: 'esp', name: 'La Liga', flag: '🇪🇸', color: '#ee1c25' },
		{ id: 'ita', name: 'Serie A', flag: '🇮🇹', color: '#008fd7' },
		{ id: 'ger', name: 'Bundesliga', flag: '🇩🇪', color: '#d2021b' },
	];

	return (
		<div className={styles.dashboard}>
			{/* Columna Izquierda: Acceso Rápido (Funnel) */}
			<aside className={styles.sidebar}>
				<h3 className={styles.sectionTitle}>TOP LEAGUES</h3>
				<nav>
					{leagues.map(l => (
						<button key={l.id} className={styles.sideItem}>
							<span className={styles.flag}>{l.flag}</span>
							{l.name}
						</button>
					))}
				</nav>

				<h3 className={styles.sectionTitle}>ARCHIVE</h3>
				<div className={styles.yearGrid}>
					{['1910s', '1950s', '1990s', '2020s'].map(y => (
						<button key={y} className={styles.yearBtn}>{y}</button>
					))}
				</div>
			</aside>

			{/* Columna Central: Contenido Principal (Feed) */}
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

			{/* Columna Derecha: Datos Históricos (Curiosidades) */}
			<aside className={styles.widgets}>
				<div className={styles.widgetCard}>
					<h4>ON THIS DAY (1910)</h4>
					<p>The biggest archive record of April 13th...</p>
				</div>
			</aside>
		</div>
	);
};

export default Landing;