const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
	{
		ignores: [
			'**/*.min.js', 'node_modules/', 'tests/', 'assets/', 'optimumx/', 'rias/', 'types/',
			'lazysizes-umd.js', // same source as lazysizes.js, different wrapper
			'Gruntfile.js', // replaced in the build-tool phase
			'src/' // fragments; linted through the built lazysizes.js
		]
	},
	{
		files: ['lazysizes.js', 'plugins/**/*.js'],
		...js.configs.recommended,
		languageOptions: {
			// Shipped as plain ES5 scripts until a browser support floor is agreed.
			ecmaVersion: 5,
			sourceType: 'script',
			globals: {
				...globals.browser,
				...globals.amd,
				...globals.commonjs,
				lazySizes: 'readonly',
				// Optional third-party globals; each use is guarded by a window.X check.
				Modernizr: 'readonly',
				jQuery: 'readonly',
				twttr: 'readonly'
			}
		},
		rules: {
			// ES5 catch needs a binding even when unused, and plugin callbacks
			// keep the full (window, document, lazySizes) signature.
			'no-unused-vars': ['error', {args: 'none', caughtErrors: 'none'}],
			// Deliberate: plugins swallow errors from optional feature probes.
			'no-empty': ['error', {allowEmptyCatch: true}],
			// Style-only rules jshint never enforced; the code is not changed in this phase.
			'no-useless-escape': 'off',
			'no-extra-boolean-cast': 'off',
			'no-useless-assignment': 'off'
		}
	},
	{
		// Known bug, kept visible: lazySizesConfig is never declared in this plugin.
		files: ['plugins/fix-edge-h-descriptor/*.js'],
		rules: {'no-undef': 'warn'}
	},
	{
		// Unused local `media` in getCandidate; plugin gets its own pass later.
		files: ['plugins/respimg/*.js'],
		rules: {'no-unused-vars': ['warn', {args: 'none', caughtErrors: 'none'}]}
	},
	{
		files: ['eslint.config.js', 'build.js'],
		...js.configs.recommended,
		languageOptions: {
			ecmaVersion: 'latest',
			sourceType: 'commonjs',
			globals: globals.node
		}
	}
];
