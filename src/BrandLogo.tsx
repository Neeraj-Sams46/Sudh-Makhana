type BrandLogoProps = {
  className?: string
  variant?: 'full' | 'icon'
}

export function BrandLogo({ className = '', variant = 'full' }: BrandLogoProps) {
  const classes = ['brand-logo', `brand-logo-${variant}`, className].filter(Boolean).join(' ')
  const src = variant === 'icon'
    ? '/sudh-makhana-lotus-icon.png'
    : '/Sudh Makhana Nature-Inspired Branding(1).png'

  return <img className={classes} src={src} alt="Sudh Makhana" />
}
