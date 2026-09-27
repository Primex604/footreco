import styles from './shortcuts.module.scss';
import { useTL } from '../../contexts/translationContext';
import pageLogo from '/footreco.svg';
import { Link } from 'react-router-dom';

function Shortcuts(){
    const {t} = useTL()
    
    const options = [
        { id: 1, name: 'Home', icon: 'fas fa-home', url: '/', active: true},
        { id: 2, name: 'Tournaments', icon: 'fas fa-trophy', url: '/search', active: true},
        { id: 3, name: 'Teams', icon: 'fas fa-shield', url: '/map', active: false},
        { id: 4, name: 'Players', icon: 'fa-solid fa-users', url: '/map', active: false},
    ]
    const links = [
		{ id: 'github', label: 'Github', class: 'fa-brands fa-github', link: 'https://github.com/Primex604'},
		{ id: 'dev', label: t('header.devNotes'), class: 'fa-solid fa-code', link: ''},
		{ id: 'contact', label: 'Contact', class: 'fa-solid fa-envelope', link: ''}
    ]

    const openExternal = (link: any) => {
		if(link){
			window.open(link, "_blank", "noopener,noreferrer")
		}
	}

    return(
        <div className={styles.dashboard}>
            <aside className={styles.sidebar}>
                <h3 className={styles.sectionTitle}>TOOLS</h3>
                <nav>
                    {options.map(op => (
                        <Link to={op.url} viewTransition key={op.id}>
                            <button className={styles.sideItem}>
                                <i className={op.icon}></i>{op.name}
                            </button>
                        </Link>
                    ))}
                </nav>

                <h3 className={styles.sectionTitle}>RESOURCES</h3>
                <nav>
                    {links.map(lk => (
						<button key={lk.id} className={styles.sideItem} onClick={() => openExternal(lk.link)}>
							<i className={lk.class}></i>{lk.label}
						</button>
                    ))}
                </nav>
            </aside>
        </div>
    )
}

export default Shortcuts;