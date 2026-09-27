import { useState } from 'react';
// import { useTheme } from '../../contexts/themeContext';
import styles from './header.module.scss';
import pageLogo from '/footreco.svg';
import { useTL } from '../../contexts/translationContext';

function Header() {
	const {t} = useTL()
  	// const { theme, toggleTheme } = useTheme();
	const [search, setSearch] = useState('');

	const tabs = [
		{label: 'Github', class: 'fa-brands fa-github', link: 'https://github.com/Primex604'},
		{label: t('header.devNotes'), class: 'fa-solid fa-code', link: ''},
		{label: 'Contact', class: 'fa-solid fa-envelope', link: ''}
	]

	const openExternal = (link: any) => {
		if(link){
			window.open(link, "_blank", "noopener,noreferrer")
		}
	}

	return (
		<header className={styles.header}>
			<div className={styles.container}>
				{/* Logo Section */}
				<div className={styles.logo} >
					{pageLogo ?
						<img src={pageLogo}  width={150}/>
					:
					<>
						<span><span className={styles.accent}>FOOT</span>RECO</span>
						<time className={styles.clock}>20:45 GMT</time>
					</>
					}
				</div>

				<div className={styles.headerTabs}>
					{tabs.map((tab, idx) => (
						<button key={idx} className={styles.tab} onClick={() => openExternal(tab.link)}>
							<i className={tab.class}></i>{tab.label}
						</button>
					))}
				</div>
			</div>
		</header>
	);
};

export default Header;


// OLD VER
		// <header className={styles.header}>
		// 	<div className={styles.container}>
		// 		{/* Logo Section */}
		// 		<div className={styles.logo}>
		// 			<span className={styles.accent}>FOOT</span>RECO
		// 		</div>

		// 		{/* Search Bar: Crítica para navegar 4M de registros */}
		// 		<div className={styles.searchWrapper}>
		// 			<input
		// 				type="text"
		// 				placeholder="Search teams, leagues or matches..."
		// 				value={search}
		// 				onChange={(e) => setSearch(e.target.value)}
		// 				className={styles.searchInput}
		// 			/>
		// 		</div>

		// 		{/* Navigation / Actions */}
		// 		<nav className={styles.nav}>
		// 			<button className={styles.navItem}>Live</button>
		// 			<button className={styles.navItem}>Leagues</button>
		// 			<button className={styles.navItem}>Cups</button>
		// 			<div className={styles.divider}></div>

		// 			{/* NEW: Theme Toggle Button */}
		// 			<button onClick={toggleTheme} className={styles.themeToggle}>
		// 				{theme === 'Classic' ? 'Modern' : 'Classic'}
		// 			</button>

		// 			<time className={styles.clock}>20:45 GMT</time>
		// 		</nav>
		// 	</div>
		// </header>