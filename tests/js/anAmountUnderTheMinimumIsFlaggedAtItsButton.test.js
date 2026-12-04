/**
 * A preset under the form's minimum can be picked but never donated. The refusal was printed under the custom amount
 * box and marked the box invalid, so the donor read it as the box asking for a figure. It belongs to the button.
 */

import { render } from 'preact';
import { act } from 'preact/test-utils';

import AmountStep from '../../assets/donation-form/steps/AmountStep';
import { setActiveNumberFormat } from '../../assets/donation-form/util/format';
import { presetsUnderMinimum } from '../../assets/admin/forms/blocks/donation-amount/minimum';

const UK = { decimalPlaces: 2, decimalSep: '.', thousandSep: ',', symbolPosition: 'before', symbol: '£' };
const REFUSAL = 'Minimum donation is £1.00.';

function renderStep( cents, { allowCustom = true } = {} ) {
    setActiveNumberFormat( UK );
    const host = document.createElement( 'div' );
    document.body.appendChild( host );
    act( () => {
        render(
            <AmountStep
                step={ { presets: [ 95, 500, 1000 ], allowCustom } }
                state={ {
                    values:         { amount_cents: cents },
                    errors:         { amount_cents: REFUSAL },
                    currency:       'GBP',
                    presetCurrency: 'GBP',
                    fx:             { base: 'GBP', rates: {} },
                } }
                dispatch={ () => {} }
                config={ { i18n: { customAmount: 'Custom amount' }, currencies: [], currencySwitcherPositioned: true } }
            />,
            host
        );
    } );
    return host;
}

const children = ( host ) => [ ...host.querySelector( '.gratora-form__amount' ).children ];
const errorIndex = ( host ) => children( host ).findIndex( ( el ) => el.classList.contains( 'gratora-form__field-error' ) );
const index = ( host, cls ) => children( host ).findIndex( ( el ) => el.classList.contains( cls ) );
const invalidButtons = ( host ) => [ ...host.querySelectorAll( '.gratora-form__preset[aria-invalid="true"]' ) ].map( ( b ) => b.textContent );

afterEach( () => {
    document.body.innerHTML = '';
} );

describe( 'a picked amount the form refuses', () => {
    it( 'shows the refusal under the buttons, before the custom box', () => {
        const host = renderStep( 95 );
        expect( errorIndex( host ) ).toBe( index( host, 'gratora-form__presets' ) + 1 );
        expect( errorIndex( host ) ).toBeLessThan( index( host, 'gratora-form__custom' ) );
    } );

    it( 'marks the picked button invalid and leaves the custom box alone', () => {
        const host = renderStep( 95 );
        expect( invalidButtons( host ) ).toEqual( [ '£0.95' ] );
        expect( host.querySelector( '.gratora-amount__input' ).hasAttribute( 'aria-invalid' ) ).toBe( false );
    } );

    it( 'marks the picked button on a form without a custom box', () => {
        const host = renderStep( 95, { allowCustom: false } );
        expect( invalidButtons( host ) ).toEqual( [ '£0.95' ] );
        expect( errorIndex( host ) ).toBe( index( host, 'gratora-form__presets' ) + 1 );
    } );
} );

describe( 'a typed amount the form refuses', () => {
    it( 'keeps the refusal under the custom box and marks the box', () => {
        const host = renderStep( 50 );
        expect( errorIndex( host ) ).toBe( index( host, 'gratora-form__custom' ) + 1 );
        expect( host.querySelector( '.gratora-amount__input' ).getAttribute( 'aria-invalid' ) ).toBe( 'true' );
        expect( invalidButtons( host ) ).toEqual( [] );
    } );
} );

describe( 'the editor lists the amounts a donor could pick but not donate', () => {
    const presets = [ { cents: 95 }, { cents: 150 }, { cents: 500 } ];

    it( 'measures against the site minimum', () => {
        expect( presetsUnderMinimum( presets, { siteMinCents: 100, minCents: 0, allowCustom: true } ) ).toEqual( [ 95 ] );
    } );

    it( 'measures against the block minimum when it is higher and a donor can type', () => {
        expect( presetsUnderMinimum( presets, { siteMinCents: 100, minCents: 200, allowCustom: true } ) ).toEqual( [ 95, 150 ] );
    } );

    it( 'ignores the block minimum on a presets-only block, which does not carry one', () => {
        expect( presetsUnderMinimum( presets, { siteMinCents: 100, minCents: 200, allowCustom: false } ) ).toEqual( [ 95 ] );
    } );

    it( 'leaves out an empty amount, which the form drops before a donor sees it', () => {
        expect( presetsUnderMinimum( [ { cents: 0 }, ...presets ], { siteMinCents: 100, minCents: 0, allowCustom: true } ) ).toEqual( [ 95 ] );
    } );

    it( 'lists nothing when the site has no minimum', () => {
        expect( presetsUnderMinimum( presets, { siteMinCents: 0, minCents: 0, allowCustom: true } ) ).toEqual( [] );
    } );
} );
