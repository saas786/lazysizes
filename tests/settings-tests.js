// Settings and page lifecycle of the core: how far ahead images load, what
// holds them back and what makes the core look again.
//
// The test iframe is 300px high, so images load up to 370px below it, and up
// to 370 * 1.5 = 555px once the page has settled.
(function(){
	'use strict';
	var gif = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

	// Runs js in the iframe before the core. The cfg parameter of
	// createBeforeEach turns every value into a string, so it cannot pass false.
	function setup(js){
		return createBeforeEach({libs: ['data:text/javascript,' + encodeURIComponent(js)]});
	}

	function sleep(ms){
		return new Promise(function(resolve){ setTimeout(resolve, ms); });
	}

	// Polls fn until it is true or ms have passed. Asks the core to check
	// again each time, unless the test is about the core noticing by itself.
	async function becomes(win, fn, ms, alone){
		var end = Date.now() + ms;
		while(Date.now() < end){
			if(fn()){ return true; }
			if(!alone){ win.lazySizes.loader.checkElems(); }
			await sleep(50);
		}
		return !!fn();
	}

	function add(win, attrs, css, parent){
		var elem = win.document.createElement(attrs.tag || 'img');
		attrs = Object.assign({'class': 'lazyload', 'data-src': gif}, attrs);
		delete attrs.tag;
		Object.keys(attrs).forEach(function(name){ elem.setAttribute(name, attrs[name]); });
		elem.style.cssText = css || '';
		(parent || win.document.body).appendChild(elem);
		return elem;
	}

	function at(win, top, attrs){
		return add(win, attrs || {}, 'position:absolute;top:' + top + 'px');
	}

	function isLoaded(elem){
		return function(){ return elem.classList.contains('lazyloaded'); };
	}

	function test(name, fn){
		QUnit.test(name, function(assert){
			var that = this;
			return new Promise(function(resolve){
				that.promise.always(function($, win){ resolve(win); });
			}).then(function(win){ return fn(assert, win); });
		});
	}

	function group(name, js, tests){
		QUnit.module('settings: ' + name, {beforeEach: setup(js)});
		tests();
	}

	group('defaults', '', function(){
		test('data-expand sets the distance for one element', async function(assert, win){
			var far = at(win, 1500, {'data-expand': '1400'});
			var late = at(win, 250, {'data-expand': '-100'});
			assert.ok(await becomes(win, isLoaded(far), 3000), 'loads 1200px ahead');
			assert.notOk(await becomes(win, isLoaded(late), 1500), 'waits while only 50px are in view');
			at(win, 3000, {'class': ''});
			win.scrollTo(0, 100);
			assert.ok(await becomes(win, isLoaded(late), 2000), 'loads when far enough in view');
		});
		test('loads to the side within hFac', async function(assert, win){
			var img = add(win, {}, 'position:absolute;top:0;left:500px');
			assert.ok(await becomes(win, isLoaded(img), 4000));
		});
		test('waits a second before loading further ahead', async function(assert, win){
			var img = at(win, 750);
			assert.notOk(await becomes(win, isLoaded(img), 800), 'not while the page settles');
			assert.ok(await becomes(win, isLoaded(img), 4000), 'afterwards');
		});
		test('loads further ahead only while nothing else is loading', async function(assert, win){
			win.addEventListener('lazybeforeunveil', function(e){
				if(e.target.id === 'slow'){ e.detail.firesLoad = true; }
			});
			await sleep(1500);
			var slow = at(win, 0, {id: 'slow', 'data-src': ''});
			assert.ok(await becomes(win, function(){ return slow.classList.contains('lazyloading'); }, 1000), 'slow image started');
			var near = at(win, 600);
			var far = at(win, 750);
			assert.ok(await becomes(win, isLoaded(near), 1000), '300px ahead loads');
			assert.notOk(await becomes(win, isLoaded(far), 1000), '450px ahead waits');
			slow.dispatchEvent(new win.Event('load'));
			assert.ok(await becomes(win, isLoaded(far), 2000), '450px ahead loads once the network is quiet');
		});
		test('starts at most 10 images at once', async function(assert, win){
			var started = 0;
			win.addEventListener('lazybeforeunveil', function(e){
				started++;
				e.detail.firesLoad = true;
			});
			await sleep(1500);
			for(var i = 0; i < 14; i++){ at(win, 0, {'data-src': ''}); }
			await becomes(win, function(){ return false; }, 1200);
			assert.equal(started, 10);
		});
		test('lazypreload loads a far image', async function(assert, win){
			var other = at(win, 9000);
			var img = at(win, 9000, {'class': 'lazyload lazypreload'});
			assert.ok(await becomes(win, isLoaded(img), 4000));
			assert.notOk(isLoaded(other)());
		});
		test('repairs a stuck image after the back button', async function(assert, win){
			var img = at(win, 9000, {'class': 'lazyload lazyloading', src: gif});
			await sleep(200);
			win.dispatchEvent(new win.PageTransitionEvent('pageshow', {persisted: true}));
			assert.ok(await becomes(win, isLoaded(img), 1000));
		});
		test('holds back an image in a transparent parent until an attribute reveals it', async function(assert, win){
			win.document.head.insertAdjacentHTML('beforeend', '<style>#box{position:relative;opacity:0}#box[data-show]{opacity:1}</style>');
			var box = add(win, {tag: 'div', id: 'box', 'class': ''});
			var img = add(win, {'data-expand': '100'}, '', box);
			assert.notOk(await becomes(win, isLoaded(img), 1000));
			box.setAttribute('data-show', '');
			assert.ok(await becomes(win, isLoaded(img), 1000, true));
		});
		test('loads an image that a class reveals', async function(assert, win){
			win.document.head.insertAdjacentHTML('beforeend', '<style>#box img{display:none}#box.show img{display:block}</style>');
			var box = add(win, {tag: 'div', id: 'box', 'class': ''});
			var img = add(win, {}, '', box);
			assert.notOk(await becomes(win, isLoaded(img), 1500));
			box.classList.add('show');
			assert.ok(await becomes(win, isLoaded(img), 1000, true));
		});
		test('loads an image inside a scroll box', async function(assert, win){
			var box = add(win, {tag: 'div', 'class': ''}, 'position:relative;height:200px;overflow:auto');
			var img = add(win, {}, 'position:absolute;top:1500px', box);
			assert.notOk(await becomes(win, isLoaded(img), 1500));
			box.scrollTop = 1500;
			assert.ok(await becomes(win, isLoaded(img), 1000, true));
		});
		test('asks prematureUnveil again on scroll', async function(assert, win){
			win.lazySizes.prematureUnveil = function(){ return win.scrollY > 50; };
			var img = at(win, 9000);
			assert.notOk(await becomes(win, isLoaded(img), 1500));
			win.scrollTo(0, 100);
			assert.ok(await becomes(win, isLoaded(img), 1000, true));
		});
		test('fires each event once, in order', async function(assert, win){
			var events = [];
			['lazyunveilread', 'lazybeforesizes', 'lazybeforeunveil', 'lazyloaded'].forEach(function(name){
				win.addEventListener(name, function(){ events.push(name); });
			});
			var img = add(win, {'data-sizes': 'auto', 'data-srcset': gif + ' 300w'});
			await becomes(win, isLoaded(img), 2000);
			await sleep(300);
			assert.deepEqual(events, ['lazyunveilread', 'lazybeforesizes', 'lazybeforeunveil', 'lazyloaded']);
		});
		test('updateElem uses a given width', async function(assert, win){
			var img = add(win, {'class': ''});
			win.lazySizes.autoSizer.updateElem(img, true, 123);
			await sleep(100);
			assert.equal(img.getAttribute('sizes'), '123px');
		});
		test('elements lists what is still waiting', function(assert, win){
			at(win, 9000);
			at(win, 9000);
			assert.equal(win.lazySizes.elements.length, 2);
		});
		test('iframes add no history entry', async function(assert, win){
			var frame = add(win, {tag: 'iframe', 'data-src': 'matchMedia.js'});
			assert.ok(await becomes(win, isLoaded(frame), 2000));
			assert.equal(frame.getAttribute('src'), null);
			assert.ok(/matchMedia\.js$/.test(frame.contentWindow.location.href));
		});
	});

	group('expand', 'lazySizesConfig.expand=100;lazySizesConfig.expFactor=1', function(){
		test('sets the distance', async function(assert, win){
			var near = at(win, 380);
			var far = at(win, 450);
			assert.ok(await becomes(win, isLoaded(near), 3000));
			assert.notOk(await becomes(win, isLoaded(far), 1500));
		});
	});

	group('expFactor', 'lazySizesConfig.expFactor=3', function(){
		test('multiplies the distance once the page has settled', async function(assert, win){
			assert.ok(await becomes(win, isLoaded(at(win, 1300)), 4000));
		});
	});

	group('hFac', 'lazySizesConfig.hFac=0.1', function(){
		test('limits the distance to the side', async function(assert, win){
			var img = add(win, {}, 'position:absolute;top:0;left:500px');
			assert.notOk(await becomes(win, isLoaded(img), 3000));
		});
	});

	group('loadHidden', 'lazySizesConfig.loadHidden=false', function(){
		test('waits for a hidden image', async function(assert, win){
			var box = add(win, {tag: 'div', 'class': ''}, 'visibility:hidden');
			var img = add(win, {}, '', box);
			assert.notOk(await becomes(win, isLoaded(img), 1500));
			box.style.visibility = 'visible';
			assert.ok(await becomes(win, isLoaded(img), 1000, true));
		});
		test('loads a visible image in a hidden parent', async function(assert, win){
			var box = add(win, {tag: 'div', 'class': ''}, 'visibility:hidden');
			assert.ok(await becomes(win, isLoaded(add(win, {}, 'visibility:visible', box)), 2000));
		});
	});

	group('loadHidden, hidden body', 'lazySizesConfig.loadHidden=false;document.write("<style>body{visibility:hidden}</style>")', function(){
		test('loads anyway', async function(assert, win){
			assert.ok(await becomes(win, isLoaded(add(win, {})), 2000));
		});
	});

	group('init', 'lazySizesConfig.init=false', function(){
		test('waits for init()', async function(assert, win){
			var img = add(win, {});
			await sleep(700);
			assert.notOk(isLoaded(img)());
			win.lazySizes.init();
			assert.ok(await becomes(win, isLoaded(img), 1000));
		});
	});

	group('preloadAfterLoad', 'lazySizesConfig.preloadAfterLoad=true', function(){
		test('loads far images one after the other', async function(assert, win){
			var imgs = [at(win, 9000), at(win, 9000), at(win, 9000)];
			assert.ok(await becomes(win, function(){
				return imgs.every(function(img){ return isLoaded(img)(); });
			}, 5000));
		});
	});

	group('ricTimeout', 'lazySizesConfig.ricTimeout=100;var ric=window.requestIdleCallback;window.idle=0;' +
		'window.requestIdleCallback=function(fn,options){if(options){idle++;}return ric(fn,options);}', function(){
		test('checks during idle time', async function(assert, win){
			assert.ok(await becomes(win, isLoaded(add(win, {})), 2000));
			assert.ok(win.idle > 0);
		});
	});

	group('throttleDelay', 'lazySizesConfig.throttleDelay=2000', function(){
		test('does not delay the first check', async function(assert, win){
			await sleep(4500);
			var img = add(win, {});
			assert.ok(await becomes(win, isLoaded(img), 400, true));
		});
	});

	group('two class names', 'lazySizesConfig.loadedClass="loaded fade"', function(){
		test('sets both', async function(assert, win){
			var img = add(win, {});
			assert.ok(await becomes(win, function(){
				return img.classList.contains('loaded') && img.classList.contains('fade');
			}, 2000));
		});
	});

	group('iframeLoadMode', 'lazySizesConfig.iframeLoadMode=1', function(){
		test('sets the src attribute', async function(assert, win){
			var frame = add(win, {tag: 'iframe', 'data-src': 'matchMedia.js'});
			assert.ok(await becomes(win, isLoaded(frame), 2000));
			assert.equal(frame.getAttribute('src'), 'matchMedia.js');
		});
	});

	group('customMedia', 'lazySizesConfig.customMedia={"--s":"(max-width: 9999px)"}', function(){
		test('replaces the alias', async function(assert, win){
			var picture = add(win, {tag: 'picture', 'class': ''});
			var source = add(win, {tag: 'source', 'class': '', 'data-media': '--s', 'data-srcset': gif}, '', picture);
			assert.ok(await becomes(win, isLoaded(add(win, {}, '', picture)), 2000));
			assert.equal(source.getAttribute('media'), '(max-width: 9999px)');
		});
	});

	// The core sets loadMode to 3 when the page has loaded, so change it after that.
	group('loadMode', '', function(){
		test('0 loads nothing', async function(assert, win){
			await sleep(1500);
			win.lazySizesConfig.loadMode = 0;
			assert.notOk(await becomes(win, isLoaded(at(win, 0)), 1500));
		});
		test('1 loads only what is in view', async function(assert, win){
			await sleep(1500);
			win.lazySizesConfig.loadMode = 1;
			var near = at(win, 400);
			assert.ok(await becomes(win, isLoaded(at(win, 0)), 2000), 'in view');
			assert.notOk(await becomes(win, isLoaded(near), 1500), '100px below');
		});
	});

	group('options changed later', 'lazySizesConfig.hFac=0', function(){
		test('hFac', async function(assert, win){
			var img = add(win, {}, 'position:absolute;top:0;left:' + (win.innerWidth + 100) + 'px');
			assert.notOk(await becomes(win, isLoaded(img), 1500), 'nothing to the side with 0');
			win.lazySizesConfig.hFac = 2;
			assert.ok(await becomes(win, isLoaded(img), 2000));
		});
		test('data-expand', async function(assert, win){
			var img = at(win, 1500, {'data-expand': '10'});
			assert.notOk(await becomes(win, isLoaded(img), 1000));
			img.setAttribute('data-expand', '1400');
			assert.ok(await becomes(win, isLoaded(img), 2000));
		});
	});

	group('endless expand', 'lazySizesConfig.expand=Infinity', function(){
		test('loads everything', async function(assert, win){
			assert.ok(await becomes(win, isLoaded(at(win, 9000)), 3000));
		});
	});

	group('very large distances', '', function(){
		test('load each image', async function(assert, win){
			var a = at(win, 9000, {'data-expand': '1000000'});
			var b = at(win, 9000, {'data-expand': '2000000'});
			assert.ok(await becomes(win, isLoaded(a), 3000), '1000000');
			assert.ok(await becomes(win, isLoaded(b), 3000), '2000000');
		});
	});

	// Chrome before 81, Firefox before 76, Safari before 14.
	group('observer that needs an element as root', 'delete IntersectionObserver.prototype.scrollMargin;' +
		'var IO=IntersectionObserver;window.IntersectionObserver=function(fn,options){' +
		'if(options.root===document){throw new TypeError("root is not an Element");}return new IO(fn,options);};' +
		'window.IntersectionObserver.prototype=IO.prototype', function(){
		test('still loads images in an iframe', async function(assert, win){
			assert.ok(await becomes(win, isLoaded(at(win, 0)), 2000));
		});
	});

	group('stops watching', 'var P=IntersectionObserver.prototype,on=P.observe,off=P.unobserve;' +
		'P.observe=function(el){el.watchers=(el.watchers||0)+1;on.call(this,el);};' +
		'P.unobserve=function(el){el.watchers--;off.call(this,el);}', function(){
		test('an image once it loads', async function(assert, win){
			var img = at(win, 2000);
			await becomes(win, isLoaded(img), 500);
			assert.ok(img.watchers > 0, 'watched while it waits');
			img.style.top = '0';
			assert.ok(await becomes(win, isLoaded(img), 2000), 'loads');
			assert.equal(img.watchers, 0);
		});
		test('at the old distance once options change', async function(assert, win){
			var img = at(win, 2000);
			await becomes(win, isLoaded(img), 500);
			var before = img.watchers;
			win.lazySizesConfig.hFac = 2;
			await becomes(win, isLoaded(img), 500);
			assert.equal(img.watchers, before);
		});
	});

	group('no ResizeObserver', 'delete window.ResizeObserver', function(){
		QUnit.test('is reported as not supported', function(assert){
			var done = assert.async();
			this.promise.always(function($, win){
				assert.strictEqual((win.lazySizes || {}).noSupport, true);
				done();
			});
		});
	});

	QUnit.module('settings: auto sizes and the container', {
		beforeEach: createBeforeEach({plugins: ['bgset']})
	});
	(function(){
		// 5% wider than its w value says, as a slightly wrong srcset would be.
		// A bitmap, because Safari reports the shown width as an SVG's natural width.
		var canvas = Object.assign(document.createElement('canvas'), {width: 315, height: 210});
		var srcset = canvas.toDataURL() + ' 300w';

		// Loads an auto sized element in a 200px box and counts size checks.
		async function load(win, attrs, css){
			var box = add(win, {tag: 'div', 'class': ''}, 'width:200px');
			var elem = add(win, Object.assign({'data-sizes': 'auto'}, attrs), css, box);
			box.checks = 0;
			box.addEventListener('lazybeforesizes', function(){ box.checks++; });
			await becomes(win, isLoaded(elem), 3000);
			await sleep(400);
			return {box: box, elem: elem, img: box.querySelector('img')};
		}
		function sizesOf(img){
			return img.getAttribute('sizes');
		}

		test('sizes grow with the container', async function(assert, win){
			var o = await load(win, {'data-srcset': srcset}, 'width:100%');
			assert.equal(sizesOf(o.img), '200px');
			o.box.style.width = '280px';
			assert.ok(await becomes(win, function(){ return sizesOf(o.img) === '280px'; }, 1500, true), sizesOf(o.img));
		});
		test('sizes of a background image grow with the container', async function(assert, win){
			var o = await load(win, {tag: 'div', 'data-bgset': srcset}, 'height:50px');
			assert.equal(sizesOf(o.img), '200px');
			o.box.style.width = '280px';
			assert.ok(await becomes(win, function(){ return sizesOf(o.img) === '280px'; }, 1500, true), sizesOf(o.img));
		});
		test('a smaller container keeps the larger image', async function(assert, win){
			var o = await load(win, {'data-srcset': srcset}, 'width:100%');
			o.box.style.width = '100px';
			await sleep(600);
			assert.equal(sizesOf(o.img), '200px');
		});
		// Such an image is wide as its sizes say, plus the padding, so following
		// its own width would never end.
		test('an image without a CSS width settles', async function(assert, win){
			var o = await load(win, {'data-srcset': srcset}, 'width:auto;height:auto;padding:10px');
			var before = o.box.checks;
			await sleep(1000);
			assert.equal(o.img.offsetWidth, 230, 'sizes set the width');
			assert.equal(sizesOf(o.img), '200px');
			assert.equal(o.box.checks, before);
		});
		test('sizes follow the container more than once', async function(assert, win){
			var o = await load(win, {'data-srcset': srcset}, 'width:100%');
			for(var width of ['240px', '270px', '300px']){
				o.box.style.width = width;
				assert.ok(await becomes(win, function(){ return sizesOf(o.img) === width; }, 1500, true), width + ': ' + sizesOf(o.img));
				await sleep(200);
			}
		});
		test('sizes follow a container that grows while the image loads', async function(assert, win){
			var box = add(win, {tag: 'div', 'class': ''}, 'width:200px;transition:width 1.5s linear');
			var img = add(win, {'data-sizes': 'auto', 'data-srcset': srcset}, 'width:100%', box);
			box.offsetWidth;
			box.style.width = '300px';
			assert.ok(await becomes(win, isLoaded(img), 1400), 'loads while it grows');
			assert.ok(await becomes(win, function(){ return sizesOf(img) === '300px'; }, 3000, true), sizesOf(img));
		});
		// Each file arrives at its own time, so one image widens the track while
		// the others are not changing.
		test('images that widen each other settle', async function(assert, win){
			var track = add(win, {tag: 'div', 'class': ''}, 'width:max-content;min-width:200px');
			var imgs = [20, 200, 450].map(function(delay){
				var img = add(win, {'data-sizes': 'auto', 'data-srcset': srcset}, 'display:block;width:110%;height:auto', track);
				img.addEventListener('lazybeforesizes', function(e){
					if(!e.detail.dataAttr){
						e.preventDefault();
						setTimeout(function(){ img.setAttribute('sizes', e.detail.width + 'px'); }, delay);
					}
				});
				return img;
			});
			function widths(){ return imgs.map(sizesOf).join(); }
			await becomes(win, isLoaded(imgs[2]), 3000);
			track.style.minWidth = '260px';
			await sleep(4000);
			var before = widths();
			await sleep(1500);
			assert.equal(widths(), before);
		});
		test('only the image that grew is checked again', async function(assert, win){
			var a = await load(win, {'data-srcset': srcset}, 'width:100%');
			var b = await load(win, {'data-srcset': srcset}, 'width:100%');
			win.lazySizes.autoSizer.checkElems();
			await sleep(400);
			var before = b.box.checks;
			a.box.style.width = '280px';
			assert.ok(await becomes(win, function(){ return sizesOf(a.img) === '280px'; }, 1500, true), sizesOf(a.img));
			assert.ok(before, 'checkElems checks all');
			assert.equal(b.box.checks, before);
		});
		// A slider track as wide as its content: the image widens the track, which
		// widens the image.
		['width:100%;padding:4px', 'width:110%'].forEach(function(css){
			test('an image that widens its own container settles: ' + css, async function(assert, win){
				var track = add(win, {tag: 'div', 'class': ''}, 'width:max-content;min-width:200px');
				var img = add(win, {'data-sizes': 'auto', 'data-srcset': srcset}, css + ';height:auto', track);
				await becomes(win, isLoaded(img), 3000);
				var before = sizesOf(img);
				await sleep(1500);
				assert.equal(sizesOf(img), before);
			});
		});
	})();

	group('search bots', 'Object.defineProperty(navigator,"userAgent",{value:"Mozilla/5.0 (compatible; Googlebot/2.1)"})', function(){
		test('get every image', async function(assert, win){
			assert.ok(await becomes(win, isLoaded(at(win, 9000)), 2000));
		});
	});

	// Chrome runs no IntersectionObserver callbacks in a background tab.
	group('background tab', 'Object.defineProperty(document,"hidden",{value:true});' +
		'window.IntersectionObserver=function(){this.observe=this.unobserve=function(){};}', function(){
		test('loads what is in view without being shown', async function(assert, win){
			var img = at(win, 0);
			var far = at(win, 750);
			var aside = add(win, {}, 'position:absolute;top:0;left:900px');
			var hidden = add(win, {}, 'display:none');
			assert.ok(await becomes(win, isLoaded(img), 2000));
			await becomes(win, isLoaded(far), 1500);
			assert.deepEqual([far, aside, hidden].map(function(elem){ return isLoaded(elem)(); }), [false, false, false]);
		});
	});

	group('page that never finishes', 'Object.defineProperty(document,"readyState",{get:function(){return "loading";}});' +
		'var on=window.addEventListener,timer=window.setTimeout;' +
		'window.addEventListener=function(name){if(name!="load"){on.apply(window,arguments);}};' +
		'window.setTimeout=function(fn,ms){return timer(fn,ms==20000?1100:ms);}', function(){
		test('still loads further ahead in the end', async function(assert, win){
			assert.ok(await becomes(win, isLoaded(at(win, 750)), 5000));
		});
	});
})();
