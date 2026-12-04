/** @jsxImportSource preact */

import { formatAmount } from '../util/format';
import { displayPreset, roundToCurrency } from '../util/fx';
import { decodeEntities } from '@gratora/ui/utils/text';
import AmountInput from '../components/AmountInput';
import CurrencySwitcher from '../components/CurrencySwitcher';

export default function AmountStep( { step, state, dispatch, config } ) {
    const cents       = state.values.amount_cents;
    // Presets are authored in state.presetCurrency; show + charge them in the
    // currency the donor has selected (converted, nice-rounded).
    const presets     = ( step.presets || [] ).map( normalizePreset ).map( ( p ) => ( {
        ...p,
        cents: displayPreset( state.fx, p.cents, state.presetCurrency, state.currency ),
    } ) );
    const allowCustom = step.allowCustom !== false;
    const isCustom    = ! presets.find( ( p ) => p.cents === cents );
    const error       = state.errors[ 'amount_cents' ];
    // A refused button is the button's fault: under the custom box it read as the box asking for a figure.
    const buttonError = !! error && ! isCustom;
    const errorLine   = error && <p class="gratora-form__field-error" role="alert">{ error }</p>;
    const currencies  = config.currencies || [];

    const setCents = ( c ) => dispatch( { type: 'SET_AMOUNT', cents: c } );
    const setCurrency = ( c ) => dispatch( { type: 'SET_CURRENCY', currency: c } );

    return (
        <div class="gratora-form__amount">
            { ! config.currencySwitcherPositioned && (
                <CurrencySwitcher
                    currencies={ currencies }
                    currency={ state.currency }
                    onChange={ setCurrency }
                    variant={ ( config.currencySwitcher || {} ).style }
                    align={ ( config.currencySwitcher || {} ).align }
                    label={ ( config.currencySwitcher || {} ).label }
                    ariaLabel={ config.i18n.currency }
                />
            ) }

            { presets.length > 0 && (
            <div class="gratora-form__presets" role="radiogroup" aria-label={ config.i18n.amount || 'Donation amount' }>
                { presets.map( ( p, i ) => (
                    <button
                        type="button"
                        key={ i }
                        role="radio"
                        aria-checked={ cents === p.cents }
                        aria-invalid={ buttonError && cents === p.cents ? 'true' : undefined }
                        class={ `gratora-form__preset${ cents === p.cents ? ' is-selected' : '' }${ p.impact ? ' has-impact' : '' }` }
                        onClick={ () => setCents( p.cents ) }
                    >
                        <span class="gratora-form__preset-amount">{ formatAmount( p.cents, state.currency ) }</span>
                        { p.impact && <span class="gratora-form__preset-impact">{ decodeEntities( p.impact ) }</span> }
                    </button>
                ) ) }
            </div>
            ) }

            { buttonError && errorLine }

            { allowCustom && (
                <div class="gratora-form__custom">
                    <AmountInput
                        value={ isCustom && cents > 0 ? cents / 100 : 0 }
                        onChange={ ( n ) => {
                            const nextCents = Math.max( 0, Math.round( Number( n || 0 ) * 100 ) );
                            setCents( roundToCurrency( nextCents, state.currency ) );
                        } }
                        currency={ state.currency }
                        min={ 0 }
                        ariaInvalid={ !! error && isCustom }
                        placeholder={ config.i18n.customAmount }
                        inputProps={ { 'aria-label': config.i18n.customAmount } }
                    />
                </div>
            ) }

            { ! buttonError && errorLine }
        </div>
    );
}

function normalizePreset( p ) {
    if ( typeof p === 'number' ) return { cents: p, impact: '', preselected: false };
    return {
        cents:   Number( p?.cents ) || 0,
        impact:  String( p?.impact || '' ),
        preselected: !! p?.preselected,
    };
}
