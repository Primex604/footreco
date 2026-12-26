import styles from './shortcuts.module.scss';
import { useTL } from '../../contexts/translationContext';
import pageLogo from '/footreco.svg';
import { Link } from 'react-router-dom';

function Shortcuts(){
    const {t} = useTL()
    
    const options = [
        { id: 1, name: t('header.home'), icon: 'fas fa-home', url: '/', active: true},
        { id: 2, name: t('header.tournaments'), icon: 'fas fa-trophy', url: '/tournaments', active: true},
        { id: 3, name: t('header.teams'), icon: 'fas fa-shield', url: '', active: false},
        { id: 4, name: t('header.players'), icon: 'fa-solid fa-users', url: '', active: false},
    ]
    const tools = [
        { id: 1, name: t('header.rankings'), icon: 'fa-solid fa-ranking-star', url: '', active: false},
        { id: 2, name: t('header.analysis'), icon: 'fa-solid fa-magnifying-glass', url: '', active: false},
    ]
    const links = [
		{ id: 'fifa', label: t('header.fifa'), class: 'fa-solid fa-futbol', link: 'https://inside.fifa.com/fifa-world-ranking/men', active: true},
		{ id: 'github', label: 'Github', class: 'fa-brands fa-github', link: 'https://github.com/Primex604', active: true},
		{ id: 'dev', label: t('header.devNotes'), class: 'fa-solid fa-code', link: '', active: false},
		{ id: 'contact', label: t('header.contact'), class: 'fa-solid fa-envelope', link: '', active: false}
    ]

    const openExternal = (link: any) => {
		if(link){
			window.open(link, "_blank", "noopener,noreferrer")
		}
	}

    return(
        <div className={styles.dashboard}>
            <aside className={styles.sidebar}>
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
                <h3 className={styles.sectionTitle}>SECTIONS</h3>
                <nav>
                    {options.map(op => (
                        <Link to={op.url} viewTransition key={op.id} className={op.active ? '' : styles.disabled}>
                            <button className={styles.sideItem}>
                                <i className={op.icon}></i>{op.name}
                            </button>
                        </Link>
                    ))}
                </nav>

                <h3 className={styles.sectionTitle}>TOOLS</h3>
                <nav>
                    {tools.map(tls => (
                        <Link to={tls.url} viewTransition key={tls.id} className={tls.active ? '' : styles.disabled}>
                            <button className={styles.sideItem}>
                                <i className={tls.icon}></i>{tls.name}
                            </button>
                        </Link>
                    ))}
                </nav>

                <h3 className={styles.sectionTitle}>RESOURCES</h3>
                <nav>
                    {links.map(lk => (
						<button key={lk.id} className={`${styles.sideItem} ${lk.active ? '' : styles.disabled}`} onClick={() => openExternal(lk.link)} >
							<i className={lk.class}></i>{lk.label}
						</button>
                    ))}
                </nav>
            </aside>
        </div>
    )
}

export default Shortcuts;