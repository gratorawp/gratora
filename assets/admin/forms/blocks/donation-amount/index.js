import { useBlockProps, InspectorControls, RichText } from '@wordpress/block-editor';
import { PanelBody, ToggleControl, TextControl, Notice } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { formatAmount, defaultCurrency } from '../../../_shared/format';
import { BlockIcons } from '../_shared/block-icons';
import Segmented from '../../../_shared/components/Segmented';
import AmountInput from '../../../_shared/components/AmountInput';
import { minimumCents, presetsUnderMinimum, siteMinimumCents } from './minimum';

const NAME = 'gratora/donation-amount';

// Stable per-row id so React keys survive reorder/delete instead of tracking
// array position. Persisted in attributes; the server normaliser ignores it.
const uid = () => Math.random().toString( 36 ).slice( 2, 9 );

const DEFAULT_PRESETS = [
    { id: 'preset-1', cents: 1000,  impact: '', preselected: false },
    { id: 'preset-2', cents: 2500,  impact: '', preselected: false },
    { id: 'preset-3', cents: 5000,  impact: '', preselected: false },
    { id: 'preset-4', cents: 10000, impact: '', preselected: false },
];

// The minimum bounds what a donor types, so it belongs wherever a donor can
// type: an open-amount block always, a multi-level one while custom amounts
// are on. The server asks the same question before it enforces one.
export const acceptsTypedAmount = ( donationType, allowCustom ) =>
    donationType === 'fixed' || !! allowCustom;

function normalizePresets( presets ) {
    if ( ! Array.isArray( presets ) ) return DEFAULT_PRESETS;
    return presets.map( ( p ) => {
        if ( typeof p === 'number' ) return { cents: Math.max( 0, p ), impact: '', preselected: false };
        return {
            id:      p?.id,
            cents:   Math.max( 0, Number( p?.cents ) || 0 ),
            impact:  String( p?.impact || '' ),
            preselected: !! p?.preselected,
        };
    } );
}

// "£0.50 and £0.95", in the editor's own language.
function listOf( items ) {
    try {
        return new Intl.ListFormat( document.documentElement.lang || undefined, { type: 'conjunction' } ).format( items );
    } catch ( _e ) {
        return items.join( ', ' );
    }
}

function Edit( { attributes, setAttributes, clientId } ) {
    // Preview in the org currency, not a hardcoded USD, when the block has none.
    const { allowCustom = true, currency: currencyAttr = '', donationType = 'multi', minCents = 0 } = attributes;
    const currency = currencyAttr || defaultCurrency();
    const presets = normalizePresets( attributes.presets );
    const siteMinCents = siteMinimumCents();
    const typed        = acceptsTypedAmount( donationType, allowCustom );
    const limits       = { siteMinCents, minCents, allowCustom: typed };
    const underMinimum = donationType === 'multi' ? presetsUnderMinimum( presets, limits ) : [];
    const minimumHelp  = siteMinCents > 0
        ? sprintf(
            /* translators: %s: the site's minimum donation, formatted. */
            __( 'The site minimum of %s always applies. Enter a higher amount to raise it for this form.', 'gratora-donation-platform' ),
            formatAmount( siteMinCents, currency )
        )
        : __( 'Leave empty for no minimum.', 'gratora-donation-platform' );

    const blockProps = useBlockProps( {
        style: { padding: 16 },
    } );

    const [ dragIndex, setDragIndex ] = useState( null );

    const updatePreset = ( i, patch ) => {
        const next = presets.map( ( p, idx ) => idx === i ? { ...p, ...patch } : p );
        setAttributes( { presets: next } );
    };

    const addPreset = () => {
        const lastCents = presets.length ? presets[ presets.length - 1 ].cents : 0;
        const nextCents = lastCents > 0 ? lastCents * 2 : 1000;
        setAttributes( { presets: [ ...presets, { id: uid(), cents: nextCents, impact: '', preselected: false } ] } );
    };

    const removePreset = ( i ) => {
        if ( presets.length <= 1 ) return;
        setAttributes( { presets: presets.filter( ( _, idx ) => idx !== i ) } );
    };

    const reorder = ( from, to ) => {
        if ( from === null || from === to ) return;
        if ( from < 0 || to < 0 || from >= presets.length || to >= presets.length ) return;
        const next = presets.slice();
        const [ moved ] = next.splice( from, 1 );
        next.splice( to, 0, moved );
        setAttributes( { presets: next } );
    };

    const setPreselected = ( i ) => setAttributes( {
        presets: presets.map( ( p, idx ) => ( {
            ...p,
            preselected: idx === i ? ! p.preselected : false,
        } ) ),
    } );

    return (
        <>
            <InspectorControls>
                <PanelBody title={ __( 'Amounts', 'gratora-donation-platform' ) } initialOpen>
                    <Segmented
                        label={ __( 'Donation type', 'gratora-donation-platform' ) }
                        value={ donationType }
                        onChange={ ( v ) => setAttributes( { donationType: v } ) }
                        options={ [
                            { value: 'multi', label: __( 'Multi-level', 'gratora-donation-platform' ) },
                            { value: 'fixed', label: __( 'Open amount', 'gratora-donation-platform' ) },
                        ] }
                    />
                    <p style={ { margin: '6px 0 12px', fontSize: 11, color: '#6b7280' } }>
                        { donationType === 'fixed'
                            ? __( 'Donors enter any amount. No preset tiles.', 'gratora-donation-platform' )
                            : __( 'Show preset amounts donors can pick from.', 'gratora-donation-platform' ) }
                    </p>

                    { donationType === 'multi' && (
                        <ToggleControl
                            label={ __( 'Allow custom amount', 'gratora-donation-platform' ) }
                            checked={ allowCustom }
                            onChange={ ( v ) => setAttributes( { allowCustom: v } ) }
                            __nextHasNoMarginBottom
                        />
                    ) }

                    { acceptsTypedAmount( donationType, allowCustom ) && (
                        <TextControl
                            type="number"
                            min="0"
                            step="0.01"
                            label={ __( 'Minimum amount', 'gratora-donation-platform' ) }
                            help={ minimumHelp }
                            value={ minCents ? String( minCents / 100 ) : '' }
                            onChange={ ( v ) => setAttributes( {
                                minCents: v === '' ? 0 : Math.max( 0, Math.round( parseFloat( v ) * 100 ) || 0 ),
                            } ) }
                            __nextHasNoMarginBottom
                            __next40pxDefaultSize
                        />
                    ) }

                    { donationType === 'multi' && (
                    <>
                    <div className="gratora-amounts-head">
                        <span className="gratora-amounts-head__label">{ __( 'Options', 'gratora-donation-platform' ) }</span>
                        <button
                            type="button"
                            className="gratora-amounts-add"
                            onClick={ addPreset }
                            aria-label={ __( 'Add amount', 'gratora-donation-platform' ) }
                            title={ __( 'Add amount', 'gratora-donation-platform' ) }
                        >
                            +
                        </button>
                    </div>

                    { presets.map( ( p, i ) => (
                        <div
                            key={ p.id || i }
                            className={ `gratora-preset-row${ dragIndex === i ? ' is-dragging' : '' }` }
                            onDragOver={ ( e ) => e.preventDefault() }
                            onDrop={ () => { reorder( dragIndex, i ); setDragIndex( null ); } }
                        >
                            <span
                                className="gratora-preset-row__drag"
                                draggable
                                tabIndex={ 0 }
                                onDragStart={ ( e ) => {
                                    e.dataTransfer.effectAllowed = 'move';
                                    try { e.dataTransfer.setData( 'text/plain', String( i ) ); } catch ( _e ) {}
                                    setDragIndex( i );
                                } }
                                onDragEnd={ () => setDragIndex( null ) }
                                onKeyDown={ ( e ) => {
                                    if ( e.key === 'ArrowUp' )   { e.preventDefault(); reorder( i, i - 1 ); }
                                    if ( e.key === 'ArrowDown' ) { e.preventDefault(); reorder( i, i + 1 ); }
                                } }
                                role="button"
                                aria-label={ __( 'Drag to reorder, or use the arrow keys', 'gratora-donation-platform' ) }
                                title={ __( 'Drag to reorder', 'gratora-donation-platform' ) }
                            >
                                ⠿
                            </span>
                            <input
                                type="radio"
                                className="gratora-preset-row__radio"
                                name={ `gratora-amount-highlight-${ clientId }` }
                                checked={ !! p.preselected }
                                onChange={ () => setPreselected( i ) }
                                onClick={ () => { if ( p.preselected ) setPreselected( i ); } }
                                aria-label={ __( 'Preselect this amount', 'gratora-donation-platform' ) }
                                title={ __( 'Preselect this amount', 'gratora-donation-platform' ) }
                            />
                            <span className="gratora-preset-row__amt">
                                <AmountInput
                                    value={ p.cents > 0 ? p.cents / 100 : 0 }
                                    onChange={ ( n ) => updatePreset( i, { cents: Math.max( 0, Math.round( Number( n || 0 ) * 100 ) ) } ) }
                                    currency={ currency }
                                    min={ 0 }
                                    symbolOnly
                                />
                            </span>
                            <button
                                type="button"
                                className="gratora-preset-row__remove"
                                onClick={ () => removePreset( i ) }
                                disabled={ presets.length <= 1 }
                                aria-label={ __( 'Remove amount', 'gratora-donation-platform' ) }
                                title={ __( 'Remove amount', 'gratora-donation-platform' ) }
                            >
                                −
                            </button>
                        </div>
                    ) ) }
                    <p style={ { margin: '6px 0 0', fontSize: 11, color: '#6b7280' } }>
                        { __( 'Select a radio to preselect an amount.', 'gratora-donation-platform' ) }
                    </p>
                    </>
                    ) }
                </PanelBody>
            </InspectorControls>
            <div { ...blockProps }>
                <div style={ { fontSize: 12, color: '#666', marginBottom: 8 } }>
                    { __( 'Donation amount', 'gratora-donation-platform' ) }
                </div>
                { donationType === 'multi' && (
                <div style={ { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 } }>
                    { presets.map( ( p, i ) => {
                        // The runtime falls back to the first tile when the admin
                        // marked none, so outline it here to match what donors see.
                        const selected = p.preselected
                            || ( i === 0 && ! presets.some( ( x ) => x && x.preselected ) );
                        return (
                        <div
                            key={ p.id || i }
                            style={ {
                                padding:      '10px 12px',
                                background:   selected ? 'var(--gratora-accent-soft)' : 'var(--gratora-bg-soft, #f8fafb)',
                                color:        selected ? 'var(--gratora-on-accent-soft, var(--gratora-accent))' : 'var(--gratora-on-soft, var(--gratora-text))',
                                borderRadius: 'var(--gratora-radius-sm, 6px)',
                                textAlign:    'center',
                                display:      'flex',
                                flexDirection: 'column',
                                gap:          2,
                                position:     'relative',
                                outline:      selected ? '2px solid var(--gratora-accent, #211d3f)' : 'none',
                                outlineOffset: selected ? -2 : 0,
                            } }
                        >
                            <div style={ { fontSize: 15, fontWeight: 600, fontVariantNumeric: 'tabular-nums' } }>
                                { formatAmount( p.cents, currency ) }
                            </div>
                            <RichText
                                tagName="div"
                                value={ p.impact }
                                onChange={ ( v ) => updatePreset( i, { impact: v } ) }
                                placeholder={ __( 'Add a caption', 'gratora-donation-platform' ) }
                                allowedFormats={ [] }
                                style={ {
                                    fontSize: 11,
                                    color:    selected ? 'inherit' : 'var(--gratora-on-soft-muted, var(--gratora-text-muted))',
                                    minHeight: 14,
                                } }
                            />
                        </div>
                        );
                    } ) }
                </div>
                ) }
                { underMinimum.length > 0 && (
                    <div style={ { marginTop: 8 } }>
                    <Notice status="warning" isDismissible={ false }>
                        { sprintf(
                            /* translators: 1: the amounts under the minimum, formatted and comma separated. 2: the minimum donation, formatted. */
                            _n(
                                '%1$s is under the minimum donation of %2$s. A donor who picks it cannot donate.',
                                '%1$s are under the minimum donation of %2$s. A donor who picks one cannot donate.',
                                underMinimum.length,
                                'gratora-donation-platform'
                            ),
                            listOf( underMinimum.map( ( c ) => formatAmount( c, currency ) ) ),
                            formatAmount( minimumCents( limits ), currency )
                        ) }
                    </Notice>
                    </div>
                ) }
                { ( donationType === 'fixed' || allowCustom ) && (
                    <div
                        style={ {
                            marginTop:    donationType === 'multi' ? 8 : 0,
                            padding:      '10px 12px',
                            background:   '#fff',
                            border:       '1px solid #c3c4c7',
                            borderRadius: 'var(--gratora-radius-sm, 6px)',
                            fontSize:     13,
                            color:        '#9ca3af',
                            textAlign:    'left',
                        } }
                    >
                        { __( 'Custom amount', 'gratora-donation-platform' ) }
                    </div>
                ) }
            </div>
        </>
    );
}

export default function register( api ) {
    api.register( NAME, {
        apiVersion: 3,
        title:      __( 'Donation amount', 'gratora-donation-platform' ),
        description: __( 'Amount picker with preset buttons and an optional custom-amount input.', 'gratora-donation-platform' ),
        category:   'gratora-amount',
        icon:       BlockIcons[ 'donation-amount' ],
        supports: { html: false, anchor: false, inserter: true, multiple: false },
        attributes: {
            presets:     { type: 'array', default: DEFAULT_PRESETS },
            allowCustom:      { type: 'boolean', default: true },
            // 0 means "no form-level minimum", and the org-wide spam floor
            // still applies underneath. Mirrors DonationAmountBlock::attributes().
            minCents:         { type: 'number',  default: 0 },
            currency:         { type: 'string',  default: '' },
            donationType:     { type: 'string',  default: 'multi' },
        },
        edit: Edit,
        save: () => null,
    } );
}
