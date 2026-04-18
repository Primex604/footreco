import { useState } from 'react';
import styles from './Header.module.scss';

function Header() {
	const [search, setSearch] = useState('');

	return (
		<header className={styles.header}>
			<div className={styles.container}>
				{/* Logo Section */}
				<div className={styles.logo}>
					<span className={styles.accent}>FOOT</span>RECO
				</div>

				{/* Search Bar: Crítica para navegar 4M de registros */}
				<div className={styles.searchWrapper}>
					<input
						type="text"
						placeholder="Search teams, leagues or matches..."
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						className={styles.searchInput}
					/>
					<kbd className={styles.searchShortcut}>Ctrl K</kbd>
				</div>

				{/* Navigation / Actions */}
				<nav className={styles.nav}>
					<button className={styles.navItem}>Live</button>
					<button className={styles.navItem}>Leagues</button>
					<button className={styles.navItem}>Cups</button>
					<div className={styles.divider}></div>
					<time className={styles.clock}>20:45 GMT</time>
				</nav>
			</div>
		</header>
	);
};

export default Header;
