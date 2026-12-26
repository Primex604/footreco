import { Link, useLocation } from 'react-router-dom';
import styles from './breadcrumb.module.scss';

function Breadcrumb(){
    const location = useLocation()

    const pathSegments = location.pathname.split('/').filter(Boolean)
    const breadcrumbPairs = pathSegments.map((segment, index) => {
        const fullPath = `${pathSegments.slice(0, index+1).join('/')}`

        
        const capitalized = segment.replace(/\b\w/g, (char:string) => char.toUpperCase());
        const label = capitalized.replaceAll('-',' ')

        return [label, fullPath]
    })

    const allCrumbs = [['Home', '/'], ...breadcrumbPairs]

    return (
        <div className={styles.breadContainer}>
            {/* <div className={styles.backButton}>
                <i className={`fa-solid fa-arrow-turn-up ${styles.rotate}`}></i> Back
            </div> */}
            {allCrumbs.map(([label, fullPath], index) => {
                const isLast = index === allCrumbs.length - 1

                if(label == 'Home'){
                    return(
                        <Link to={'/'}><i className='fa fa-home'/>{` ${label}`}</Link>
                    )
                }

                return(
                    <>
                        <span className={styles.separator}>{'-'}</span>
                        {isLast ? (
                            <span>{`${label}`}</span>
                        ) : (
                            <Link to={`${fullPath}`}>{`${label}`}</Link>
                        )}
                    </>
                )
            })}
        </div>
    )
}

export default Breadcrumb;