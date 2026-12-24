import { __, sprintf } from '@wordpress/i18n';
import { useState, useMemo } from '@wordpress/element';
import {
	SelectControl,
	RangeControl,
	TextControl,
	Button,
	Dropdown,
	ColorPalette,
	ColorIndicator,
} from '@wordpress/components';
import { isTransparentColor } from './editor-utils';
import { BUNDLED_FLAGS, getLocalFlagUrl } from './flags-data';

export function ResponsiveLabel( { label, activeDevice, onSelectDevice } ) {
	const devices = [
		{
			id: 'Desktop',
			label: __( 'Desktop (1025px+)', 'glotara-language-switcher' ),
			short: 'D',
		},
		{
			id: 'Tablet',
			label: __( 'Tablet (768px–1024px)', 'glotara-language-switcher' ),
			short: 'T',
		},
		{
			id: 'Mobile',
			label: __( 'Mobile (0–767px)', 'glotara-language-switcher' ),
			short: 'M',
		},
	];

	return (
		<span className="glt-responsive-label">
			<span className="glt-responsive-label__text">{ label }</span>
			<span
				className="glt-device-pills"
				role="group"
				aria-label={ __( 'Responsive device selector', 'glotara-language-switcher' ) }
			>
				{ devices.map( ( device ) => {
					const isActive = activeDevice === device.id;
					const switchLabel = sprintf(
						/* translators: %s: Device name. */
						__( 'Switch to %s', 'glotara-language-switcher' ),
						device.label
					);
					return (
						<button
							key={ device.id }
							type="button"
							className={ `glt-device-pill${
								isActive ? ' is-active' : ''
							}` }
							onClick={ () => onSelectDevice( device.id ) }
							title={ switchLabel }
							aria-label={ switchLabel }
							aria-pressed={ isActive }
						>
							{ device.short }
						</button>
					);
				} ) }
			</span>
		</span>
	);
}

export function ContainerWidthControl( {
	attributes,
	setAttributes,
	activeDevice,
	onSelectDevice,
	min = 10,
} ) {
	const widthMode = attributes.widthMode || 'auto';
	const attrKey = `width${ activeDevice }`;
	const currentVal = attributes[ attrKey ] ?? 100;
	const wD = attributes.widthDesktop ?? 100;
	const wT = attributes.widthTablet ?? 100;
	const wM = attributes.widthMobile ?? 100;

	return (
		<div className="glt-width-control">
			<SelectControl
				label={ __( 'Container Width Mode', 'glotara-language-switcher' ) }
				value={ widthMode }
				options={ [
					{
						label: __(
							'Auto Fit (Recommended for Header & Nav)',
							'glotara-language-switcher'
						),
						value: 'auto',
					},
					{
						label: __( 'Full Width (100%)', 'glotara-language-switcher' ),
						value: 'full',
					},
					{
						label: __(
							'Custom Responsive Width (%)',
							'glotara-language-switcher'
						),
						value: 'custom',
					},
				] }
				onChange={ ( value ) => setAttributes( { widthMode: value } ) }
				__nextHasNoMarginBottom={ true }
				__next40pxDefaultSize={ true }
			/>

			{ widthMode === 'custom' && (
				<div style={ { marginTop: '12px' } }>
					<RangeControl
						label={
							<ResponsiveLabel
								label={ __(
									'Container Width (%)',
									'glotara-language-switcher'
								) }
								activeDevice={ activeDevice }
								onSelectDevice={ onSelectDevice }
							/>
						}
						value={ currentVal }
						onChange={ ( val ) =>
							setAttributes( { [ attrKey ]: val ?? 100 } )
						}
						min={ min }
						max={ 100 }
						step={ 1 }
						allowReset={ true }
						resetFallbackValue={ 100 }
						help={ sprintf(
							/* translators: 1: Desktop %, 2: Tablet %, 3: Mobile %. */
							__(
								'D: %1$d%% · T: %2$d%% · M: %3$d%%',
								'glotara-language-switcher'
							),
							wD,
							wT,
							wM
						) }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
				</div>
			) }
		</div>
	);
}

export function StateTabs( { value, onChange, options, ariaLabel } ) {
	return (
		<div className="glt-state-tabs">
			<div
				role="group"
				className="components-button-group"
				aria-label={ ariaLabel }
			>
				{ options.map( ( opt ) => {
					const isActive = value === opt.value;
					return (
						<Button
							key={ opt.value }
							variant={ isActive ? 'primary' : 'secondary' }
							size="small"
							aria-pressed={ isActive }
							onClick={ () => onChange( opt.value ) }
						>
							{ opt.label }
						</Button>
					);
				} ) }
			</div>
		</div>
	);
}

export function ThemeColorControl( {
	label,
	value,
	defaultValue = '',
	palettes,
	enableAlpha = true,
	onChange,
} ) {
	const isUnset = ! value || String( value ).trim() === '';
	const transparentActive = ! isUnset && isTransparentColor( value );
	const displayValue = isUnset
		? __( 'Theme Inherit', 'glotara-language-switcher' )
		: transparentActive
		? __( 'Transparent', 'glotara-language-switcher' )
		: value;

	return (
		<div className="glt-color-row">
			<span className="glt-color-row__label">{ label }</span>
			<Dropdown
				popoverProps={ { placement: 'left-start' } }
				renderToggle={ ( { isOpen, onToggle } ) => (
					<button
						type="button"
						className={ `glt-color-row__trigger${
							isUnset || transparentActive ? ' is-transparent' : ''
						}` }
						onClick={ onToggle }
						aria-expanded={ isOpen }
						aria-label={ sprintf(
							/* translators: %s: Color control label. */
							__( 'Select %s', 'glotara-language-switcher' ),
							label
						) }
					>
						<ColorIndicator
							colorValue={
								isUnset || transparentActive
									? 'transparent'
									: value
							}
						/>
						<span className="glt-color-row__value">
							{ displayValue }
						</span>
					</button>
				) }
				renderContent={ () => (
					<div className="glt-color-popover">
						<div className="glt-color-popover__header">
							<span>{ label }</span>
							<div className="glt-color-popover__actions">
								<Button
									variant={
										transparentActive
											? 'secondary'
											: 'tertiary'
									}
									size="small"
									onClick={ () => onChange( 'transparent' ) }
								>
									{ __( 'Transparent', 'glotara-language-switcher' ) }
								</Button>
								<Button
									variant="tertiary"
									size="small"
									onClick={ () => onChange( defaultValue ) }
								>
									{ __( 'Inherit / Reset', 'glotara-language-switcher' ) }
								</Button>
							</div>
						</div>
						<ColorPalette
							colors={ palettes }
							value={ isUnset ? undefined : value }
							onChange={ ( nextColor ) =>
								onChange( nextColor ?? defaultValue )
							}
							enableAlpha={ enableAlpha }
							clearable={ false }
						/>
					</div>
				) }
			/>
		</div>
	);
}

export function FlagPickerControl( {
	value,
	flagsBaseUrl,
	onChange,
} ) {
	const [ search, setSearch ] = useState( '' );

	const filteredFlags = useMemo( () => {
		const term = search.trim().toLowerCase();
		if ( ! term ) {
			return BUNDLED_FLAGS;
		}
		return BUNDLED_FLAGS.filter(
			( f ) =>
				f.code.includes( term ) ||
				f.name.toLowerCase().includes( term )
		);
	}, [ search ] );

	const selectedMeta = BUNDLED_FLAGS.find( ( f ) => f.code === value );
	const currentSvg = getLocalFlagUrl( value, 'rounded', flagsBaseUrl );

	return (
		<Dropdown
			popoverProps={ { placement: 'left-start' } }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<button
					type="button"
					className="glt-flag-picker-trigger"
					onClick={ onToggle }
					aria-expanded={ isOpen }
				>
					{ currentSvg ? (
						<img
							src={ currentSvg }
							alt=""
							className="glt-flag-picker-trigger__img"
						/>
					) : (
						<span className="glt-flag-picker-trigger__none">—</span>
					) }
					<span className="glt-flag-picker-trigger__text">
						{ selectedMeta
							? `${ selectedMeta.name } (${ selectedMeta.code.toUpperCase() })`
							: __( 'No Flag', 'glotara-language-switcher' ) }
					</span>
				</button>
			) }
			renderContent={ ( { onClose } ) => (
				<div className="glt-flag-popover">
					<TextControl
						placeholder={ __(
							'Search country or code (tr, us, gb…)',
							'glotara-language-switcher'
						) }
						value={ search }
						onChange={ setSearch }
						__nextHasNoMarginBottom={ true }
						__next40pxDefaultSize={ true }
					/>
					<div className="glt-flag-popover__grid">
						<button
							type="button"
							className={ `glt-flag-option${
								! value ? ' is-selected' : ''
							}` }
							onClick={ () => {
								onChange( '' );
								onClose();
							} }
						>
							<span className="glt-flag-option__code">NONE</span>
						</button>
						{ filteredFlags.map( ( flag ) => {
							const url = getLocalFlagUrl(
								flag.code,
								'rounded',
								flagsBaseUrl
							);
							const isSelected = value === flag.code;
							return (
								<button
									key={ flag.code }
									type="button"
									className={ `glt-flag-option${
										isSelected ? ' is-selected' : ''
									}` }
									title={ flag.name }
									onClick={ () => {
										onChange( flag.code );
										onClose();
									} }
								>
									{ url && (
										<img
											src={ url }
											alt=""
											className="glt-flag-option__img"
										/>
									) }
									<span className="glt-flag-option__code">
										{ flag.code.toUpperCase() }
									</span>
								</button>
							);
						} ) }
					</div>
				</div>
			) }
		/>
	);
}