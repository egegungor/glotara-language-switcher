<?php
/**
 * Plugin Name:       Glotara – Language Switcher
 * Plugin URI:        https://github.com/egegungor/glotara-language-switcher
 * Description:       Lightweight, FSE-native visual language switcher block with dropdown, button & inline list modes, WP Font Library typography, local SVG flags, and optional Polylang integration.
 * Version:           1.0.0
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * Author:            Ege Güngör
 * Author URI:        https://github.com/egegungor
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       glotara-language-switcher
 *
 * @package Glotara
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'GLOTARA_VERSION', '1.0.0' );
define( 'GLOTARA_FILE', __FILE__ );
define( 'GLOTARA_PATH', plugin_dir_path( __FILE__ ) );
define( 'GLOTARA_URL', plugin_dir_url( __FILE__ ) );

require_once GLOTARA_PATH . 'includes/sanitize.php';
require_once GLOTARA_PATH . 'includes/flags.php';
require_once GLOTARA_PATH . 'includes/polylang-bridge.php';
require_once GLOTARA_PATH . 'includes/block-registry.php';
