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
var MIN_TESTS = 96;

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

	server.listen(0, async function () {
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
