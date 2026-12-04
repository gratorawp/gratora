// The bar a donation must clear, as the runtime and the server measure it: the site minimum, raised by the block's
// own where a donor can type, since a presets-only block does not carry one.
export function minimumCents( { siteMinCents = 0, minCents = 0, allowCustom = true } ) {
    return Math.max( Number( siteMinCents ) || 0, allowCustom ? Number( minCents ) || 0 : 0 );
}

export function presetsUnderMinimum( presets, limits ) {
    const min = minimumCents( limits );
    // An empty amount is dropped before the form renders, so no donor is shown it.
    return min > 0 ? presets.map( ( p ) => p.cents ).filter( ( cents ) => cents > 0 && cents < min ) : [];
}

export function siteMinimumCents() {
    return Number( typeof window !== 'undefined' ? window.gratora?.forms?.min_amount_cents : 0 ) || 0;
}
