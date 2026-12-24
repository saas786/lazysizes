// Runs the QUnit suite (tests/index.html) in headless Chrome and exits 1 on
// any failure. Uses puppeteer-core with an installed Chrome, so nothing is
// downloaded. Set CHROME_PATH if Chrome lives elsewhere.
//
// Can also be required: run(fn) calls fn(page, baseUrl, tests) after the
// suite finishes, for tools that need the browser or the per-test results.
var http = require('http');
var fs = require('fs');
var path = require('path');
var puppeteer = require('puppeteer-core');

// Guards against tests silently not running; raise it when adding tests.
var MIN_TESTS = 117;

var root = path.join(__dirname, '..');
var types = {'.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css'};
var chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

function run(after) {
	// The iframe-based tests fail on file://, so serve the repo over HTTP.
	var server = http.createServer(function (req, res) {
		var file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
		fs.readFile(file, function (err, data) {
			if (err) { res.writeHead(404); return res.end(); }
			res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream'});
			res.end(data);
		});
	});

	server.listen(0, 'localhost', async function () {
		var base = 'http://localhost:' + server.address().port;
		var browser = await puppeteer.launch({executablePath: chrome, headless: true});
		try {
			var page = await browser.newPage();
			var errors = [];
			page.on('pageerror', function (e) { errors.push('page error: ' + (e.message || e)); });
			page.on('response', function (res) {
				if (res.status() >= 400 && res.request().resourceType() === 'script') { errors.push(res.status() + ' ' + res.url()); }
			});
			await page.goto(base + '/tests/index.html');
			await page.waitForFunction(function () {
				var el = document.getElementById('qunit-testresult');
				return el && /completed in/.test(el.innerText);
			}, {timeout: 240000});
			var tests = await page.evaluate(function () {
				return [].map.call(document.querySelectorAll('#qunit-tests > li'), function (li) {
					return {
						name: li.querySelector('.module-name').innerText + ' :: ' + li.querySelector('.test-name').innerText,
						// QUnit 3 adds 'qunit-test' before the status class, so look it up by name.
						result: ['fail', 'pass', 'skipped', 'todo'].filter(function (c) { return li.classList.contains(c); })[0] || 'unknown',
						assertions: li.querySelectorAll('ol > li').length
					};
				});
			});
			// QUnit's own count also includes failures outside a listed test.
			var bad = await page.evaluate(function () { return window.QUnit.config.stats.bad; });
			var failed = tests.filter(function (t) { return t.result === 'fail'; });
			var assertions = tests.reduce(function (n, t) { return n + t.assertions; }, 0);
			console.log(tests.length + ' tests, ' + assertions + ' assertions, ' + failed.length + ' failed');
			failed.forEach(function (t) { console.log('FAIL ' + t.name); });
			if (bad && !failed.length) { errors.push('QUnit counted ' + bad + ' failed assertions outside the listed tests'); }
			// The suite runs in an iframe, where observers measure differently, so
			// check the distance on a normal page too: 600px high plus 500 * 1.5.
			await page.setViewport({width: 800, height: 600});
			// Then again as Chrome 64, Firefox 69 and Safari 13.1 would do it: no
			// scrollMargin, and only an element as root.
			var expected = ['box,near', 'near'];
			for (var old = 0; old < 2; old++) {
				if (old) {
					await page.evaluateOnNewDocument(function () {
						var IO = window.IntersectionObserver;
						delete IO.prototype.scrollMargin;
						window.IntersectionObserver = function (fn, options) {
							if (options.root === document) { throw new TypeError('root is not an Element'); }
							return new IO(fn, options);
						};
						window.IntersectionObserver.prototype = IO.prototype;
					});
				}
				await page.goto(base + '/tests/test-files/content-file.html');
				var distance = await page.evaluate(async function () {
					document.body.innerHTML = '<div style="position:relative;height:300px;overflow:auto"><img id="box" style="position:absolute;top:700px"></div>' +
						'<img id="near" style="position:absolute;top:1300px"><img id="far" style="position:absolute;top:1450px">';
					document.querySelectorAll('img').forEach(function (img) {
						img.setAttribute('data-src', 'data:,');
						img.className = 'lazyload';
					});
					for (var i = 0; i < 40; i++) {
						window.lazySizes.loader.checkElems();
						await new Promise(function (resolve) { setTimeout(resolve, 100); });
					}
					return [].map.call(document.querySelectorAll('.lazyloaded'), function (img) { return img.id; }).join();
				});
				if (distance !== expected[old]) { errors.push('normal page' + (old ? ', old browser' : '') + ': loaded "' + distance + '", expected "' + expected[old] + '"'); }
			}
			// Server-side rendering loads the file without a window.
			if (require('../lazysizes.js').noSupport !== true) { errors.push('lazysizes.js must load without a window'); }
			if (tests.length < MIN_TESTS) { errors.push('only ' + tests.length + ' of at least ' + MIN_TESTS + ' tests ran'); }
			errors.forEach(function (e) { console.log('ERROR ' + e); });
			process.exitCode = failed.length || errors.length ? 1 : 0;
			if (after) { await after(page, base, tests); }
		} catch (e) {
			console.error(e.message);
			process.exitCode = 1;
		} finally {
			await browser.close();
			server.close();
		}
	});
}

if (require.main === module) {
	run();
}

module.exports = run;
