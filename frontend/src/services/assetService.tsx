import { AdvancedImage, lazyload, placeholder } from '@cloudinary/react';
import { pad } from '@cloudinary/url-gen/actions/resize';
import { Cloudinary } from '@cloudinary/url-gen/index';

const cld = new Cloudinary({ cloud: { cloudName: 'dmgbomm6x'}})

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

export const getAssetImage = (publicId: string, altText: string, classname: any) => {
    const image = cld.image(publicId).format('auto').quality('auto').resize(pad());

    return(
        <AdvancedImage 
            cldImg={image}
            plugins={[lazyload(), placeholder({mode: 'blur'})]}
            alt={altText}
            className={classname}
        />
    )
}