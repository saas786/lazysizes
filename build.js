// Builds the distributed files.
//
//   node build.js          wrap core, minify core and plugins, check size
//   node build.js --wrap   only wrap core (enough for the tests)
//   node build.js --types  prepend the global types import to lazysizes.d.ts (run after tsc)
var fs = require('fs');
var path = require('path');
var zlib = require('zlib');
var terser = require('terser');

var pkg = require('./package.json');
var banner = '/*! ' + pkg.name + ' - v' + pkg.version + ' */\n';
var MAX_CORE_BYTES = 1024 * 8.2;

function read(file) {
	return fs.readFileSync(path.join(__dirname, file), 'utf8');
}

function write(file, content) {
	fs.writeFileSync(path.join(__dirname, file), content);
}

function wrap() {
	var core = read('src/lazysizes-core.js');
	write('lazysizes.js', read('src/common.wrapper').replace('{{ls}}', core));
	write('lazysizes-umd.js', read('src/umd.wrapper').replace('{{ls}}', core));
}

function types() {
	// tsc cannot emit this import itself; the d.ts needs the global config types.
	var file = 'lazysizes.d.ts';
	write(file, "import './types/global';\n\n" + read(file).replace(/\r\n/g, '\n'));
}

async function minify() {
	var sources = fs.readdirSync(__dirname).filter(function (f) {
		return /^lazysizes.*\.js$/.test(f) && !/\.min\.js$/.test(f);
	});
	fs.readdirSync(path.join(__dirname, 'plugins'), {recursive: true}).forEach(function (f) {
		f = f.split(path.sep).join('/');
		if (/\.js$/.test(f) && !/\.min\.js$/.test(f)) {
			sources.push('plugins/' + f);
		}
	});

	for (var i = 0; i < sources.length; i++) {
		var file = sources[i];
		var result = await terser.minify(read(file), {
			compress: {dead_code: true},
			format: {preamble: banner}
		});
		write(file.replace(/\.js$/, '.min.js'), result.code);
	}
	console.log('minified ' + sources.length + ' files');

	var core = read('lazysizes.min.js');
	var bytes = Buffer.byteLength(core);
	console.log('lazysizes.min.js: ' + bytes + ' bytes, ' + zlib.gzipSync(core).length + ' gzip');
	if (bytes > MAX_CORE_BYTES) {
		throw new Error('lazysizes.min.js is ' + bytes + ' bytes, limit ' + MAX_CORE_BYTES);
	}
}

if (process.argv.indexOf('--types') > -1) {
	types();
} else {
	wrap();
	if (process.argv.indexOf('--wrap') === -1) {
		minify().catch(function (e) {
			console.error(e.message);
			process.exitCode = 1;
		});
	}
}
