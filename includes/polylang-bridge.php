<?php
/**
 * Optional Polylang integration bridge (Frontend dynamic URLs + Block Editor REST context).
 *
 * @package Glotara
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Checks whether Polylang (Free or Pro) is active on the site.
 *
 * @return bool
 */
function glotara_is_polylang_active(): bool {
	return function_exists( 'pll_the_languages' ) || function_exists( 'PLL' ) || defined( 'POLYLANG_VERSION' );
}

/**
 * Resolves normalized language items from Polylang on the frontend (with Site Editor / REST fallback).
 *
 * @param array<string, mixed> $attributes Block attributes.
 * @return array<int, array<string, mixed>>
 */
function glotara_get_polylang_items( array $attributes ): array {
	if ( ! glotara_is_polylang_active() ) {
		return array();
	}

	$hide_untranslated = ! empty( $attributes['pllHideUntranslated'] );
	$force_home        = ! empty( $attributes['pllForceHome'] );
	$hide_empty        = ! empty( $attributes['pllHideEmpty'] );
	$english_flag      = glotara_sanitize_enum( $attributes['englishFlag'] ?? 'auto', array( 'auto', 'us', 'gb' ), 'auto' );
	$overrides         = glotara_parse_flag_overrides( $attributes['flagOverrides'] ?? '' );

	$items = array();

	// 1. Primary Frontend API: pll_the_languages( array( 'raw' => 1 ) ).
	if ( function_exists( 'pll_the_languages' ) ) {
		$raw_langs = pll_the_languages(
			array(
				'raw'                    => 1,
				'hide_if_empty'          => $hide_empty ? 1 : 0,
				'hide_if_no_translation' => $hide_untranslated ? 1 : 0,
				'force_home'             => $force_home ? 1 : 0,
			)
		);

		if ( is_array( $raw_langs ) && ! empty( $raw_langs ) ) {
			// Build optional flag_code lookup from PLL model if accessible.
			$model_flags = array();
			if ( function_exists( 'PLL' ) && isset( PLL()->model ) && method_exists( PLL()->model, 'get_languages_list' ) ) {
				$model_list = PLL()->model->get_languages_list();
				if ( is_array( $model_list ) ) {
					foreach ( $model_list as $lang_obj ) {
						if ( is_object( $lang_obj ) && ! empty( $lang_obj->slug ) ) {
							$model_flags[ (string) $lang_obj->slug ] = array(
								'locale'    => isset( $lang_obj->locale ) ? (string) $lang_obj->locale : '',
								'flag_code' => isset( $lang_obj->flag_code ) ? (string) $lang_obj->flag_code : '',
							);
						}
					}
				}
			}

			foreach ( $raw_langs as $lang ) {
				if ( ! is_array( $lang ) || empty( $lang['slug'] ) ) {
					continue;
				}

				$slug      = sanitize_key( (string) $lang['slug'] );
				$name      = isset( $lang['name'] ) ? sanitize_text_field( (string) $lang['name'] ) : strtoupper( $slug );
				$locale    = isset( $lang['locale'] ) ? (string) $lang['locale'] : ( $model_flags[ $slug ]['locale'] ?? '' );
				$pll_flag  = $model_flags[ $slug ]['flag_code'] ?? '';
				$raw_url   = isset( $lang['url'] ) && is_string( $lang['url'] ) ? trim( $lang['url'] ) : home_url( '/' );
				$clean_url = '' !== $raw_url ? esc_url_raw( $raw_url ) : home_url( '/' );

				$items[] = array(
					'slug'         => $slug,
					'code'         => strtoupper( $slug ),
					'label'        => $name,
					'url'          => $clean_url,
					'hreflang'     => '' !== $locale ? str_replace( '_', '-', strtolower( $locale ) ) : $slug,
					'flagCode'     => glotara_resolve_flag_code( $slug, $locale, $pll_flag, $english_flag, $overrides ),
					'customFlagId' => 0,
					'isCurrent'    => ! empty( $lang['current_lang'] ),
					'openInNewTab' => false,
				);
			}
		}
	}

	// 2. Site Editor / Admin / REST Fallback via PLL()->model->get_languages_list().
	if ( empty( $items ) && function_exists( 'PLL' ) && isset( PLL()->model ) && method_exists( PLL()->model, 'get_languages_list' ) ) {
		$model_list   = PLL()->model->get_languages_list();
		$current_slug = function_exists( 'pll_current_language' ) ? (string) pll_current_language( 'slug' ) : '';

		if ( is_array( $model_list ) ) {
			foreach ( $model_list as $idx => $lang_obj ) {
				if ( ! is_object( $lang_obj ) || empty( $lang_obj->slug ) ) {
					continue;
				}

				$slug       = sanitize_key( (string) $lang_obj->slug );
				$name       = ! empty( $lang_obj->name ) ? sanitize_text_field( (string) $lang_obj->name ) : strtoupper( $slug );
				$locale     = isset( $lang_obj->locale ) ? (string) $lang_obj->locale : '';
				$pll_flag   = isset( $lang_obj->flag_code ) ? (string) $lang_obj->flag_code : '';
				$home_link  = ! empty( $lang_obj->search_url ) ? (string) $lang_obj->search_url : home_url( '/' );
				$is_current = ( '' !== $current_slug ) ? ( $slug === $current_slug ) : ( 0 === $idx );

				$items[] = array(
					'slug'         => $slug,
					'code'         => strtoupper( $slug ),
					'label'        => $name,
					'url'          => esc_url_raw( $home_link ),
					'hreflang'     => '' !== $locale ? str_replace( '_', '-', strtolower( $locale ) ) : $slug,
					'flagCode'     => glotara_resolve_flag_code( $slug, $locale, $pll_flag, $english_flag, $overrides ),
					'customFlagId' => 0,
					'isCurrent'    => $is_current,
					'openInNewTab' => false,
				);
			}
		}
	}

	return $items;
}

/**
 * Permission callback for Glotara editor REST context endpoint.
 *
 * @return bool
 */
function glotara_rest_can_edit(): bool {
	return current_user_can( 'edit_posts' );
}

/**
 * Returns Polylang status, configured site languages, and local flag base URL for 1:1 Block Editor previewing.
 *
 * @return WP_REST_Response
 */
function glotara_rest_get_editor_context(): WP_REST_Response {
	$pll_active = glotara_is_polylang_active();
	$languages  = $pll_active ? glotara_get_polylang_items( array() ) : array();

	return rest_ensure_response(
		array(
			'polylangActive' => $pll_active,
			'flagsBaseUrl'   => GLOTARA_URL . 'assets/flags/',
			'languages'      => $languages,
		)
	);
}

/**
 * Registers the editor REST route `/glotara/v1/context`.
 */
function glotara_register_rest_routes(): void {
	register_rest_route(
		'glotara/v1',
		'/context',
		array(
			'methods'             => WP_REST_Server::READABLE,
			'callback'            => 'glotara_rest_get_editor_context',
			'permission_callback' => 'glotara_rest_can_edit',
		)
	);
}
add_action( 'rest_api_init', 'glotara_register_rest_routes' );