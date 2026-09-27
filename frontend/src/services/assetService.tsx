
export const TeamBadge = ({path, className, size, countryFlag = true}: {path: string | null, className?: string, size?: number, countryFlag?: boolean}) => {
    if(countryFlag){
        return(
            <CountryFlag code={path} className={className} size={size}/>
        )
    }
}

export const CountryFlag = ({code, className, size = 50}: {code: string | null, className?: string, size?: number}) => {
    const placeholder = 'xx'
    
    return(
        <img 
            src={`/src/assets/countries/${code || placeholder}.svg`}
            loading="lazy"
            height={size} 
            width={size}
            alt={`${code || 'Placeholder'} flag`}
            className={className}

        />
    )
}
