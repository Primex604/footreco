import styles from './shortcuts.module.scss';

function Shortcuts(){
    const leagues = [
		{ id: 'eng', name: 'Premier League', flag: '🇬🇧', color: '#3d195b' },
		{ id: 'esp', name: 'La Liga', flag: '🇪🇸', color: '#ee1c25' },
		{ id: 'ita', name: 'Serie A', flag: '🇮🇹', color: '#008fd7' },
		{ id: 'ger', name: 'Bundesliga', flag: '🇩🇪', color: '#d2021b' },
	];

    return(
        <div>
            <span>Popular Leagues</span>
            <hr/>
            <div>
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
                </aside>
            </div>
        </div>
    )
}

export default Shortcuts;