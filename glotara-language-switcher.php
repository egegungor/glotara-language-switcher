<?php
/**
 * Plugin Name:       Glotara – Language Switcher
 * Plugin URI:        https://github.com/egegungor/glotara-language-switcher
 * Description:       [Discontinued — Moved to Elementary Blocks] Lightweight, FSE-native visual language switcher block with dropdown, button & inline list modes, WP Font Library typography, local SVG flags, and optional Polylang integration.
 * Version:           1.0.1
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

define( 'GLOTARA_VERSION', '1.0.1' );
define( 'GLOTARA_FILE', __FILE__ );
define( 'GLOTARA_PATH', plugin_dir_path( __FILE__ ) );
define( 'GLOTARA_URL', plugin_dir_url( __FILE__ ) );

require_once GLOTARA_PATH . 'includes/sanitize.php';
require_once GLOTARA_PATH . 'includes/flags.php';
require_once GLOTARA_PATH . 'includes/polylang-bridge.php';
require_once GLOTARA_PATH . 'includes/block-registry.php';

/**
 * Displays a deprecation notice on the Plugins screen directing administrators to Elementary Blocks.
 */
if ( ! function_exists( 'glotara_deprecation_admin_notice' ) ) {
	function glotara_deprecation_admin_notice() {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( ! $screen || 'plugins' !== $screen->id || ! current_user_can( 'install_plugins' ) ) {
			return;
		}

		$install_url = admin_url( 'plugin-install.php?s=Elementary+Blocks&tab=search&type=term' );
		?>
		<div class="notice notice-warning is-dismissible">
			<p>
				<strong><?php echo esc_html( 'Glotara – Language Switcher' ); ?>:</strong>
				<?php echo esc_html__( 'Standalone development of this plugin has ended and continues as Elementary Blocks.', 'glotara-language-switcher' ); ?>
				<a href="<?php echo esc_url( $install_url ); ?>"><?php echo esc_html__( 'Install Elementary Blocks', 'glotara-language-switcher' ); ?></a>
				|
				<a href="<?php echo esc_url( 'https://wordpress.org/plugins/elementary-blocks/' ); ?>" target="_blank" rel="noopener noreferrer"><?php echo esc_html__( 'WordPress.org', 'glotara-language-switcher' ); ?></a>
				|
				<a href="<?php echo esc_url( 'https://github.com/elementary-agency/elementary-blocks' ); ?>" target="_blank" rel="noopener noreferrer"><?php echo esc_html__( 'GitHub', 'glotara-language-switcher' ); ?></a>
			</p>
		</div>
		<?php
	}
}
add_action( 'admin_notices', 'glotara_deprecation_admin_notice' );
