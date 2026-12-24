import { __, sprintf } from '@wordpress/i18n';
import { useState, useEffect, useMemo } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import {
	useBlockProps,
	InspectorControls,
	BlockControls,
	MediaUpload,
	MediaUploadCheck,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	ToggleControl,
	RangeControl,
	TextControl,
	Button,
	Notice,
	ToolbarGroup,
	ToolbarButton,
} from '@wordpress/components';
import { GLOTARA_ICONS } from '../../shared/icons';
import { getLocalFlagUrl } from '../../shared/flags-data';
import {
	usePreviewDevice,
	useEditorColorPalettes,
	useEditorFontFamilies,
	buildWidthVars,
} from '../../shared/editor-utils';
import {
	ResponsiveLabel,
	ContainerWidthControl,
	StateTabs,
	ThemeColorControl,
	FlagPickerControl,
} from '../../shared/components';

const BUTTON_SHADOWS = {
	none: 'none',
	sm: '0 1px 3px rgba(15, 23, 42, 0.08)',
	md: '0 4px 12px rgba(15, 23, 42, 0.12)',
	lg: '0 10px 24px rgba(15, 23, 42, 0.16)',
};

const DROPDOWN_SHADOWS = {
	none: 'none',
	sm: '0 4px 12px rgba(15, 23, 42, 0.08)',
	md: '0 10px 28px -4px rgba(15, 23, 42, 0.14)',
	lg: '0 18px 40px -6px rgba(15, 23, 42, 0.20)',
	xl: '0 24px 54px -10px rgba(15, 23, 42, 0.26)',
};

const MODE_OPTIONS = [
	{
		label: __( 'Dropdown Menu', 'glotara-language-switcher' ),
		value: 'dropdown',
	},
	{
		label: __( 'Single Button (Target Language)', 'glotara-language-switcher' ),
		value: 'button',
	},
	{
		label: __( 'Inline List (Side by Side)', 'glotara-language-switcher' ),
		value: 'inline',
	},
];

const ALIGN_OPTIONS = [
	{ label: __( 'Left', 'glotara-language-switcher' ), value: 'left' },
	{ label: __( 'Center', 'glotara-language-switcher' ), value: 'center' },
	{ label: __( 'Right', 'glotara-language-switcher' ), value: 'right' },
];

const WEIGHT_OPTIONS = [
	{ label: __( 'Inherit from Header / Theme', 'glotara-language-switcher' ), value: '' },
	{ label: '300 (Light)', value: '300' },
	{ label: '400 (Regular)', value: '400' },
	{ label: '500 (Medium)', value: '500' },
	{ label: '600 (Semi-Bold)', value: '600' },
	{ label: '700 (Bold)', value: '700' },
	{ label: '800 (Extra-Bold)', value: '800' },
];

function parseOverridesEditor( raw ) {
	if ( ! raw || typeof raw !== 'string' ) {
		return {};
	}
	const map = {};
	raw.split( /[,;\n]+/ ).forEach( ( pair ) => {
		const parts = pair.trim().split( /[:=]/ );
		if ( parts.length === 2 ) {
			const k = parts[ 0 ].trim().toLowerCase();
			const v = parts[ 1 ].trim().toLowerCase();
			if ( k && v ) {
				map[ k ] = v;
			}
		}
	} );
	return map;
}

export default function Edit( { attributes, setAttributes } ) {
	const {
		sourceMode,
		items,
		hideCurrent,
		pllHideUntranslated,
		pllForceHome,
		pllHideEmpty,
		englishFlag,
		flagOverrides,
		modeDesktop,
		modeTablet,
		modeMobile,
		alignDesktop,
		alignTablet,
		alignMobile,
		labelFormat,
		showFlag,
		flagPosition,
		flagShape,
		flagSize,
		itemGap,
		showGlobeFallback,
		dropdownOpenOnHover,
		showChevron,
		chevronSize,
		chevronStrokeWidth,
		dropdownAlign,
		dropdownOffset,
		dropdownMinWidth,
		inlineGap,
		inlineSeparator,
		inlineSeparatorColor,
		fontFamily,
		fontSize,
		fontWeight,
		fontStyle,
		lineHeight,
		letterSpacing,
		textTransform,
		dropdownFontSize,
		dropdownFontWeight,
		btnPaddingY,
		btnPaddingX,
		btnBorderWidth,
		btnBorderRadius,
		btnShadow,
		btnTextColor,
		btnBgColor,
		btnBorderColor,
		btnHoverTextColor,
		btnHoverBgColor,
		btnHoverBorderColor,
		inlineActiveTextColor,
		inlineActiveBgColor,
		inlineActiveBorderColor,
		dropdownPadding,
		dropdownItemPaddingY,
		dropdownItemPaddingX,
		dropdownItemGap,
		dropdownBorderWidth,
		dropdownBorderRadius,
		dropdownItemRadius,
		dropdownShadow,
		dropdownBgColor,
		dropdownBorderColor,
		dropdownTextColor,
		dropdownHoverTextColor,
		dropdownHoverBgColor,
		dropdownActiveTextColor,
		dropdownActiveBgColor,
		ariaLabel,
	} = attributes;

	const { activeDevice, deviceLower, setPreviewDevice } = usePreviewDevice();
	const colorPalettes = useEditorColorPalettes();
	const fontFamilies = useEditorFontFamilies();
	const { widthClass, widthVars } = buildWidthVars( attributes, 10 );

	const initialConfig =
		( typeof window !== 'undefined' && window.glotaraEditorConfig ) || {};

	const [ pllContext, setPllContext ] = useState( {
		loaded: false,
		polylangActive: Boolean( initialConfig.polylangActive ),
		flagsBaseUrl: initialConfig.flagsBaseUrl || '',
		languages: [],
	} );

	const [ previewDropdownOpen, setPreviewDropdownOpen ] = useState( false );
	const [ btnStateTab, setBtnStateTab ] = useState( 'normal' );
	const [ ddStateTab, setDdStateTab ] = useState( 'normal' );

	useEffect( () => {
		let isMounted = true;
		apiFetch( { path: '/glotara/v1/context' } )
			.then( ( res ) => {
				if ( isMounted && res && typeof res === 'object' ) {
					setPllContext( {
						loaded: true,
						polylangActive: Boolean( res.polylangActive ),
						flagsBaseUrl:
							res.flagsBaseUrl ||
							initialConfig.flagsBaseUrl ||
							'',
						languages: Array.isArray( res.languages )
							? res.languages
							: [],
					} );
				}
			} )
			.catch( () => {
				if ( isMounted ) {
					setPllContext( ( prev ) => ( { ...prev, loaded: true } ) );
				}
			} );

		return () => {
			isMounted = false;
		};
	}, [ initialConfig.flagsBaseUrl ] );

	const safeManualItems = useMemo( () => {
		if ( ! Array.isArray( items ) ) {
			return [];
		}
		return items.map( ( it, idx ) => ( {
			code: it?.code ?? '',
			label: it?.label ?? '',
			url: it?.url ?? '',
			flagCode: it?.flagCode ?? '',
			customFlagId: Number( it?.customFlagId ) || 0,
			customFlagUrl: it?.customFlagUrl ?? '',
			isCurrent: Boolean( it?.isCurrent ),
			openInNewTab: Boolean( it?.openInNewTab ),
			_idx: idx,
		} ) );
	}, [ items ] );

	const updateManualItem = ( index, patch ) => {
		const next = safeManualItems.map( ( item, idx ) => {
			const clean = { ...item };
			delete clean._idx;
			if ( idx === index ) {
				return { ...clean, ...patch };
			}
			if ( patch.isCurrent === true ) {
				return { ...clean, isCurrent: false };
			}
			return clean;
		} );
		setAttributes( { items: next } );
	};

	const addManualItem = () => {
		const clean = safeManualItems.map( ( { _idx, ...rest } ) => rest );
		clean.push( {
			code: 'DE',
			label: 'Deutsch',
			url: '/de/',
			flagCode: 'de',
			customFlagId: 0,
			customFlagUrl: '',
			isCurrent: clean.length === 0,
			openInNewTab: false,
		} );
		setAttributes( { items: clean } );
	};

	const removeManualItem = ( index ) => {
		if ( safeManualItems.length <= 1 ) {
			return;
		}
		const clean = safeManualItems
			.filter( ( _, idx ) => idx !== index )
			.map( ( { _idx, ...rest } ) => rest );
		setAttributes( { items: clean } );
	};

	const moveManualItem = ( index, direction ) => {
		const target = index + direction;
		if ( target < 0 || target >= safeManualItems.length ) {
			return;
		}
		const clean = safeManualItems.map( ( { _idx, ...rest } ) => rest );
		const temp = clean[ index ];
		clean[ index ] = clean[ target ];
		clean[ target ] = temp;
		setAttributes( { items: clean } );
	};

	// Resolve preview items (Polylang live context vs Manual items).
	const previewAllItems = useMemo( () => {
		if ( sourceMode === 'polylang' ) {
			const overridesMap = parseOverridesEditor( flagOverrides );
			const baseList =
				pllContext.languages.length > 0
					? pllContext.languages
					: [
							{
								slug: 'tr',
								code: 'TR',
								label: 'Türkçe',
								url: '#',
								flagCode: 'tr',
								isCurrent: true,
							},
							{
								slug: 'en',
								code: 'EN',
								label: 'English',
								url: '#',
								flagCode:
									englishFlag === 'gb' ? 'gb' : 'us',
								isCurrent: false,
							},
					  ];

			return baseList.map( ( lang ) => {
				const slug = String( lang.slug || lang.code || '' )
					.trim()
					.toLowerCase();
				let resolvedFlag = lang.flagCode || slug;
				if ( slug === 'en' && ( englishFlag === 'us' || englishFlag === 'gb' ) ) {
					resolvedFlag = englishFlag;
				}
				if ( slug && overridesMap[ slug ] ) {
					resolvedFlag = overridesMap[ slug ];
				}
				return {
					...lang,
					flagCode: resolvedFlag,
				};
			} );
		}

		return safeManualItems.filter(
			( it ) =>
				String( it.code ).trim() !== '' ||
				String( it.label ).trim() !== ''
		);
	}, [
		sourceMode,
		pllContext.languages,
		englishFlag,
		flagOverrides,
		safeManualItems,
	] );

	const { currentItem, dropdownItems, inlineItems, buttonTarget } =
		useMemo( () => {
			if ( previewAllItems.length === 0 ) {
				return {
					currentItem: null,
					dropdownItems: [],
					inlineItems: [],
					buttonTarget: null,
				};
			}

			let curr = null;
			const others = [];
			previewAllItems.forEach( ( it ) => {
				if ( ! curr && it.isCurrent ) {
					curr = it;
				} else {
					others.push( it );
				}
			} );

			if ( ! curr ) {
				curr = previewAllItems[ 0 ];
				others.splice( 0, others.length, ...previewAllItems.slice( 1 ) );
			}

			let btnTarget = null;
			if ( others.length > 0 ) {
				btnTarget = others[ 0 ];
			} else if (
				previewAllItems.length === 1 &&
				( ! previewAllItems[ 0 ].isCurrent || ! hideCurrent )
			) {
				btnTarget = previewAllItems[ 0 ];
			}

			return {
				currentItem: curr,
				dropdownItems: hideCurrent ? others : previewAllItems,
				inlineItems: hideCurrent ? others : previewAllItems,
				buttonTarget: btnTarget,
			};
		}, [ previewAllItems, hideCurrent ] );

	const activeMode = attributes[ `mode${ activeDevice }` ] || 'dropdown';
	const activeAlign = attributes[ `align${ activeDevice }` ] || 'right';

	const anyDropdown =
		modeDesktop === 'dropdown' ||
		modeTablet === 'dropdown' ||
		modeMobile === 'dropdown';
	const anyInline =
		modeDesktop === 'inline' ||
		modeTablet === 'inline' ||
		modeMobile === 'inline';

	const isSquareFlag = flagShape === 'circle' || flagShape === 'square';
	const normalizedFontSize =
		fontSize && /^\d+(\.\d+)?$/.test( fontSize.trim() )
			? `${ fontSize.trim() }px`
			: fontSize;
	const normalizedDdFontSize =
		dropdownFontSize && /^\d+(\.\d+)?$/.test( dropdownFontSize.trim() )
			? `${ dropdownFontSize.trim() }px`
			: dropdownFontSize;

	const styleVars = {
		...widthVars,
		'--glt-flag-w': `${ flagSize }px`,
		'--glt-flag-h': isSquareFlag
			? `${ flagSize }px`
			: `${ Math.round( flagSize * 0.75 ) }px`,
		'--glt-item-gap': `${ itemGap }px`,
		'--glt-chev-size': `${ chevronSize }px`,
		'--glt-inline-gap': `${ inlineGap }px`,
		'--glt-btn-py': `${ btnPaddingY }px`,
		'--glt-btn-px': `${ btnPaddingX }px`,
		'--glt-btn-bw': `${ btnBorderWidth }px`,
		'--glt-btn-radius': `${ btnBorderRadius }px`,
		'--glt-dd-offset': `${ dropdownOffset }px`,
		'--glt-dd-min-w': `${ dropdownMinWidth }px`,
		'--glt-dd-pad': `${ dropdownPadding }px`,
		'--glt-dd-item-py': `${ dropdownItemPaddingY }px`,
		'--glt-dd-item-px': `${ dropdownItemPaddingX }px`,
		'--glt-dd-item-gap': `${ dropdownItemGap }px`,
		'--glt-dd-bw': `${ dropdownBorderWidth }px`,
		'--glt-dd-radius': `${ dropdownBorderRadius }px`,
		'--glt-dd-item-radius': `${ dropdownItemRadius }px`,
		'--glt-dd-shadow': DROPDOWN_SHADOWS[ dropdownShadow ] || DROPDOWN_SHADOWS.md,
	};

	if ( btnShadow && btnShadow !== 'none' && BUTTON_SHADOWS[ btnShadow ] ) {
		styleVars[ '--glt-btn-shadow' ] = BUTTON_SHADOWS[ btnShadow ];
	}
	if ( fontFamily ) {
		styleVars[ '--glt-ff' ] = fontFamily;
	}
	if ( normalizedFontSize ) {
		styleVars[ '--glt-fs' ] = normalizedFontSize;
	}
	if ( fontWeight ) {
		styleVars[ '--glt-fw' ] = fontWeight;
	}
	if ( fontStyle ) {
		styleVars[ '--glt-fst' ] = fontStyle;
	}
	if ( lineHeight ) {
		styleVars[ '--glt-lh' ] = lineHeight;
	}
	if ( letterSpacing ) {
		styleVars[ '--glt-ls' ] = letterSpacing;
	}
	if ( textTransform ) {
		styleVars[ '--glt-tt' ] = textTransform;
	}
	if ( normalizedDdFontSize ) {
		styleVars[ '--glt-dd-fs' ] = normalizedDdFontSize;
	}
	if ( dropdownFontWeight ) {
		styleVars[ '--glt-dd-fw' ] = dropdownFontWeight;
	}

	const colorPairs = [
		[ 'btnTextColor', '--glt-btn-color' ],
		[ 'btnBgColor', '--glt-btn-bg' ],
		[ 'btnBorderColor', '--glt-btn-border' ],
		[ 'btnHoverTextColor', '--glt-btn-hover-color' ],
		[ 'btnHoverBgColor', '--glt-btn-hover-bg' ],
		[ 'btnHoverBorderColor', '--glt-btn-hover-border' ],
		[ 'inlineActiveTextColor', '--glt-inline-active-color' ],
		[ 'inlineActiveBgColor', '--glt-inline-active-bg' ],
		[ 'inlineActiveBorderColor', '--glt-inline-active-border' ],
		[ 'inlineSeparatorColor', '--glt-sep-color' ],
		[ 'dropdownBgColor', '--glt-dd-bg' ],
		[ 'dropdownBorderColor', '--glt-dd-border' ],
		[ 'dropdownTextColor', '--glt-dd-color' ],
		[ 'dropdownHoverTextColor', '--glt-dd-hover-color' ],
		[ 'dropdownHoverBgColor', '--glt-dd-hover-bg' ],
		[ 'dropdownActiveTextColor', '--glt-dd-active-color' ],
		[ 'dropdownActiveBgColor', '--glt-dd-active-bg' ],
	];
	colorPairs.forEach( ( [ key, cssVar ] ) => {
		if ( attributes[ key ] ) {
			styleVars[ cssVar ] = attributes[ key ];
		}
	} );

	const rootClasses = [
		'glt-switcher',
		'glt-editor-root',
		widthClass,
		`glt-switcher--editor-align-${ activeAlign }`,
		`glt-switcher--flag-${ flagShape }`,
		`glt-switcher--dd-${ dropdownAlign }`,
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( {
		className: rootClasses,
		style: styleVars,
		'data-glt-device': deviceLower,
	} );

	const renderFlagOrGlobe = ( item, useGlobe = false ) => {
		if ( useGlobe ) {
			return (
				<span className="glt-switcher__globe" aria-hidden="true">
					{ GLOTARA_ICONS.globe }
				</span>
			);
		}
		if ( ! showFlag || ! item ) {
			return null;
		}
		if ( item.customFlagUrl ) {
			return (
				<span className="glt-switcher__flag" aria-hidden="true">
					<img
						src={ item.customFlagUrl }
						alt=""
						className="glt-switcher__flag-img"
					/>
				</span>
			);
		}
		const svgUrl = getLocalFlagUrl(
			item.flagCode,
			flagShape,
			pllContext.flagsBaseUrl
		);
		if ( ! svgUrl ) {
			return null;
		}
		return (
			<span className="glt-switcher__flag" aria-hidden="true">
				<img
					src={ svgUrl }
					alt=""
					className="glt-switcher__flag-img"
				/>
			</span>
		);
	};

	const renderItemInner = ( item, useGlobe = false ) => {
		if ( ! item ) {
			return null;
		}
		const iconNode = renderFlagOrGlobe( item, useGlobe );
		let textVal = '';
		if ( labelFormat === 'full' ) {
			textVal = item.label || item.code;
		} else if ( labelFormat === 'code' ) {
			textVal = item.code || item.label;
		}
		if ( ! textVal && ! iconNode ) {
			textVal = item.code || item.label || 'LANG';
		}
		const textNode = textVal ? (
			<span className="glt-switcher__text">{ textVal }</span>
		) : null;

		return flagPosition === 'right' ? (
			<>
				{ textNode }
				{ iconNode }
			</>
		) : (
			<>
				{ iconNode }
				{ textNode }
			</>
		);
	};

	const sepCharMap = {
		none: '',
		pipe: '|',
		slash: '/',
		dot: '·',
	};
	const sepChar = sepCharMap[ inlineSeparator ] || '';

	const modeShortLabel = ( m ) =>
		m === 'dropdown'
			? __( 'Dropdown', 'glotara-language-switcher' )
			: m === 'button'
			? __( 'Button', 'glotara-language-switcher' )
			: __( 'Inline', 'glotara-language-switcher' );

	return (
		<>
			{ activeMode === 'dropdown' && (
				<BlockControls>
					<ToolbarGroup>
						<ToolbarButton
							isPressed={ previewDropdownOpen }
							onClick={ () =>
								setPreviewDropdownOpen( ( prev ) => ! prev )
							}
						>
							{ previewDropdownOpen
								? __( 'Close Menu Preview', 'glotara-language-switcher' )
								: __( 'Preview Menu Open', 'glotara-language-switcher' ) }
						</ToolbarButton>
					</ToolbarGroup>
				</BlockControls>
			) }

			<InspectorControls>
				<PanelBody
					title={ __( 'Language Source & Items', 'glotara-language-switcher' ) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __( 'Data Source', 'glotara-language-switcher' ) }
						value={ sourceMode }
						options={ [
							{
								label: __(
									'Manual Links (Standalone)',
									'glotara-language-switcher'
								),
								value: 'manual',
							},
							{
								label: __(
									'Polylang (Automatic Sync)',
									'glotara-language-switcher'
								),
								value: 'polylang',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { sourceMode: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __(
								'Hide Active / Current Language',
								'glotara-language-switcher'
							) }
							help={ __(
								'Hides the active language from the dropdown/inline list, or turns a 2-language setup into a single direct switch button.',
								'glotara-language-switcher'
							) }
							checked={ Boolean( hideCurrent ) }
							onChange={ ( val ) =>
								setAttributes( { hideCurrent: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					<hr className="glt-divider" />

					{ sourceMode === 'polylang' ? (
						<div className="glt-polylang-settings">
							{ pllContext.polylangActive ? (
								<Notice
									status="success"
									isDismissible={ false }
									className="glt-editor-notice"
								>
									{ pllContext.languages.length > 0
										? sprintf(
												/* translators: %s: Comma-separated detected Polylang languages. */
												__(
													'Polylang detected (%s). Page translations will link automatically.',
													'glotara-language-switcher'
												),
												pllContext.languages
													.map( ( l ) => l.code )
													.join( ' · ' )
										  )
										: __(
												'Polylang is active. Add languages under Languages → Languages.',
												'glotara-language-switcher'
										  ) }
								</Notice>
							) : (
								<Notice
									status="warning"
									isDismissible={ false }
									className="glt-editor-notice"
								>
									{ __(
										'Polylang is not active on this site. Showing sample TR / EN preview in the editor; block outputs nothing on the frontend until Polylang is activated or switched to Manual Links.',
										'glotara-language-switcher'
									) }
								</Notice>
							) }

							<SelectControl
								label={ __(
									'English Flag Style',
									'glotara-language-switcher'
								) }
								value={ englishFlag }
								options={ [
									{
										label: __(
											'United States (US)',
											'glotara-language-switcher'
										),
										value: 'us',
									},
									{
										label: __(
											'United Kingdom (GB)',
											'glotara-language-switcher'
										),
										value: 'gb',
									},
									{
										label: __(
											'Auto (Match Polylang Locale)',
											'glotara-language-switcher'
										),
										value: 'auto',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { englishFlag: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>

							<div style={ { marginTop: '12px' } }>
								<TextControl
									label={ __(
										'Flag Overrides (Optional)',
										'glotara-language-switcher'
									) }
									help={ __(
										'Map language slugs to bundled flag codes, e.g. en:us, ar:ae, pt:br',
										'glotara-language-switcher'
									) }
									placeholder="en:us, ar:ae"
									value={ flagOverrides }
									onChange={ ( val ) =>
										setAttributes( { flagOverrides: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '12px' } }>
								<ToggleControl
									label={ __(
										'Link to Homepage if Untranslated',
										'glotara-language-switcher'
									) }
									checked={ Boolean( pllForceHome ) }
									onChange={ ( val ) =>
										setAttributes( { pllForceHome: val } )
									}
									__nextHasNoMarginBottom={ true }
								/>
							</div>

							<div style={ { marginTop: '10px' } }>
								<ToggleControl
									label={ __(
										'Hide Languages Missing Translation',
										'glotara-language-switcher'
									) }
									checked={ Boolean( pllHideUntranslated ) }
									onChange={ ( val ) =>
										setAttributes( {
											pllHideUntranslated: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
								/>
							</div>

							<div style={ { marginTop: '10px' } }>
								<ToggleControl
									label={ __(
										'Hide Languages with No Published Posts',
										'glotara-language-switcher'
									) }
									checked={ Boolean( pllHideEmpty ) }
									onChange={ ( val ) =>
										setAttributes( { pllHideEmpty: val } )
									}
									__nextHasNoMarginBottom={ true }
								/>
							</div>
						</div>
					) : (
						<div className="glt-manual-list">
							{ safeManualItems.map( ( item, idx ) => (
								<div key={ idx } className="glt-manual-card">
									<div className="glt-manual-card__header">
										<span className="glt-manual-card__badge">
											{ item.code || `#${ idx + 1 }` }
											{ item.isCurrent
												? ` · ${ __(
														'Active',
														'glotara-language-switcher'
												  ) }`
												: '' }
										</span>
										<div className="glt-manual-card__actions">
											<button
												type="button"
												className="glt-mini-btn"
												disabled={ idx === 0 }
												onClick={ () =>
													moveManualItem( idx, -1 )
												}
												aria-label={ __(
													'Move up',
													'glotara-language-switcher'
												) }
											>
												↑
											</button>
											<button
												type="button"
												className="glt-mini-btn"
												disabled={
													idx ===
													safeManualItems.length - 1
												}
												onClick={ () =>
													moveManualItem( idx, 1 )
												}
												aria-label={ __(
													'Move down',
													'glotara-language-switcher'
												) }
											>
												↓
											</button>
											<button
												type="button"
												className="glt-mini-btn is-danger"
												disabled={
													safeManualItems.length <= 1
												}
												onClick={ () =>
													removeManualItem( idx )
												}
												aria-label={ __(
													'Remove language',
													'glotara-language-switcher'
												) }
											>
												×
											</button>
										</div>
									</div>

									<div className="glt-manual-card__row-2">
										<TextControl
											label={ __( 'Code', 'glotara-language-switcher' ) }
											value={ item.code }
											placeholder="EN"
											onChange={ ( val ) =>
												updateManualItem( idx, {
													code: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
											__next40pxDefaultSize={ true }
										/>
										<TextControl
											label={ __( 'Label', 'glotara-language-switcher' ) }
											value={ item.label }
											placeholder="English"
											onChange={ ( val ) =>
												updateManualItem( idx, {
													label: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
											__next40pxDefaultSize={ true }
										/>
									</div>

									<TextControl
										label={ __(
											'Target URL',
											'glotara-language-switcher'
										) }
										value={ item.url }
										placeholder="/en/"
										onChange={ ( val ) =>
											updateManualItem( idx, {
												url: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>

									<div className="glt-manual-card__flag">
										<span className="glt-manual-card__sublabel">
											{ __( 'Flag Icon', 'glotara-language-switcher' ) }
										</span>
										<FlagPickerControl
											value={ item.flagCode }
											flagsBaseUrl={
												pllContext.flagsBaseUrl
											}
											onChange={ ( val ) =>
												updateManualItem( idx, {
													flagCode: val,
												} )
											}
										/>

										<MediaUploadCheck>
											<MediaUpload
												onSelect={ ( media ) =>
													updateManualItem( idx, {
														customFlagId:
															media?.id || 0,
														customFlagUrl:
															media?.sizes
																?.thumbnail
																?.url ||
															media?.url ||
															'',
													} )
												}
												allowedTypes={ [ 'image' ] }
												value={ item.customFlagId }
												render={ ( { open } ) => (
													<div className="glt-custom-flag-bar">
														<Button
															variant="tertiary"
															size="small"
															onClick={ open }
														>
															{ item.customFlagId
																? __(
																		'Replace Custom Icon',
																		'glotara-language-switcher'
																  )
																: __(
																		'Upload Custom Icon',
																		'glotara-language-switcher'
																  ) }
														</Button>
														{ item.customFlagId >
															0 && (
															<Button
																variant="tertiary"
																size="small"
																isDestructive={
																	true
																}
																onClick={ () =>
																	updateManualItem(
																		idx,
																		{
																			customFlagId: 0,
																			customFlagUrl:
																				'',
																		}
																	)
																}
															>
																{ __(
																	'Clear',
																	'glotara-language-switcher'
																) }
															</Button>
														) }
													</div>
												) }
											/>
										</MediaUploadCheck>
									</div>

									<div className="glt-manual-card__toggles">
										<ToggleControl
											label={ __(
												'Current Page Language',
												'glotara-language-switcher'
											) }
											checked={ item.isCurrent }
											onChange={ ( val ) =>
												updateManualItem( idx, {
													isCurrent: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
										/>
										<ToggleControl
											label={ __(
												'Open in New Tab',
												'glotara-language-switcher'
											) }
											checked={ item.openInNewTab }
											onChange={ ( val ) =>
												updateManualItem( idx, {
													openInNewTab: val,
												} )
											}
											__nextHasNoMarginBottom={ true }
										/>
									</div>
								</div>
							) ) }

							<Button
								variant="secondary"
								onClick={ addManualItem }
								className="glt-add-lang-btn"
							>
								{ __( '+ Add Language', 'glotara-language-switcher' ) }
							</Button>
						</div>
					) }
				</PanelBody>

				<PanelBody
					title={ __(
						'Responsive Mode & Layout',
						'glotara-language-switcher'
					) }
					initialOpen={ true }
				>
					<SelectControl
						label={
							<ResponsiveLabel
								label={ __( 'Display Mode', 'glotara-language-switcher' ) }
								activeDevice={ activeDevice }
								onSelectDevice={ setPreviewDevice }
							/>
						}
						value={ activeMode }
						options={ MODE_OPTIONS }
						onChange={ ( val ) =>
							setAttributes( {
								[ `mode${ activeDevice }` ]: val,
							} )
						}
						help={ sprintf(
							/* translators: 1: Desktop mode, 2: Tablet mode, 3: Mobile mode. */
							__(
								'D: %1$s · T: %2$s · M: %3$s',
								'glotara-language-switcher'
							),
							modeShortLabel( modeDesktop ),
							modeShortLabel( modeTablet ),
							modeShortLabel( modeMobile )
						) }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<SelectControl
							label={
								<ResponsiveLabel
									label={ __( 'Alignment', 'glotara-language-switcher' ) }
									activeDevice={ activeDevice }
									onSelectDevice={ setPreviewDevice }
								/>
							}
							value={ activeAlign }
							options={ ALIGN_OPTIONS }
							onChange={ ( val ) =>
								setAttributes( {
									[ `align${ activeDevice }` ]: val,
								} )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<hr className="glt-divider" />

					<ContainerWidthControl
						attributes={ attributes }
						setAttributes={ setAttributes }
						activeDevice={ activeDevice }
						onSelectDevice={ setPreviewDevice }
						min={ 10 }
					/>
				</PanelBody>

				<PanelBody
					title={ __( 'Flag & Label Format', 'glotara-language-switcher' ) }
					initialOpen={ false }
				>
					<SelectControl
						label={ __( 'Label Format', 'glotara-language-switcher' ) }
						value={ labelFormat }
						options={ [
							{
								label: __(
									'Full Name (English / Türkçe)',
									'glotara-language-switcher'
								),
								value: 'full',
							},
							{
								label: __(
									'Short Code (EN / TR)',
									'glotara-language-switcher'
								),
								value: 'code',
							},
							{
								label: __( 'Flag Only (No Text)', 'glotara-language-switcher' ),
								value: 'none',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { labelFormat: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div style={ { marginTop: '14px' } }>
						<ToggleControl
							label={ __( 'Show Country Flag', 'glotara-language-switcher' ) }
							checked={ Boolean( showFlag ) }
							onChange={ ( val ) =>
								setAttributes( { showFlag: val } )
							}
							__nextHasNoMarginBottom={ true }
						/>
					</div>

					{ anyDropdown && (
						<div style={ { marginTop: '10px' } }>
							<ToggleControl
								label={ __(
									'Use Globe Icon on Dropdown Trigger',
									'glotara-language-switcher'
								) }
								checked={ Boolean( showGlobeFallback ) }
								onChange={ ( val ) =>
									setAttributes( { showGlobeFallback: val } )
								}
								__nextHasNoMarginBottom={ true }
							/>
						</div>
					) }

					{ ( showFlag || showGlobeFallback ) && (
						<>
							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={ __( 'Flag Shape', 'glotara-language-switcher' ) }
									value={ flagShape }
									options={ [
										{
											label: __(
												'Rounded Rectangle (4:3)',
												'glotara-language-switcher'
											),
											value: 'rounded',
										},
										{
											label: __(
												'Sharp Rectangle (4:3)',
												'glotara-language-switcher'
											),
											value: 'rect',
										},
										{
											label: __(
												'Circle (1:1)',
												'glotara-language-switcher'
											),
											value: 'circle',
										},
										{
											label: __(
												'Square (1:1)',
												'glotara-language-switcher'
											),
											value: 'square',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { flagShape: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '14px' } }>
								<SelectControl
									label={ __( 'Icon Position', 'glotara-language-switcher' ) }
									value={ flagPosition }
									options={ [
										{
											label: __(
												'Left of Text',
												'glotara-language-switcher'
											),
											value: 'left',
										},
										{
											label: __(
												'Right of Text',
												'glotara-language-switcher'
											),
											value: 'right',
										},
									] }
									onChange={ ( val ) =>
										setAttributes( { flagPosition: val } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '14px' } }>
								<RangeControl
									label={ __(
										'Flag / Icon Size (px)',
										'glotara-language-switcher'
									) }
									value={ flagSize }
									min={ 12 }
									max={ 40 }
									onChange={ ( val ) =>
										setAttributes( { flagSize: val ?? 20 } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>

							<div style={ { marginTop: '14px' } }>
								<RangeControl
									label={ __(
										'Icon-to-Text Gap (px)',
										'glotara-language-switcher'
									) }
									value={ itemGap }
									min={ 2 }
									max={ 24 }
									onChange={ ( val ) =>
										setAttributes( { itemGap: val ?? 8 } )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }
				</PanelBody>

				{ ( anyDropdown || anyInline ) && (
					<PanelBody
						title={ __(
							'Dropdown & Inline Behavior',
							'glotara-language-switcher'
						) }
						initialOpen={ false }
					>
						{ anyDropdown && (
							<>
								<ToggleControl
									label={ __(
										'Preview Dropdown Open in Editor',
										'glotara-language-switcher'
									) }
									checked={ previewDropdownOpen }
									onChange={ setPreviewDropdownOpen }
									__nextHasNoMarginBottom={ true }
								/>

								<div style={ { marginTop: '10px' } }>
									<ToggleControl
										label={ __(
											'Open Dropdown on Hover (Desktop)',
											'glotara-language-switcher'
										) }
										checked={ Boolean(
											dropdownOpenOnHover
										) }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownOpenOnHover: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
									/>
								</div>

								<div style={ { marginTop: '10px' } }>
									<ToggleControl
										label={ __(
											'Show Chevron Arrow',
											'glotara-language-switcher'
										) }
										checked={ Boolean( showChevron ) }
										onChange={ ( val ) =>
											setAttributes( {
												showChevron: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
									/>
								</div>

								{ showChevron && (
									<>
										<div style={ { marginTop: '12px' } }>
											<RangeControl
												label={ __(
													'Chevron Size (px)',
													'glotara-language-switcher'
												) }
												value={ chevronSize }
												min={ 10 }
												max={ 24 }
												onChange={ ( val ) =>
													setAttributes( {
														chevronSize: val ?? 14,
													} )
												}
												__nextHasNoMarginBottom={ true }
												__next40pxDefaultSize={ true }
											/>
										</div>
										<div style={ { marginTop: '12px' } }>
											<RangeControl
												label={ __(
													'Chevron Stroke Width',
													'glotara-language-switcher'
												) }
												value={ chevronStrokeWidth }
												min={ 1 }
												max={ 3.5 }
												step={ 0.25 }
												onChange={ ( val ) =>
													setAttributes( {
														chevronStrokeWidth:
															val ?? 2,
													} )
												}
												__nextHasNoMarginBottom={ true }
												__next40pxDefaultSize={ true }
											/>
										</div>
									</>
								) }

								<div style={ { marginTop: '12px' } }>
									<SelectControl
										label={ __(
											'Dropdown Menu Alignment',
											'glotara-language-switcher'
										) }
										value={ dropdownAlign }
										options={ ALIGN_OPTIONS }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownAlign: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>

								<div style={ { marginTop: '12px' } }>
									<RangeControl
										label={ __(
											'Menu Top Offset (px)',
											'glotara-language-switcher'
										) }
										value={ dropdownOffset }
										min={ 0 }
										max={ 32 }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownOffset: val ?? 8,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>

								<div style={ { marginTop: '12px' } }>
									<RangeControl
										label={ __(
											'Menu Min Width (px)',
											'glotara-language-switcher'
										) }
										value={ dropdownMinWidth }
										min={ 80 }
										max={ 360 }
										step={ 5 }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownMinWidth: val ?? 150,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>
							</>
						) }

						{ anyDropdown && anyInline && (
							<hr className="glt-divider" />
						) }

						{ anyInline && (
							<>
								<RangeControl
									label={ __(
										'Inline List Gap (px)',
										'glotara-language-switcher'
									) }
									value={ inlineGap }
									min={ 0 }
									max={ 32 }
									onChange={ ( val ) =>
										setAttributes( {
											inlineGap: val ?? 10,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
								<div style={ { marginTop: '12px' } }>
									<SelectControl
										label={ __(
											'Inline Separator',
											'glotara-language-switcher'
										) }
										value={ inlineSeparator }
										options={ [
											{
												label: __(
													'None',
													'glotara-language-switcher'
												),
												value: 'none',
											},
											{
												label: __(
													'Vertical Bar ( | )',
													'glotara-language-switcher'
												),
												value: 'pipe',
											},
											{
												label: __(
													'Slash ( / )',
													'glotara-language-switcher'
												),
												value: 'slash',
											},
											{
												label: __(
													'Middle Dot ( · )',
													'glotara-language-switcher'
												),
												value: 'dot',
											},
										] }
										onChange={ ( val ) =>
											setAttributes( {
												inlineSeparator: val,
											} )
										}
										__nextHasNoMarginBottom={ true }
										__next40pxDefaultSize={ true }
									/>
								</div>
							</>
						) }
					</PanelBody>
				) }

				<PanelBody
					title={ __( 'Accessibility', 'glotara-language-switcher' ) }
					initialOpen={ false }
				>
					<TextControl
						label={ __(
							'Accessible Switcher Label',
							'glotara-language-switcher'
						) }
						placeholder={ __( 'Language switcher', 'glotara-language-switcher' ) }
						value={ ariaLabel }
						onChange={ ( val ) =>
							setAttributes( { ariaLabel: val } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
				</PanelBody>
			</InspectorControls>

			<InspectorControls group="styles">
				<PanelBody
					title={ __(
						'Typography (WP Font Library)',
						'glotara-language-switcher'
					) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __( 'Font Family', 'glotara-language-switcher' ) }
						value={ fontFamily }
						options={ fontFamilies }
						onChange={ ( val ) =>
							setAttributes( { fontFamily: val } )
						}
						help={ __(
							'Reads installed theme.json & WP Font Library fonts with zero external requests.',
							'glotara-language-switcher'
						) }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>

					<div className="glt-grid-2" style={ { marginTop: '12px' } }>
						<TextControl
							label={ __( 'Font Size', 'glotara-language-switcher' ) }
							placeholder={ __( 'Inherit (e.g. 15px)', 'glotara-language-switcher' ) }
							value={ fontSize }
							onChange={ ( val ) =>
								setAttributes( { fontSize: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
						<SelectControl
							label={ __( 'Font Weight', 'glotara-language-switcher' ) }
							value={ fontWeight }
							options={ WEIGHT_OPTIONS }
							onChange={ ( val ) =>
								setAttributes( { fontWeight: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div className="glt-grid-2" style={ { marginTop: '12px' } }>
						<SelectControl
							label={ __( 'Font Style', 'glotara-language-switcher' ) }
							value={ fontStyle }
							options={ [
								{
									label: __( 'Inherit', 'glotara-language-switcher' ),
									value: '',
								},
								{
									label: __( 'Normal', 'glotara-language-switcher' ),
									value: 'normal',
								},
								{
									label: __( 'Italic', 'glotara-language-switcher' ),
									value: 'italic',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { fontStyle: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
						<SelectControl
							label={ __( 'Letter Case', 'glotara-language-switcher' ) }
							value={ textTransform }
							options={ [
								{
									label: __( 'Inherit', 'glotara-language-switcher' ),
									value: '',
								},
								{
									label: __( 'None', 'glotara-language-switcher' ),
									value: 'none',
								},
								{
									label: __( 'UPPERCASE', 'glotara-language-switcher' ),
									value: 'uppercase',
								},
								{
									label: __( 'lowercase', 'glotara-language-switcher' ),
									value: 'lowercase',
								},
								{
									label: __( 'Capitalize', 'glotara-language-switcher' ),
									value: 'capitalize',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { textTransform: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<div className="glt-grid-2" style={ { marginTop: '12px' } }>
						<TextControl
							label={ __( 'Line Height', 'glotara-language-switcher' ) }
							placeholder="1.2"
							value={ lineHeight }
							onChange={ ( val ) =>
								setAttributes( { lineHeight: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
						<TextControl
							label={ __( 'Letter Spacing', 'glotara-language-switcher' ) }
							placeholder="0px"
							value={ letterSpacing }
							onChange={ ( val ) =>
								setAttributes( { letterSpacing: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					{ anyDropdown && (
						<>
							<hr className="glt-divider" />
							<div className="glt-grid-2">
								<TextControl
									label={ __(
										'Dropdown Font Size',
										'glotara-language-switcher'
									) }
									placeholder={ __( 'Inherit', 'glotara-language-switcher' ) }
									value={ dropdownFontSize }
									onChange={ ( val ) =>
										setAttributes( {
											dropdownFontSize: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
								<SelectControl
									label={ __(
										'Dropdown Weight',
										'glotara-language-switcher'
									) }
									value={ dropdownFontWeight }
									options={ WEIGHT_OPTIONS }
									onChange={ ( val ) =>
										setAttributes( {
											dropdownFontWeight: val,
										} )
									}
									__nextHasNoMarginBottom={ true }
									__next40pxDefaultSize={ true }
								/>
							</div>
						</>
					) }
				</PanelBody>

				<PanelBody
					title={ __(
						'Button & Trigger Styling',
						'glotara-language-switcher'
					) }
					initialOpen={ true }
				>
					<RangeControl
						label={ __( 'Vertical Padding (px)', 'glotara-language-switcher' ) }
						value={ btnPaddingY }
						min={ 0 }
						max={ 32 }
						onChange={ ( val ) =>
							setAttributes( { btnPaddingY: val ?? 7 } )
						}
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __(
								'Horizontal Padding (px)',
								'glotara-language-switcher'
							) }
							value={ btnPaddingX }
							min={ 0 }
							max={ 40 }
							onChange={ ( val ) =>
								setAttributes( { btnPaddingX: val ?? 12 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __( 'Border Width (px)', 'glotara-language-switcher' ) }
							value={ btnBorderWidth }
							min={ 0 }
							max={ 6 }
							onChange={ ( val ) =>
								setAttributes( { btnBorderWidth: val ?? 0 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<RangeControl
							label={ __( 'Border Radius (px)', 'glotara-language-switcher' ) }
							value={ btnBorderRadius }
							min={ 0 }
							max={ 50 }
							onChange={ ( val ) =>
								setAttributes( { btnBorderRadius: val ?? 8 } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>
					<div style={ { marginTop: '12px' } }>
						<SelectControl
							label={ __( 'Button Shadow', 'glotara-language-switcher' ) }
							value={ btnShadow }
							options={ [
								{
									label: __( 'None', 'glotara-language-switcher' ),
									value: 'none',
								},
								{
									label: __( 'Subtle (SM)', 'glotara-language-switcher' ),
									value: 'sm',
								},
								{
									label: __( 'Medium (MD)', 'glotara-language-switcher' ),
									value: 'md',
								},
								{
									label: __( 'Large (LG)', 'glotara-language-switcher' ),
									value: 'lg',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { btnShadow: val } )
							}
							__nextHasNoMarginBottom={ true }
							__next40pxDefaultSize={ true }
						/>
					</div>

					<StateTabs
						value={ btnStateTab }
						onChange={ setBtnStateTab }
						ariaLabel={ __( 'Button color state', 'glotara-language-switcher' ) }
						options={
							anyInline
								? [
										{
											label: __( 'Normal', 'glotara-language-switcher' ),
											value: 'normal',
										},
										{
											label: __( 'Hover', 'glotara-language-switcher' ),
											value: 'hover',
										},
										{
											label: __( 'Active', 'glotara-language-switcher' ),
											value: 'active',
										},
								  ]
								: [
										{
											label: __( 'Normal', 'glotara-language-switcher' ),
											value: 'normal',
										},
										{
											label: __( 'Hover', 'glotara-language-switcher' ),
											value: 'hover',
										},
								  ]
						}
					/>

					<div className="glt-color-group">
						{ btnStateTab === 'normal' && (
							<>
								<ThemeColorControl
									label={ __( 'Text Color', 'glotara-language-switcher' ) }
									value={ btnTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { btnTextColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __( 'Background', 'glotara-language-switcher' ) }
									value={ btnBgColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { btnBgColor: val } )
									}
								/>
								<ThemeColorControl
									label={ __( 'Border Color', 'glotara-language-switcher' ) }
									value={ btnBorderColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { btnBorderColor: val } )
									}
								/>
							</>
						) }

						{ btnStateTab === 'hover' && (
							<>
								<ThemeColorControl
									label={ __(
										'Hover Text Color',
										'glotara-language-switcher'
									) }
									value={ btnHoverTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											btnHoverTextColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Hover Background',
										'glotara-language-switcher'
									) }
									value={ btnHoverBgColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											btnHoverBgColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Hover Border Color',
										'glotara-language-switcher'
									) }
									value={ btnHoverBorderColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											btnHoverBorderColor: val,
										} )
									}
								/>
							</>
						) }

						{ btnStateTab === 'active' && anyInline && (
							<>
								<ThemeColorControl
									label={ __(
										'Active Text (Inline)',
										'glotara-language-switcher'
									) }
									value={ inlineActiveTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inlineActiveTextColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Active Background',
										'glotara-language-switcher'
									) }
									value={ inlineActiveBgColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inlineActiveBgColor: val,
										} )
									}
								/>
								<ThemeColorControl
									label={ __(
										'Active Border',
										'glotara-language-switcher'
									) }
									value={ inlineActiveBorderColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inlineActiveBorderColor: val,
										} )
									}
								/>
							</>
						) }

						{ anyInline && inlineSeparator !== 'none' && (
							<ThemeColorControl
								label={ __( 'Separator Color', 'glotara-language-switcher' ) }
								value={ inlineSeparatorColor }
								defaultValue=""
								palettes={ colorPalettes }
								onChange={ ( val ) =>
									setAttributes( {
										inlineSeparatorColor: val,
									} )
								}
							/>
						) }
					</div>
				</PanelBody>

				{ anyDropdown && (
					<PanelBody
						title={ __(
							'Dropdown Menu Styling',
							'glotara-language-switcher'
						) }
						initialOpen={ false }
					>
						<ToggleControl
							label={ __(
								'Keep Dropdown Open on Canvas',
								'glotara-language-switcher'
							) }
							checked={ previewDropdownOpen }
							onChange={ setPreviewDropdownOpen }
							__nextHasNoMarginBottom={ true }
						/>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Box Inner Padding (px)',
									'glotara-language-switcher'
								) }
								value={ dropdownPadding }
								min={ 0 }
								max={ 24 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownPadding: val ?? 6,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Item Vertical Padding (px)',
									'glotara-language-switcher'
								) }
								value={ dropdownItemPaddingY }
								min={ 2 }
								max={ 24 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemPaddingY: val ?? 8,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Item Horizontal Padding (px)',
									'glotara-language-switcher'
								) }
								value={ dropdownItemPaddingX }
								min={ 4 }
								max={ 32 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemPaddingX: val ?? 12,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Gap Between Items (px)',
									'glotara-language-switcher'
								) }
								value={ dropdownItemGap }
								min={ 0 }
								max={ 16 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemGap: val ?? 2,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Box Border Width (px)',
									'glotara-language-switcher'
								) }
								value={ dropdownBorderWidth }
								min={ 0 }
								max={ 6 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownBorderWidth: val ?? 1,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Box Border Radius (px)',
									'glotara-language-switcher'
								) }
								value={ dropdownBorderRadius }
								min={ 0 }
								max={ 32 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownBorderRadius: val ?? 10,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<RangeControl
								label={ __(
									'Item Border Radius (px)',
									'glotara-language-switcher'
								) }
								value={ dropdownItemRadius }
								min={ 0 }
								max={ 24 }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownItemRadius: val ?? 6,
									} )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<div style={ { marginTop: '12px' } }>
							<SelectControl
								label={ __(
									'Dropdown Box Shadow',
									'glotara-language-switcher'
								) }
								value={ dropdownShadow }
								options={ [
									{
										label: __( 'None', 'glotara-language-switcher' ),
										value: 'none',
									},
									{
										label: __( 'Subtle (SM)', 'glotara-language-switcher' ),
										value: 'sm',
									},
									{
										label: __( 'Medium (MD)', 'glotara-language-switcher' ),
										value: 'md',
									},
									{
										label: __( 'Large (LG)', 'glotara-language-switcher' ),
										value: 'lg',
									},
									{
										label: __(
											'Extra Large (XL)',
											'glotara-language-switcher'
										),
										value: 'xl',
									},
								] }
								onChange={ ( val ) =>
									setAttributes( { dropdownShadow: val } )
								}
								__nextHasNoMarginBottom={ true }
								__next40pxDefaultSize={ true }
							/>
						</div>

						<hr className="glt-divider" />

						<div className="glt-color-group">
							<ThemeColorControl
								label={ __(
									'Menu Box Background',
									'glotara-language-switcher'
								) }
								value={ dropdownBgColor }
								defaultValue=""
								palettes={ colorPalettes }
								onChange={ ( val ) =>
									setAttributes( { dropdownBgColor: val } )
								}
							/>
							<ThemeColorControl
								label={ __( 'Menu Box Border', 'glotara-language-switcher' ) }
								value={ dropdownBorderColor }
								defaultValue=""
								palettes={ colorPalettes }
								onChange={ ( val ) =>
									setAttributes( {
										dropdownBorderColor: val,
									} )
								}
							/>
						</div>

						<StateTabs
							value={ ddStateTab }
							onChange={ setDdStateTab }
							ariaLabel={ __(
								'Dropdown item color state',
								'glotara-language-switcher'
							) }
							options={ [
								{
									label: __( 'Normal', 'glotara-language-switcher' ),
									value: 'normal',
								},
								{
									label: __( 'Hover', 'glotara-language-switcher' ),
									value: 'hover',
								},
								{
									label: __( 'Active', 'glotara-language-switcher' ),
									value: 'active',
								},
							] }
						/>

						<div className="glt-color-group">
							{ ddStateTab === 'normal' && (
								<ThemeColorControl
									label={ __(
										'Item Text Color',
										'glotara-language-switcher'
									) }
									value={ dropdownTextColor }
									defaultValue=""
									palettes={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											dropdownTextColor: val,
										} )
									}
								/>
							) }

							{ ddStateTab === 'hover' && (
								<>
									<ThemeColorControl
										label={ __(
											'Hover Text Color',
											'glotara-language-switcher'
										) }
										value={ dropdownHoverTextColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownHoverTextColor: val,
											} )
										}
									/>
									<ThemeColorControl
										label={ __(
											'Hover Background',
											'glotara-language-switcher'
										) }
										value={ dropdownHoverBgColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownHoverBgColor: val,
											} )
										}
									/>
								</>
							) }

							{ ddStateTab === 'active' && (
								<>
									<ThemeColorControl
										label={ __(
											'Active Item Text',
											'glotara-language-switcher'
										) }
										value={ dropdownActiveTextColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownActiveTextColor: val,
											} )
										}
									/>
									<ThemeColorControl
										label={ __(
											'Active Item Background',
											'glotara-language-switcher'
										) }
										value={ dropdownActiveBgColor }
										defaultValue=""
										palettes={ colorPalettes }
										onChange={ ( val ) =>
											setAttributes( {
												dropdownActiveBgColor: val,
											} )
										}
									/>
								</>
							) }
						</div>
					</PanelBody>
				) }
			</InspectorControls>

			<div { ...blockProps }>
				{ activeMode === 'dropdown' && currentItem && (
					<div className="glt-switcher__view glt-switcher__view--editor-active">
						<div
							className={ `glt-switcher__dropdown${
								previewDropdownOpen ? ' is-open' : ''
							}` }
						>
							<button
								type="button"
								className="glt-switcher__btn glt-switcher__trigger"
								aria-expanded={ previewDropdownOpen }
								onClick={ () =>
									setPreviewDropdownOpen( ( prev ) => ! prev )
								}
							>
								{ renderItemInner(
									currentItem,
									showGlobeFallback
								) }
								{ showChevron && (
									<span
										className="glt-switcher__chevron"
										aria-hidden="true"
									>
										<svg
											viewBox="0 0 24 24"
											fill="none"
											xmlns="http://www.w3.org/2000/svg"
										>
											<path
												d="M6 9L12 15L18 9"
												stroke="currentColor"
												strokeWidth={
													chevronStrokeWidth
												}
												strokeLinecap="round"
												strokeLinejoin="round"
											/>
										</svg>
									</span>
								) }
							</button>

							{ previewDropdownOpen &&
								dropdownItems.length > 0 && (
									<ul
										className="glt-switcher__menu"
										role="list"
									>
										{ dropdownItems.map( ( ddItem, i ) => (
											<li
												key={ i }
												className="glt-switcher__menu-item"
											>
												<span
													className={ `glt-switcher__menu-link${
														ddItem.isCurrent
															? ' is-active'
															: ''
													}` }
												>
													{ renderItemInner(
														ddItem,
														false
													) }
												</span>
											</li>
										) ) }
									</ul>
								) }
						</div>
					</div>
				) }

				{ activeMode === 'button' && (
					<div className="glt-switcher__view glt-switcher__view--editor-active">
						{ buttonTarget ? (
							<span className="glt-switcher__btn glt-switcher__single-link">
								{ renderItemInner( buttonTarget, false ) }
							</span>
						) : (
							<span className="glt-editor-empty-hint">
								{ __(
									'Add a target language or disable "Hide Active Language".',
									'glotara-language-switcher'
								) }
							</span>
						) }
					</div>
				) }

				{ activeMode === 'inline' && (
					<div className="glt-switcher__view glt-switcher__view--editor-active">
						{ inlineItems.length > 0 ? (
							<ul className="glt-switcher__inline" role="list">
								{ inlineItems.map( ( inItem, idx ) => (
									<li
										key={ idx }
										className="glt-switcher__inline-item-wrap"
									>
										{ idx > 0 && sepChar && (
											<span
												className="glt-switcher__sep"
												aria-hidden="true"
											>
												{ sepChar }
											</span>
										) }
										<span
											className={ `glt-switcher__btn glt-switcher__inline-link${
												inItem.isCurrent
													? ' is-active'
													: ''
											}` }
										>
											{ renderItemInner( inItem, false ) }
										</span>
									</li>
								) ) }
							</ul>
						) : (
							<span className="glt-editor-empty-hint">
								{ __(
									'No visible languages for Inline List.',
									'glotara-language-switcher'
								) }
							</span>
						) }
					</div>
				) }
			</div>
		</>
	);
}