<?php
/**
 * Server-side dynamic renderer for Glotara Language Switcher (glotara/switcher).
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Default block content.
 * @var WP_Block $block      Block instance.
 *
 * @package Glotara
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'glotara_resolve_shadow_preset' ) ) {
	/**
	 * Maps a shadow preset key to a safe CSS box-shadow value.
	 *
	 * @param mixed  $preset Shadow preset key.
	 * @param string $context 'button' or 'dropdown'.
	 * @return string
	 */
	function glotara_resolve_shadow_preset( $preset, string $context = 'dropdown' ): string {
		if ( ! is_string( $preset ) ) {
			return 'none';
		}

		$key = trim( $preset );
		if ( 'button' === $context ) {
			$map = array(
				'none' => 'none',
				'sm'   => '0 1px 3px rgba(15, 23, 42, 0.08)',
				'md'   => '0 4px 12px rgba(15, 23, 42, 0.12)',
				'lg'   => '0 10px 24px rgba(15, 23, 42, 0.16)',
			);
			return $map[ $key ] ?? 'none';
		}

		$map = array(
			'none' => 'none',
			'sm'   => '0 4px 12px rgba(15, 23, 42, 0.08)',
			'md'   => '0 10px 28px -4px rgba(15, 23, 42, 0.14)',
			'lg'   => '0 18px 40px -6px rgba(15, 23, 42, 0.20)',
			'xl'   => '0 24px 54px -10px rgba(15, 23, 42, 0.26)',
		);
		return $map[ $key ] ?? $map['md'];
	}
}

if ( ! function_exists( 'glotara_normalize_manual_items' ) ) {
	/**
	 * Validates and normalizes manual language items stored in block attributes.
	 *
	 * @param mixed $raw_items Raw items array from attributes.
	 * @return array<int, array<string, mixed>>
	 */
	function glotara_normalize_manual_items( $raw_items ): array {
		if ( ! is_array( $raw_items ) ) {
			return array();
		}

		$clean = array();
		foreach ( $raw_items as $idx => $item ) {
			if ( ! is_array( $item ) ) {
				continue;
			}

			$raw_code  = isset( $item['code'] ) && is_string( $item['code'] ) ? trim( $item['code'] ) : '';
			$raw_label = isset( $item['label'] ) && is_string( $item['label'] ) ? trim( $item['label'] ) : '';

			if ( '' === $raw_code && '' === $raw_label ) {
				continue;
			}

			$code  = '' !== $raw_code ? sanitize_text_field( $raw_code ) : strtoupper( mb_substr( $raw_label, 0, 2 ) );
			$label = '' !== $raw_label ? sanitize_text_field( $raw_label ) : $code;
			$slug  = sanitize_key( strtolower( $code ) );
			if ( '' === $slug ) {
				$slug = 'lang-' . ( $idx + 1 );
			}

			$raw_url   = isset( $item['url'] ) && is_string( $item['url'] ) ? trim( $item['url'] ) : '#';
			$clean_url = '' !== $raw_url ? esc_url_raw( $raw_url ) : '#';

			$clean[] = array(
				'slug'         => $slug,
				'code'         => $code,
				'label'        => $label,
				'url'          => '' !== $clean_url ? $clean_url : '#',
				'hreflang'     => $slug,
				'flagCode'     => glotara_sanitize_flag_code( $item['flagCode'] ?? '' ),
				'customFlagId' => isset( $item['customFlagId'] ) ? absint( $item['customFlagId'] ) : 0,
				'isCurrent'    => ! empty( $item['isCurrent'] ),
				'openInNewTab' => ! empty( $item['openInNewTab'] ),
			);
		}

		return $clean;
	}
}

if ( ! function_exists( 'glotara_render_item_inner_html' ) ) {
	/**
	 * Builds inner HTML (flag/globe + label) for a language button, trigger, or menu item.
	 *
	 * @param array<string, mixed> $item         Normalized language item.
	 * @param array<string, mixed> $display_opts Display configuration.
	 * @param bool                 $use_globe    Whether to render globe icon instead of flag.
	 * @return string
	 */
	function glotara_render_item_inner_html( array $item, array $display_opts, bool $use_globe = false ): string {
		$label_format = $display_opts['labelFormat'];
		$show_flag    = $display_opts['showFlag'];
		$flag_pos     = $display_opts['flagPosition'];
		$flag_shape   = $display_opts['flagShape'];
		$flag_size    = $display_opts['flagSize'];

		$icon_html = '';
		if ( $use_globe ) {
			$icon_html = '<span class="glt-switcher__globe" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M3.6 12H20.4M12 3C14.35 5.4 15.7 8.6 15.7 12C15.7 15.4 14.35 18.6 12 21C9.65 18.6 8.3 15.4 8.3 12C8.3 8.6 9.65 5.4 12 3Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
		} elseif ( $show_flag ) {
			$icon_html = glotara_render_flag_html( $item, $flag_shape, $flag_size );
		}

		$text_val = '';
		if ( 'full' === $label_format ) {
			$text_val = (string) $item['label'];
		} elseif ( 'code' === $label_format ) {
			$text_val = (string) $item['code'];
		}

		// Accessibility safeguard: never output an empty button if flag is missing in 'none' format.
		if ( '' === $text_val && '' === $icon_html ) {
			$text_val = (string) $item['code'];
		}

		$text_html = '' !== $text_val
			? '<span class="glt-switcher__text">' . esc_html( $text_val ) . '</span>'
			: '';

		if ( 'right' === $flag_pos ) {
			return $text_html . $icon_html;
		}

		return $icon_html . $text_html;
	}
}

if ( ! function_exists( 'glotara_render_switcher' ) ) {
	/**
	 * Renders the Glotara Switcher block inside an isolated function scope.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 */
	function glotara_render_switcher( array $attributes ): void {
		$source_mode = glotara_sanitize_enum(
			$attributes['sourceMode'] ?? 'manual',
			array( 'manual', 'polylang' ),
			'manual'
		);

		$all_items = ( 'polylang' === $source_mode )
			? glotara_get_polylang_items( $attributes )
			: glotara_normalize_manual_items( $attributes['items'] ?? array() );

		if ( empty( $all_items ) ) {
			return;
		}

		$hide_current = ! isset( $attributes['hideCurrent'] ) || ! empty( $attributes['hideCurrent'] );

		// Identify active language (fallback to first item) and non-current target languages.
		$current_item = null;
		$other_items  = array();
		foreach ( $all_items as $item ) {
			if ( null === $current_item && ! empty( $item['isCurrent'] ) ) {
				$current_item = $item;
			} else {
				$other_items[] = $item;
			}
		}

		if ( null === $current_item ) {
			$current_item = $all_items[0];
			$other_items  = array_slice( $all_items, 1 );
		}

		$valid_modes  = array( 'dropdown', 'button', 'inline' );
		$mode_desktop = glotara_sanitize_enum( $attributes['modeDesktop'] ?? 'dropdown', $valid_modes, 'dropdown' );
		$mode_tablet  = glotara_sanitize_enum( $attributes['modeTablet'] ?? 'dropdown', $valid_modes, 'dropdown' );
		$mode_mobile  = glotara_sanitize_enum( $attributes['modeMobile'] ?? 'button', $valid_modes, 'button' );

		$valid_aligns  = array( 'left', 'center', 'right' );
		$align_desktop = glotara_sanitize_enum( $attributes['alignDesktop'] ?? 'right', $valid_aligns, 'right' );
		$align_tablet  = glotara_sanitize_enum( $attributes['alignTablet'] ?? 'right', $valid_aligns, 'right' );
		$align_mobile  = glotara_sanitize_enum( $attributes['alignMobile'] ?? 'left', $valid_aligns, 'left' );

		$display_opts = array(
			'labelFormat'  => glotara_sanitize_enum( $attributes['labelFormat'] ?? 'full', array( 'full', 'code', 'none' ), 'full' ),
			'showFlag'     => ! isset( $attributes['showFlag'] ) || ! empty( $attributes['showFlag'] ),
			'flagPosition' => glotara_sanitize_enum( $attributes['flagPosition'] ?? 'left', array( 'left', 'right' ), 'left' ),
			'flagShape'    => glotara_sanitize_enum( $attributes['flagShape'] ?? 'rounded', array( 'rect', 'rounded', 'circle', 'square' ), 'rounded' ),
			'flagSize'     => glotara_clamp_int( $attributes['flagSize'] ?? 20, 20, 12, 40 ),
		);

		$show_globe     = ! empty( $attributes['showGlobeFallback'] );
		$open_on_hover  = ! empty( $attributes['dropdownOpenOnHover'] );
		$show_chevron   = ! isset( $attributes['showChevron'] ) || ! empty( $attributes['showChevron'] );
		$chevron_size   = glotara_clamp_int( $attributes['chevronSize'] ?? 14, 14, 10, 24 );
		$chevron_stroke = glotara_format_float( $attributes['chevronStrokeWidth'] ?? 2.0, 2.0, 1.0, 3.5, 2 );
		$dropdown_align = glotara_sanitize_enum( $attributes['dropdownAlign'] ?? 'right', array( 'left', 'center', 'right' ), 'right' );

		$inline_sep_key = glotara_sanitize_enum( $attributes['inlineSeparator'] ?? 'none', array( 'none', 'pipe', 'slash', 'dot' ), 'none' );
		$sep_map        = array(
			'none'  => '',
			'pipe'  => '|',
			'slash' => '/',
			'dot'   => '·',
		);
		$sep_char       = $sep_map[ $inline_sep_key ];

		// Determine items for each mode.
		$dropdown_items = $hide_current ? $other_items : $all_items;
		$inline_items   = $hide_current ? $other_items : $all_items;

		// Single Button target: first non-current language, or single manual link if only 1 item is defined without isCurrent.
		$button_target = null;
		if ( ! empty( $other_items ) ) {
			$button_target = $other_items[0];
		} elseif ( 1 === count( $all_items ) && ( empty( $all_items[0]['isCurrent'] ) || ! $hide_current ) ) {
			$button_target = $all_items[0];
		}

		$used_modes     = array_unique( array( $mode_desktop, $mode_tablet, $mode_mobile ) );
		$needs_dropdown = in_array( 'dropdown', $used_modes, true ) && ! empty( $dropdown_items );

		if ( $needs_dropdown ) {
			wp_enqueue_script( 'glotara-switcher-view' );
		}

		// Build CSS custom properties (Override-Only architecture for seamless Header/Navigation theme sync).
		$width_ctx    = glotara_build_width_context( $attributes, 10 );
		$declarations = $width_ctx['vars'];

		$declarations['--glt-flag-w']     = $display_opts['flagSize'] . 'px';
		$declarations['--glt-flag-h']     = in_array( $display_opts['flagShape'], array( 'circle', 'square' ), true )
			? $display_opts['flagSize'] . 'px'
			: ( (int) round( $display_opts['flagSize'] * 0.75 ) ) . 'px';
		$declarations['--glt-item-gap']   = glotara_clamp_int( $attributes['itemGap'] ?? 8, 8, 2, 24 ) . 'px';
		$declarations['--glt-chev-size']  = $chevron_size . 'px';
		$declarations['--glt-inline-gap'] = glotara_clamp_int( $attributes['inlineGap'] ?? 10, 10, 0, 32 ) . 'px';

		// Button & Dropdown dimensions.
		$px_map = array(
			'btnPaddingY'          => array( '--glt-btn-py', 0, 32 ),
			'btnPaddingX'          => array( '--glt-btn-px', 0, 40 ),
			'btnBorderWidth'       => array( '--glt-btn-bw', 0, 6 ),
			'btnBorderRadius'      => array( '--glt-btn-radius', 0, 50 ),
			'dropdownOffset'       => array( '--glt-dd-offset', 0, 32 ),
			'dropdownMinWidth'     => array( '--glt-dd-min-w', 80, 360 ),
			'dropdownPadding'      => array( '--glt-dd-pad', 0, 24 ),
			'dropdownItemPaddingY' => array( '--glt-dd-item-py', 2, 24 ),
			'dropdownItemPaddingX' => array( '--glt-dd-item-px', 4, 32 ),
			'dropdownItemGap'      => array( '--glt-dd-item-gap', 0, 16 ),
			'dropdownBorderWidth'  => array( '--glt-dd-bw', 0, 6 ),
			'dropdownBorderRadius' => array( '--glt-dd-radius', 0, 32 ),
			'dropdownItemRadius'   => array( '--glt-dd-item-radius', 0, 24 ),
		);
		foreach ( $px_map as $attr_key => $cfg ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clamped = glotara_clamp_optional_int( $attributes[ $attr_key ], $cfg[1], $cfg[2] );
				if ( null !== $clamped ) {
					$declarations[ $cfg[0] ] = $clamped . 'px';
				}
			}
		}

		$btn_shadow = glotara_resolve_shadow_preset( $attributes['btnShadow'] ?? 'none', 'button' );
		if ( 'none' !== $btn_shadow ) {
			$declarations['--glt-btn-shadow'] = $btn_shadow;
		}
		$declarations['--glt-dd-shadow'] = glotara_resolve_shadow_preset( $attributes['dropdownShadow'] ?? 'md', 'dropdown' );

		// Typography overrides (WP Font Library & theme.json tokens).
		$ff = glotara_sanitize_font_family( $attributes['fontFamily'] ?? '' );
		if ( '' !== $ff ) {
			$declarations['--glt-ff'] = $ff;
		}

		$fs = glotara_sanitize_font_size( $attributes['fontSize'] ?? '' );
		if ( '' !== $fs ) {
			$declarations['--glt-fs'] = $fs;
		}

		$dd_fs = glotara_sanitize_font_size( $attributes['dropdownFontSize'] ?? '' );
		if ( '' !== $dd_fs ) {
			$declarations['--glt-dd-fs'] = $dd_fs;
		}

		$allowed_weights = array( '100', '200', '300', '400', '500', '600', '700', '800', '900' );
		$fw              = glotara_sanitize_enum( $attributes['fontWeight'] ?? '', $allowed_weights, '' );
		if ( '' !== $fw ) {
			$declarations['--glt-fw'] = $fw;
		}

		$dd_fw = glotara_sanitize_enum( $attributes['dropdownFontWeight'] ?? '', $allowed_weights, '' );
		if ( '' !== $dd_fw ) {
			$declarations['--glt-dd-fw'] = $dd_fw;
		}

		$fst = glotara_sanitize_enum( $attributes['fontStyle'] ?? '', array( 'normal', 'italic' ), '' );
		if ( '' !== $fst ) {
			$declarations['--glt-fst'] = $fst;
		}

		$lh = glotara_sanitize_line_height( $attributes['lineHeight'] ?? '' );
		if ( '' !== $lh ) {
			$declarations['--glt-lh'] = $lh;
		}

		$ls = glotara_sanitize_letter_spacing( $attributes['letterSpacing'] ?? '' );
		if ( '' !== $ls ) {
			$declarations['--glt-ls'] = $ls;
		}

		$tt = glotara_sanitize_enum( $attributes['textTransform'] ?? '', array( 'none', 'uppercase', 'lowercase', 'capitalize' ), '' );
		if ( '' !== $tt ) {
			$declarations['--glt-tt'] = $tt;
		}

		// Color overrides (empty = inherit from theme / core/navigation).
		$color_map = array(
			'btnTextColor'            => '--glt-btn-color',
			'btnBgColor'              => '--glt-btn-bg',
			'btnBorderColor'          => '--glt-btn-border',
			'btnHoverTextColor'       => '--glt-btn-hover-color',
			'btnHoverBgColor'         => '--glt-btn-hover-bg',
			'btnHoverBorderColor'     => '--glt-btn-hover-border',
			'inlineActiveTextColor'   => '--glt-inline-active-color',
			'inlineActiveBgColor'     => '--glt-inline-active-bg',
			'inlineActiveBorderColor' => '--glt-inline-active-border',
			'inlineSeparatorColor'    => '--glt-sep-color',
			'dropdownBgColor'         => '--glt-dd-bg',
			'dropdownBorderColor'     => '--glt-dd-border',
			'dropdownTextColor'       => '--glt-dd-color',
			'dropdownHoverTextColor'  => '--glt-dd-hover-color',
			'dropdownHoverBgColor'    => '--glt-dd-hover-bg',
			'dropdownActiveTextColor' => '--glt-dd-active-color',
			'dropdownActiveBgColor'   => '--glt-dd-active-bg',
		);
		foreach ( $color_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_color = glotara_sanitize_css_color( $attributes[ $attr_key ], '' );
				if ( '' !== $clean_color ) {
					$declarations[ $css_var ] = $clean_color;
				}
			}
		}

		$classes = array(
			'glt-switcher',
			$width_ctx['class'],
			'glt-switcher--d-' . $mode_desktop,
			'glt-switcher--t-' . $mode_tablet,
			'glt-switcher--m-' . $mode_mobile,
			'glt-switcher--align-d-' . $align_desktop,
			'glt-switcher--align-t-' . $align_tablet,
			'glt-switcher--align-m-' . $align_mobile,
			'glt-switcher--flag-' . $display_opts['flagShape'],
			'glt-switcher--dd-' . $dropdown_align,
		);

		if ( $open_on_hover ) {
			$classes[] = 'glt-switcher--hover-open';
		}

		$style_chunks = array();
		foreach ( $declarations as $prop => $val ) {
			$style_chunks[] = $prop . ':' . $val;
		}

		$extra_attrs = array(
			'class' => implode( ' ', array_filter( $classes ) ),
			'style' => implode( ';', $style_chunks ),
		);

		if ( $needs_dropdown ) {
			$extra_attrs['data-glt-dropdown'] = $open_on_hover ? 'hover' : 'click';
		}

		$aria_group_label = isset( $attributes['ariaLabel'] ) && is_string( $attributes['ariaLabel'] ) && '' !== trim( $attributes['ariaLabel'] )
			? sanitize_text_field( trim( $attributes['ariaLabel'] ) )
			: __( 'Language switcher', 'glotara-language-switcher' );

		$wrapper_attributes = get_block_wrapper_attributes( $extra_attrs );
		$menu_id            = sanitize_html_class( wp_unique_id( 'glt-dd-menu-' ) );
		?>
		<div <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
			<?php if ( in_array( 'dropdown', $used_modes, true ) && ! empty( $dropdown_items ) ) : ?>
				<div class="glt-switcher__view glt-switcher__view--dropdown">
					<div class="glt-switcher__dropdown">
						<button
							type="button"
							class="glt-switcher__btn glt-switcher__trigger"
							aria-expanded="false"
							aria-haspopup="true"
							aria-controls="<?php echo esc_attr( $menu_id ); ?>"
							aria-label="<?php echo esc_attr( sprintf( '%s: %s', $aria_group_label, $current_item['label'] ) ); ?>"
						>
							<?php
							echo glotara_render_item_inner_html( $current_item, $display_opts, $show_globe ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
							?>
							<?php if ( $show_chevron ) : ?>
								<span class="glt-switcher__chevron" aria-hidden="true">
									<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
										<path d="M6 9L12 15L18 9" stroke="currentColor" stroke-width="<?php echo esc_attr( $chevron_stroke ); ?>" stroke-linecap="round" stroke-linejoin="round" />
									</svg>
								</span>
							<?php endif; ?>
						</button>

						<ul id="<?php echo esc_attr( $menu_id ); ?>" class="glt-switcher__menu" role="list" hidden>
							<?php foreach ( $dropdown_items as $dd_item ) : ?>
								<?php
								$is_curr   = ! empty( $dd_item['isCurrent'] );
								$item_cls  = 'glt-switcher__menu-link' . ( $is_curr ? ' is-active' : '' );
								$new_tab   = ! empty( $dd_item['openInNewTab'] );
								?>
								<li class="glt-switcher__menu-item">
									<a
										href="<?php echo esc_url( $dd_item['url'] ); ?>"
										class="<?php echo esc_attr( $item_cls ); ?>"
										hreflang="<?php echo esc_attr( $dd_item['hreflang'] ); ?>"
										lang="<?php echo esc_attr( $dd_item['hreflang'] ); ?>"
										aria-label="<?php echo esc_attr( $dd_item['label'] ); ?>"
										<?php if ( $is_curr ) : ?>
											aria-current="page"
										<?php endif; ?>
										<?php if ( $new_tab ) : ?>
											target="_blank" rel="noopener noreferrer"
										<?php endif; ?>
									>
										<?php
										echo glotara_render_item_inner_html( $dd_item, $display_opts, false ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
										?>
									</a>
								</li>
							<?php endforeach; ?>
						</ul>
					</div>
				</div>
			<?php endif; ?>

			<?php if ( in_array( 'button', $used_modes, true ) && null !== $button_target ) : ?>
				<?php $btn_new_tab = ! empty( $button_target['openInNewTab'] ); ?>
				<div class="glt-switcher__view glt-switcher__view--button">
					<a
						href="<?php echo esc_url( $button_target['url'] ); ?>"
						class="glt-switcher__btn glt-switcher__single-link"
						hreflang="<?php echo esc_attr( $button_target['hreflang'] ); ?>"
						lang="<?php echo esc_attr( $button_target['hreflang'] ); ?>"
						aria-label="<?php echo esc_attr( $button_target['label'] ); ?>"
						<?php if ( $btn_new_tab ) : ?>
							target="_blank" rel="noopener noreferrer"
						<?php endif; ?>
					>
						<?php
						echo glotara_render_item_inner_html( $button_target, $display_opts, false ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
						?>
					</a>
				</div>
			<?php endif; ?>

			<?php if ( in_array( 'inline', $used_modes, true ) && ! empty( $inline_items ) ) : ?>
				<div class="glt-switcher__view glt-switcher__view--inline">
					<ul class="glt-switcher__inline" role="list" aria-label="<?php echo esc_attr( $aria_group_label ); ?>">
						<?php foreach ( $inline_items as $idx => $in_item ) : ?>
							<?php
							$is_curr  = ! empty( $in_item['isCurrent'] );
							$link_cls = 'glt-switcher__btn glt-switcher__inline-link' . ( $is_curr ? ' is-active' : '' );
							$new_tab  = ! empty( $in_item['openInNewTab'] );
							?>
							<?php if ( $idx > 0 && '' !== $sep_char ) : ?>
								<li class="glt-switcher__sep" aria-hidden="true"><?php echo esc_html( $sep_char ); ?></li>
							<?php endif; ?>
							<li class="glt-switcher__inline-item">
								<a
									href="<?php echo esc_url( $in_item['url'] ); ?>"
									class="<?php echo esc_attr( $link_cls ); ?>"
									hreflang="<?php echo esc_attr( $in_item['hreflang'] ); ?>"
									lang="<?php echo esc_attr( $in_item['hreflang'] ); ?>"
									aria-label="<?php echo esc_attr( $in_item['label'] ); ?>"
									<?php if ( $is_curr ) : ?>
										aria-current="page"
									<?php endif; ?>
									<?php if ( $new_tab ) : ?>
										target="_blank" rel="noopener noreferrer"
									<?php endif; ?>
								>
									<?php
									echo glotara_render_item_inner_html( $in_item, $display_opts, false ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
									?>
								</a>
							</li>
						<?php endforeach; ?>
					</ul>
				</div>
			<?php endif; ?>
		</div>
		<?php
	}
}

glotara_render_switcher(
	isset( $attributes ) && is_array( $attributes ) ? $attributes : array()
);