function _optimumxReinit(addClass){
	return function (assert){

		if(!window.devicePixelRatio){
			assert.ok(true);
			return;
		}
		var done = assert.async();

		this.promise.always(function($){
			var placeholderSrc, $image;
			var unveiled = 0;
			var initTest = function(){
				var success = [
					{
						u: 'data:,img1-5000',
						w: 5000,
						c: 'data:,img1-5000 5000w'
					},
					{
						u: 'data:,img1-50000',
						w: 50000,
						c: 'data:,img1-50000 50000w'
					},
					{
						u: 'data:,img1-500000',
						w: 500000,
						c: 'data:,img1-500000 500000w'
					}
				];
				assert.propEqual(cleanUpDensity($image.prop('_lazyOptimumx').cands), success);
				assert.equal($image.prop('_lazyOptimumx').cSrcset.length, 1);
				assert.equal($image.prop('_lazyOptimumx').cSrcset[0], 'data:,img1-5000 5000w');
				assert.equal($image.attr('srcset'), 'data:,img1-5000 5000w');
			};
			var reinitTest = function(){
				var success = [
					{
						u: 'data:,img2-50',
						w: 50,
						c: 'data:,img2-50 50w'
					},
					{
						u: 'data:,img2-100',
						w: 100,
						c: 'data:,img2-100 100w'
					},
					{
						u: 'data:,img2-500000',
						w: 500000,
						c: 'data:,img2-500000 500000w'
					}
				];
				assert.propEqual(cleanUpDensity($image.prop('_lazyOptimumx').cands), success);
				assert.equal($image.prop('_lazyOptimumx').cSrcset.length, 2, '1');
				assert.equal($image.prop('_lazyOptimumx').cSrcset[0], 'data:,img2-50 50w', '2');
				assert.equal($image.prop('_lazyOptimumx').cSrcset[1], 'data:,img2-100 100w', '3');
				assert.equal($image.attr('srcset'), 'data:,img2-50 50w, data:,img2-100 100w', '4');
			};
			var test = [
				['\ndata:,img1-50000 50000w, \ndata:,img1-5000 5000w, data:,img1-500000 500000w', initTest],
				['\ndata:,img2-100 100w, \ndata:,img2-500000 500000w, \ndata:,img2-50 50w', reinitTest]
			];
			var run = function(){
				if(test.length){
					placeholderSrc = test.shift();
					$image
						.attr('data-srcset', placeholderSrc[0])
						.attr('data-optimumx', '0.6')
					;


					if(addClass){
						$image.addClass('lazyload');
					}
				} else {
					setTimeout(function(){
						assert.ok(unveiled == 2);
						done();
					}, 130);
				}
			};


			$image = $('<img data-sizes="auto" style="width: 90%;" data-optimumx="0.6" class="lazyload" />')
				.appendTo('body')
			;

			$image.on('lazybeforeunveil', function(e){
				unveiled++;
			});

			$image.on('lazybeforeunveil', function(e){
				afterUnveil(function(){
					placeholderSrc[1]();
					setTimeout(run, 20);
				});
			});

			run();
		});
	};
}

$.extend(window.lazyTests, {
	bgsetParentFit: ['lazyloads bgsetParentFit', function(assert){
		var done = assert.async();
		var $iframe = this.$iframe;

		this.promise.always(function($, frameWindow){
			var viewport;
			var $div = $('<div />')
				.attr({
					'data-bgset': '\ndata:,jo2 400w 800h, \ndata:,jo3 800w 1600h, data:,jo4 1200w 2400h [(max-width: 300px)] | ' +
					'data:,jo5 800h 500w',
					'data-sizes': 'auto',
					'class': 'lazyload',
					'data-optimumx': '0.6'
				})
				.css({
					display: 'block',
					width: 400,
					height: 400,
					backgroundSize: 'contain'
				})
				.appendTo('body')
			;
			var initialTest = function(){
				assert.equal($('source').eq(0).attr('sizes'), '200px');
			};

			var endTest = function(){
				assert.equal($('source').eq(1).attr('sizes'), '250px');
			};
			var viewportTests = [
				['300', initialTest],
				['500', endTest]
			];

			var run = function(){
				if(viewportTests.length){
					viewport = viewportTests.shift();
					$iframe.css('width', viewport[0]);
				} else {
					done();
				}
			};
			run();

			$div.on('lazybeforesizes', function(e){
				afterUnveil(function(){
					viewport[1]();
					run();
				});
			});

		});
	}],
	optimumxPictureResize: ['lazyloads constraints srcset on picture', function(assert){
		var done = assert.async();
		var $iframe = this.$iframe;

		this.promise.always(function($, frameWindow){
			var viewport;
			var $picture = createPicture($, [
				{
					'data-srcset': '\n\ndata:,lazysource150 150w, \ndata:,lazysource100 100w, \ndata:,lazysource280 280w',
					media: '(min-width: 0.5em)'
				},
				{
					'data-srcset': '\ndata:,lazyimg100 100w, \n\ndata:,lazyimg200 200w, \n\ndata:,lazyimg150 150w',
					'data-optimumx': '0.5',
					'data-sizes': 'auto',
					'class': 'lazyload'
				}
			]);
			var $source = $picture.find('source');
			var $image = $picture.find('img');
			var initialTest = function(){
				assert.equal($source.attr('srcset'), 'data:,lazysource100 100w, data:,lazysource150 150w');

				if(!window.bustedSrcset || !frameWindow.lazySizes.cfg.pf){
					assert.equal($image.attr('srcset') || $image.attr('data-pfsrcset'), 'data:,lazyimg100 100w, data:,lazyimg150 150w');
				}
				assert.equal($image.prop('src'), '', 'jo');
			};

			var endTest = function(){
				assert.equal($source.attr('srcset'), 'data:,lazysource100 100w, data:,lazysource150 150w, data:,lazysource280 280w');
				if(!window.bustedSrcset || !frameWindow.lazySizes.cfg.pf){
					assert.equal($image.attr('srcset') || $image.attr('data-pfsrcset'), 'data:,lazyimg100 100w, data:,lazyimg150 150w, data:,lazyimg200 200w');
				}
				assert.equal($image.prop('src'), '');
			};
			var viewportTests = [
				['300', initialTest],
				['200', initialTest],
				['500', endTest]
			];

			var run = function(){
				if(viewportTests.length){
					viewport = viewportTests.shift();
					$iframe.css('width', viewport[0]);
				} else {
					done();
				}
			};

			if(!window.devicePixelRatio){
				assert.ok(true);
				done();
				return;
			}
			run();

			$picture.appendTo('body');

			assert.equal($source.attr('srcset'), null);
			assert.equal($image.attr('srcset'), null);

			$image.on('lazybeforesizes', function(e){
				afterUnveil(function(){
					assert.equal($source.attr('src'), null);
					assert.equal($source.attr('data-src'), null);
					viewport[1]();
					run();
				});
			});

		});
	}],
	optimumxRiasPictureResize: ['lazyloads constraints rias generated srcset on picture', function(assert){
		if(!supportsPicture){
			assert.ok(true);
			return;
		}
		var done = assert.async();
		var $iframe = this.$iframe;

		this.promise.always(function($, frameWindow){
			var viewport;
			var $picture = createPicture($, [
				{
					'data-srcset': 'data:,lazysource{width}',
					media: '(min-width: 0.5em)'
				},
				{
					'data-srcset': 'data:,lazyimg{width}',
					'data-optimumx': '0.5',
					'data-sizes': 'auto',
					'data-widths': '[100, 150, 280]',
					'class': 'lazyload'
				}
			]);
			var $source = $picture.find('source');
			var $image = $picture.find('img');
			var initialTest = function(){
				var nowSrc = window.HTMLPictureElement ?
					'' : 'data:,lazysource150';
				assert.equal($source.attr('srcset'), 'data:,lazysource100 100w, data:,lazysource150 150w');
				assert.equal($image.attr('srcset') || $image.attr('data-pfsrcset') || 'data:,lazyimg100 100w, data:,lazyimg150 150w', 'data:,lazyimg100 100w, data:,lazyimg150 150w');
				assert.equal($image.prop('src'), nowSrc);
			};
			var endTest = function(){
				var nowSrc = window.HTMLPictureElement ?
					'' : 'data:,lazysource280';
				assert.equal($source.attr('srcset'), 'data:,lazysource100 100w, data:,lazysource150 150w, data:,lazysource280 280w');
				assert.equal($image.attr('srcset') || $image.attr('data-pfsrcset') || 'data:,lazyimg100 100w, data:,lazyimg150 150w, data:,lazyimg280 280w', 'data:,lazyimg100 100w, data:,lazyimg150 150w, data:,lazyimg280 280w');
				assert.equal($image.prop('src'), nowSrc);
			};
			var viewportTests = [
				['300', initialTest],
				['200', initialTest],
				['500', endTest]
			];
			var run = function(){
				if(viewportTests.length){
					viewport = viewportTests.shift();
					$iframe.css('width', viewport[0]);
				} else {
					done();
				}
			};

			if(!window.devicePixelRatio){
				assert.ok(true);
				done();
				return;
			}
			run();

			$picture.appendTo('body');

			assert.equal($source.attr('srcset'), null);
			assert.equal($image.attr('srcset'), null);

			$image.on('lazybeforesizes', function(e){
				afterUnveil(function(){
					assert.equal($source.attr('src'), null);
					assert.equal($source.attr('data-src'), null);
					viewport[1]();
					run();
				});
			});

		});
	}],
	riasResize: ['lazysizes rias reacts on resize', function(assert){
		var done = assert.async();
		var $iframe = this.$iframe;

		this.promise.always(function($, frameWindow){
			var viewport, $image;
			var initTest = function(){
				var nowSrc = window.HTMLPictureElement ?
					'' : 'data:,img-small-yo';
				assert.equal($image.attr('srcset') || 'data:,img-1-yo 1w, data:,img-small-yo 500w, data:,img-large-yo 1200w', 'data:,img-1-yo 1w, data:,img-small-yo 500w, data:,img-large-yo 1200w');
				assert.equal($image.prop('src'), nowSrc);
			};
			var largerTest = function(){
				var nowSrc = window.HTMLPictureElement ?
					'' : 'data:,img-large-yo';
				assert.equal($image.attr('srcset') || 'data:,img-1-yo 1w, data:,img-small-yo 500w, data:,img-large-yo 1200w', 'data:,img-1-yo 1w, data:,img-small-yo 500w, data:,img-large-yo 1200w');
				assert.equal($image.prop('src'), nowSrc);
			};
			var viewportTests = [
				['200', initTest],
				['250', initTest],
				['1200', largerTest],
				['800', largerTest]
			];
			var run = function(){
				if(viewportTests.length){
					viewport = viewportTests.shift();
					$iframe.css('width', viewport[0]);
				} else {
					done();
				}
			};
			run();

			frameWindow.document.addEventListener('lazyriasmodifyoptions', function(e){
				// change available widths and widthmap for .special-widths elements
				e.detail.widthmap = {
					500: 'small',
					1200: 'large'
				};

				//add new custom property with value 'foo'
				e.detail.foo = 'yo';
			});

			$image = $('<div style="width: 100%;">' +
			'<img data-sizes="auto" style="width: 90%;" data-widths="[1, 500, 1200]" data-src="data:,img-{width}-{foo}" class="lazyload" />' +
			'</div>')
				.appendTo('body')
				.find('img');

			$image.on('lazybeforesizes', function(e){
				afterUnveil(function(){
					viewport[1]();
					run();
				});
			});
		});
	}],
	riasPictureResize: ['lazysizes rias reacts on resize and allows art direction', function(assert){
		var done = assert.async();
		var $iframe = this.$iframe;

		this.promise.always(function($, frameWindow){
			var viewport;
			var initTest = function(){
				var nowSrc = window.HTMLPictureElement ?
					'' : 'data:,lazysource900';
				assert.equal($image.attr('srcset') || 'data:,lazyimg900 900w, data:,lazyimg1500 1500w', 'data:,lazyimg900 900w, data:,lazyimg1500 1500w');
				assert.equal($source.attr('srcset'), 'data:,lazysource900 900w, data:,lazysource1500 1500w');
				assert.equal($image.prop('src'), nowSrc);
			};
			var largerTest = function(){
				var nowSrc = window.HTMLPictureElement ?
					'' : 'data:,lazyimg1500';
				assert.equal($image.attr('srcset') || 'data:,lazyimg900 900w, data:,lazyimg1500 1500w', 'data:,lazyimg900 900w, data:,lazyimg1500 1500w');
				assert.equal($source.attr('srcset'), 'data:,lazysource900 900w, data:,lazysource1500 1500w');
				assert.equal($image.prop('src'), nowSrc);
			};
			var viewportTests = [
				['300', initTest],
				['400', initTest],
				['1500', largerTest],
				['1220', largerTest],
				['450', initTest]
			];
			var run = function(){
				if(viewportTests.length){
					viewport = viewportTests.shift();
					$iframe.css('width', viewport[0]);
				} else {
					done();
				}
			};
			var $picture = createPicture($, [
				{
					'data-srcset': 'data:,lazysource{width}',
					media: '(max-width: 500px)'
				},
				{
					'data-srcset': 'data:,lazyimg{width}',
					'data-sizes': 'auto',
					'data-widths': '[900, 1500]',
					'class': 'lazyload'
				}
			]);
			var $source = $picture.find('source');
			var $image = $picture.find('img');

			run();


			$picture.appendTo('body');

			$image.on('lazybeforesizes', function(e){
				afterUnveil(function(){
					viewport[1]();
					run();
				});
			});
		});
	}],
	riasReinit: ['lazysizes rias can be re-initialized', function(assert){
		var done = assert.async();

		this.promise.always(function($, frameWindow){
			var placeholderSrc, $image;
			var initTest = function(){
				var success = [
					{
						u: 'data:,img1-1',
						w: 1,
						c: 'data:,img1-1 1w'
					},
					{
						u: 'data:,img1-500',
						w: 500,
						c: 'data:,img1-500 500w'
					},
					{
						u: 'data:,img1-1200',
						w: 1200,
						c: 'data:,img1-1200 1200w'
					}
				];
				assert.propEqual(cleanUpDensity($image.prop('_lazyrias')), success);
				assert.equal($image.attr('srcset') || 'data:,img1-1 1w, data:,img1-500 500w, data:,img1-1200 1200w', 'data:,img1-1 1w, data:,img1-500 500w, data:,img1-1200 1200w');
			};
			var reinitTest = function(){
				var success = [
					{
						u: 'data:,img2-1',
						w: 1,
						c: 'data:,img2-1 1w'
					},
					{
						u: 'data:,img2-500',
						w: 500,
						c: 'data:,img2-500 500w'
					},
					{
						u: 'data:,img2-1200',
						w: 1200,
						c: 'data:,img2-1200 1200w'
					}
				];
				assert.propEqual(cleanUpDensity($image.prop('_lazyrias')), success);
				assert.equal($image.attr('srcset') || 'data:,img2-1 1w, data:,img2-500 500w, data:,img2-1200 1200w', 'data:,img2-1 1w, data:,img2-500 500w, data:,img2-1200 1200w');
			};
			var test = [
				['data:,img1-{width}', initTest],
				['data:,img2-{width}', reinitTest]
			];
			var run = function(){
				if(test.length){
					placeholderSrc = test.shift();

					if(window.isTrident){
						$image.addClass('lazyerror');
					}

					$image
						.attr('data-src', placeholderSrc[0])
						.addClass('lazyload')
					;
				} else {
					done();
				}
			};
			$image = $('<img data-sizes="auto" style="width: 90%;" data-widths="[1, 500, 1200]" class="lazyload" />');

			$image.on('lazybeforeunveil', function(e){
				afterUnveil(function(){
					placeholderSrc[1]();
					setTimeout(run, 17);
				});
			});

			$image.appendTo('body');

			run();
		});
	}],
	optimumxReinit: ['lazysizes optimumx can be re-initialized', _optimumxReinit(true)],
	optimumxAttrchangeReinit: ['lazysizes optimumx can be re-initialized', _optimumxReinit(false)],
	riasAutoSizes: ['lazysizes rias works with autosizes simple sizes', function(assert){
		var done = assert.async();

		this.promise.always(function($){
			var $image;

			$image = $('<img data-sizes="auto" style="width: 100%;" data-widths="[900]" class="lazyload" />')
				.attr('data-src', 'data:,image-{width}')
				.appendTo('body')
			;

			$image.on('lazybeforeunveil', function(e){
				afterUnveil(function(){
					assert.equal($image.prop('currentSrc') || $image.attr('src'), 'data:,image-900');
					done();
				});
			});
		});
	}],
	noscriptImg: ['noscript img', function(assert){
		var done = assert.async();

		this.promise.always(function($, frameWindow){
			var $noscript;

			var errors = 0;
			var onerror = function(){
				errors++;
			};

			$noscript = $('<div class="lazyload" data-noscript=""><noscript>' +
				'<img src="data:,img" />' +
				'<img srcset="data:,img-w 300w" />' +
				'</noscript></div>')
				.appendTo('body')
			;

			frameWindow.addEventListener('error', onerror);

			$noscript.on('lazybeforeunveil', function(e){
				afterUnveil(function(){
					assert.equal($noscript.find('img').attr('src'), 'data:,img');
					assert.equal(errors, 0);
					frameWindow.removeEventListener('error', onerror);
					done();
				});
			});
		});
	}]
});


QUnit.module( "optimumx", {
	beforeEach: createBeforeEach(
		{
			plugins: ['optimumx']
		}
	)
});
QUnit.test.apply(QUnit, lazyTests.simplePicture);
QUnit.test.apply(QUnit, lazyTests.optimumxPictureResize);
QUnit.test.apply(QUnit, lazyTests.optimumxReinit);

QUnit.module( "optimumx + mini respimg polyfill", {
	beforeEach: createBeforeEach(
		{
			plugins: ['optimumx', 'respimg']
		}
	)
});
QUnit.test.apply(QUnit, lazyTests.optimumxPictureResize);


QUnit.module( "optimumx + rias", {
	beforeEach: createBeforeEach(
		{
			plugins: ['optimumx', 'rias']
		}
	)
});
QUnit.test.apply(QUnit, lazyTests.optimumxPictureResize);
QUnit.test.apply(QUnit, lazyTests.optimumxRiasPictureResize);
QUnit.test.apply(QUnit, lazyTests.riasResize);
QUnit.test.apply(QUnit, lazyTests.riasPictureResize);
QUnit.test.apply(QUnit, lazyTests.simplePicture);
QUnit.test.apply(QUnit, lazyTests.simpleAutoSizesPicture);
QUnit.test.apply(QUnit, lazyTests.riasReinit);
QUnit.test.apply(QUnit, lazyTests.riasAutoSizes);

QUnit.module( "rias", {
	beforeEach: createBeforeEach(
		{
			plugins: ['rias']
		}
	)
});
QUnit.test.apply(QUnit, lazyTests.riasResize);
QUnit.test.apply(QUnit, lazyTests.riasPictureResize);
QUnit.test.apply(QUnit, lazyTests.simplePicture);
QUnit.test.apply(QUnit, lazyTests.riasReinit);
QUnit.test.apply(QUnit, lazyTests.riasAutoSizes);

QUnit.module( "mini respimg polyfill", {
	beforeEach: createBeforeEach(
		{
			plugins: ['respimg']
		}
	)
});
QUnit.test.apply(QUnit, lazyTests.simplePicture);
QUnit.test.apply(QUnit, lazyTests.simpleAutoSizesPicture);
QUnit.test.apply(QUnit, lazyTests.simpleSrcset);
QUnit.test.apply(QUnit, lazyTests.simpleSrcsetSrc);

QUnit.module( "noscript", {
	beforeEach: createBeforeEach(
		{
			plugins: ['noscript']
		}
	)
});
QUnit.test.apply(QUnit, lazyTests.noscriptImg);

QUnit.module( "attrchange + rias", {
	beforeEach: createBeforeEach(
		{
			plugins: ['attrchange', 'rias']
		}
	)
});
QUnit.test.apply(QUnit, lazyTests.riasResize);
QUnit.test.apply(QUnit, lazyTests.riasPictureResize);
QUnit.test.apply(QUnit, lazyTests.riasReinit);

QUnit.module( "attrchange + optimumx mix", {
	beforeEach: createBeforeEach(
		{
			plugins: ['attrchange', 'optimumx']
		}
	)
});

QUnit.test.apply(QUnit, lazyTests.optimumxReinit);
QUnit.test.apply(QUnit, lazyTests.optimumxAttrchangeReinit);

QUnit.module( "parentFit + bgset + optimumx", {
	beforeEach: createBeforeEach(
		{
			plugins: ['optimumx', 'parentFit', 'bgset']
		}
	)
});
QUnit.test.apply(QUnit, lazyTests.bgsetParentFit);

QUnit.module( "parentFit + bgset + respimg", {
	beforeEach: createBeforeEach(
		{
			plugins: ['parentFit', 'bgset', 'respimg']
		}
	)
});
QUnit.test.apply(QUnit, lazyTests.bgsetParentFit);

// Plugins that the tests above do not use: each does what its README says.
(function(){
	'use strict';
	var {gif, setup, sleep, becomes, add, at, isLoaded, test} = frameTools;

	// Lets the page load only files of this repo and data URLs, so that no test
	// needs YouTube, Vimeo or Twitter.
	var offline = 'var meta=document.createElement("meta");meta.httpEquiv="Content-Security-Policy";' +
		'meta.content="default-src \'self\' \'unsafe-inline\' data:";document.head.appendChild(meta)';

	function plugin(name, js, tests){
		QUnit.module('plugin: ' + name, {beforeEach: setup(js, ['../../plugins/' + name + '/ls.' + name + '.js'])});
		tests();
	}

	function photo(width, height){
		return Object.assign(document.createElement('canvas'), {width: width, height: height}).toDataURL();
	}

	// Adds a picture with one source per entry and waits for its image.
	async function loadPicture(win, sources, attrs, css){
		var picture = add(win, {tag: 'picture', 'class': ''});
		sources.forEach(function(source){
			add(win, Object.assign({tag: 'source', 'class': ''}, source), '', picture);
		});
		var img = add(win, attrs, css, picture);
		await becomes(win, function(){ return isLoaded(img)() && img.naturalWidth > 1; });
		return img;
	}

	// Adds an element that is not an image and waits until it is loaded.
	async function loadBox(win, attrs){
		var box = add(win, Object.assign({tag: 'div', 'data-src': ''}, attrs), 'height:50px');
		await becomes(win, isLoaded(box));
		return box;
	}

	function background(elem){
		return elem.ownerDocument.defaultView.getComputedStyle(elem).backgroundImage;
	}

	plugin('artdirect', '', function(){
		test('shows the source that fits the shape of the image', async function(assert, win){
			var img = await loadPicture(win, [
				{'data-srcset': photo(100, 200), 'data-aspectratio': '0.5'},
				{'data-srcset': photo(200, 100), 'data-aspectratio': '2'}
			], {'data-sizes': 'auto'}, 'width:200px;height:100px;font-family:artdirect');
			assert.equal(img.naturalWidth, 200, 'wide');
			img.style.height = '400px';
			win.lazySizes.autoSizer.checkElems();
			assert.ok(await becomes(win, function(){ return img.naturalWidth === 100; }), 'tall');
		});
		test('looks only at sources with the given tag', async function(assert, win){
			var img = await loadPicture(win, [
				{'data-srcset': photo(200, 100), 'data-aspectratio': '2', 'data-tag': 'hero'},
				{'data-srcset': photo(100, 200), 'data-aspectratio': '0.5', 'data-tag': 'thumb'}
			], {'data-sizes': 'auto'}, 'width:200px;height:100px;font-family:"artdirect: thumb"');
			assert.equal(img.naturalWidth, 100);
		});
	});

	plugin('aspectratio', '', function(){
		test('keeps the space free until the file arrives', async function(assert, win){
			var img = add(win, {'data-aspectratio': '2/1', 'data-src': photo(100, 100)}, 'position:absolute;top:9000px;width:200px');
			win.imageRatio.processImages();
			assert.equal(img.offsetHeight, 100, 'as the attribute says');
			img.style.top = '0';
			// 200px is what the stylesheet says. In WebKit that can take a moment longer than the class.
			assert.ok(await becomes(win, function(){ return isLoaded(img)() && img.offsetHeight === 200; }), 'then as the page says');
		});
	});

	// The small file goes 5 seconds after the large one arrives; 50ms here.
	plugin('blur-up', 'var timer=window.setTimeout;window.setTimeout=function(fn,ms){return timer(fn,ms==5000?50:ms);}', function(){
		test('shows the small file until the large one is there', async function(assert, win){
			var box = add(win, {tag: 'div', 'class': ''});
			var large = photo(300, 150);
			var img = add(win, {'data-lowsrc': gif, 'data-src': large}, '', box);
			var shown = [];
			img.addEventListener('blurUpLoaded', function(){
				shown = [img.src, box.querySelector('.ls-blur-up-img').src];
			});
			await becomes(win, isLoaded(img));
			assert.deepEqual(shown, [large, gif], 'both while it loads');
			assert.ok(await becomes(win, function(){ return box.children.length === 1; }), 'one in the end');
			assert.equal(box.firstElementChild.src, large);
		});
	});

	plugin('custommedia', 'var style=document.createElement("style");style.textContent=' +
		'\'html:after{display:none;content:"--narrow: (max-width: 1px) | --wide: (min-width: 1px)"}\';' +
		'document.head.appendChild(style)', function(){
		test('reads the names of media queries from CSS', async function(assert, win){
			var img = await loadPicture(win, [
				{'data-srcset': photo(100, 100), media: '--narrow'},
				{'data-srcset': photo(200, 100), media: '--wide'}
			], {});
			assert.equal(img.naturalWidth, 200);
		});

		// Loading replaces the name in media, so updates need data-media too.
		var sources = [
			{'data-srcset': photo(100, 100), media: '--narrow', 'data-media': '--narrow'},
			{'data-srcset': photo(200, 100), media: '--wide', 'data-media': '--wide'}
		];
		function swap(win){
			add(win, {tag: 'style', 'class': ''}).textContent =
				'html:after{content:"--narrow: (min-width: 1px) | --wide: (max-width: 1px)"}';
			win.lazySizes.updateCustomMedia();
		}
		test('updateCustomMedia works before a picture is loaded', async function(assert, win){
			swap(win);
			var img = await loadPicture(win, sources, {});
			assert.equal(img.naturalWidth, 100);
		});
		test('updateCustomMedia changes loaded pictures', async function(assert, win){
			var img = await loadPicture(win, sources, {});
			assert.equal(img.naturalWidth, 200);
			swap(win);
			assert.ok(await becomes(win, function(){ return img.naturalWidth === 100; }));
		});
	});

	plugin('include', 'lazySizesConfig.customMedia={"--small":"(max-width: 350px)"}', function(){
		test('inserts the HTML of a URL', async function(assert, win){
			var box = await loadBox(win, {'data-include': 'data:text/html,<b>hello</b>'});
			assert.equal(box.textContent, 'hello');
		});
		test('keeps the content when the server reports an error', async function(assert, win){
			var done;
			win.addEventListener('lazyincluded', function(){ done = true; });
			var box = add(win, {tag: 'div', 'data-src': '', 'data-include': 'missing.html'}, 'height:50px');
			box.textContent = 'before';
			assert.ok(await becomes(win, function(){ return done; }));
			assert.equal(box.textContent, 'before');
		});
		test('changes the content when another condition matches', async function(assert, win){
			var box = await loadBox(win, {'data-include': 'data:text/html,small (--small), data:text/html,large'});
			assert.equal(box.textContent, 'small');
			win.frameElement.style.width = '400px';
			assert.ok(await becomes(win, function(){ return box.textContent === 'large'; }), box.textContent);
		});
	});

	plugin('native-loading', 'lazySizesConfig.nativeLoading={setLoadingAttribute:true}', function(){
		test('leaves far images to the browser', async function(assert, win){
			var img = at(win, 9000);
			await becomes(win, function(){ return img.src; });
			assert.equal(img.src, gif);
			assert.equal(img.loading, 'lazy');
		});
	});

	plugin('print', '', function(){
		test('loads every image before the page prints', async function(assert, win){
			var imgs = [at(win, 9000), at(win, 9000), at(win, 9000)];
			await sleep(300);
			assert.notOk(imgs.some(function(img){ return isLoaded(img)(); }), 'not before');
			win.dispatchEvent(new win.Event('beforeprint'));
			assert.ok(await becomes(win, function(){
				return imgs.every(function(img){ return isLoaded(img)(); });
			}));
		});
	});

	plugin('progressive', '', function(){
		test('shows the placeholder behind the image while it loads', async function(assert, win){
			var file = photo(20, 20);
			var during, front;
			win.addEventListener('lazybeforeunveil', function(e){
				during = background(e.target);
				front = e.target.getAttribute('src');
			});
			var img = add(win, {src: gif, 'data-src': file});
			await becomes(win, isLoaded(img));
			assert.equal(during, 'url("' + gif + '")');
			assert.equal(front, null, 'not in front of it');
			assert.equal(background(img), 'none', 'gone when loaded');
			assert.equal(img.src, file);
		});
	});

	plugin('twitter', offline, function(){
		test('adds the class and one script for all widgets', async function(assert, win){
			var tweet = await loadBox(win, {'data-twitter': 'twitter-tweet'});
			var timeline = await loadBox(win, {'data-twitter': 'twitter-timeline'});
			assert.ok(tweet.classList.contains('twitter-tweet'));
			assert.ok(timeline.classList.contains('twitter-timeline'));
			assert.equal(win.document.querySelectorAll('script[src="//platform.twitter.com/widgets.js"]').length, 1);
		});
		test('uses the script when it is already there', async function(assert, win){
			var calls = 0;
			win.twttr = {widgets: {load: function(){ calls++; }}};
			await loadBox(win, {'data-twitter': 'twitter-tweet'});
			assert.equal(calls, 1);
			assert.equal(win.document.querySelector('script[src*="platform.twitter.com"]'), null);
		});
	});

	plugin('unload', '', function(){
		test('empties an image far out of view, then loads it again', async function(assert, win){
			var file = photo(20, 20);
			var attrs = {'class': 'lazyload lazyunload', 'data-src': file};
			var img = at(win, 0, attrs);
			var emptied = [];
			win.addEventListener('lazyafterunload', function(e){ emptied.push(e.target); });
			assert.ok(await becomes(win, isLoaded(img)));
			img.style.top = '9000px';
			at(win, 50, attrs); // The plugin looks a second after an element loads.
			assert.ok(await becomes(win, function(){ return img.src !== file; }), 'empty');
			assert.ok(emptied.length === 1 && emptied[0] === img, 'but not the one in view');
			img.style.top = '0';
			assert.ok(await becomes(win, function(){ return isLoaded(img)() && img.src === file; }), 'back');
		});
	});

	// WordPress lets every author put these attributes in a post, and also links
	// like these, which browsers hand to core as its settings.
	var fakeSettings = 'delete window.lazySizesConfig;["","allowScripts"].forEach(function(name){' +
		'var link=document.createElement("a");link.id="lazySizesConfig";link.name=name;document.documentElement.appendChild(link);})';

	[['', 'by default'], [fakeSettings, 'if links pose as the setting']].forEach(function([js, when]){
		plugin('unveilhooks', js, function(){
			test('loads data-bg but no scripts or styles ' + when, async function(assert, win){
				var box = await loadBox(win, {
					'data-script': 'data:text/javascript,window.ran="data-script"',
					'data-require': 'data:text/javascript,window.ran="data-require"',
					'data-link': 'data:text/css,div{width:123px}',
					'data-bg': gif
				});
				await becomes(win, function(){ return win.ran && box.offsetWidth === 123; }, 700);
				assert.equal(win.ran, undefined);
				assert.notEqual(box.offsetWidth, 123);
				assert.equal(background(box), 'url("' + gif + '")');
			});
		});
	});

	plugin('unveilhooks', 'lazySizesConfig.allowScripts=true;lazySizesConfig.requireJs=function(names){window.required=names;}', function(){
		test('data-bg sets a background image', async function(assert, win){
			var url = photo(20, 20) + '#(1)'; // CSS needs quotes around brackets.
			var box = await loadBox(win, {'data-bg': url});
			assert.ok(isLoaded(box)());
			assert.equal(background(box), 'url("' + url + '")');
		});
		test('data-poster sets the poster', async function(assert, win){
			var video = await loadBox(win, {tag: 'video', preload: 'none', 'data-poster': gif});
			assert.ok(isLoaded(video)());
			assert.equal(video.poster, gif);
		});
		test('data-autoplay plays a video once it is in view', async function(assert, win){
			var plays = 0;
			var video = at(win, 350, {tag: 'video', 'data-src': '', preload: 'none', 'data-autoplay': ''});
			video.play = function(){ plays++; };
			assert.ok(await becomes(win, function(){ return video.preload !== 'none'; }), 'gets ready below the view');
			await becomes(win, function(){ return plays; }, 1000);
			assert.equal(plays, 0, 'but does not play there');
			video.style.top = '0';
			assert.ok(await becomes(win, function(){ return plays === 1; }));
		});
		test('data-script runs a script once, when an element is near', async function(assert, win){
			// In capitals, because browsers rewrite that, just like the relative URLs in the README.
			var attrs = {tag: 'div', 'data-src': '', 'data-script': 'DATA:text/javascript,window.ran=(window.ran||0)+1'};
			var box = at(win, 9000, attrs);
			await becomes(win, function(){ return win.ran; }, 700);
			assert.equal(win.ran, undefined);
			box.style.top = '0';
			assert.ok(await becomes(win, isLoaded(box)));
			at(win, 0, attrs);
			await becomes(win, function(){ return win.ran > 1; }, 500);
			assert.equal(win.ran, 1);
		});
		test('data-link adds a stylesheet', async function(assert, win){
			var box = await loadBox(win, {'data-link': 'data:text/css,div{width:123px}'});
			assert.ok(await becomes(win, function(){ return box.offsetWidth === 123; }));
		});
		test('data-require goes to the module loader', async function(assert, win){
			await loadBox(win, {'data-require': 'my/module'});
			assert.deepEqual(win.required, ['my/module']);
		});
	});

	plugin('video-embed', offline, function(){
		test('shows a YouTube thumbnail, then the player on click', async function(assert, win){
			var box = await loadBox(win, {'data-youtube': 'abc-123_X', 'data-ytparams': 'start=10&rel=0'});
			assert.equal(background(box), 'url("http://img.youtube.com/vi/abc-123_X/hqdefault.jpg")');
			assert.equal(box.children.length, 0);
			box.click();
			assert.equal(box.firstElementChild.src, 'http://www.youtube.com/embed/abc-123_X?autoplay=1&start=10&rel=0');
			assert.equal(box.firstElementChild.allow, 'autoplay', 'may start without a second click');
		});
		test('shows a Vimeo thumbnail, then the player on click', async function(assert, win){
			var box = await loadBox(win, {'data-vimeo': '123', 'data-vimeoparams': 'loop=1'});
			var request = win.document.querySelector('script[src*="vimeo.com/api/oembed.json"]');
			win[new URL(request.src).searchParams.get('callback')]({thumbnail_url: gif});
			assert.equal(background(box), 'url("' + gif + '")');
			box.click();
			assert.equal(box.firstElementChild.src, 'http://player.vimeo.com/video/123?autoplay=1&loop=1');
			assert.equal(box.firstElementChild.allow, 'autoplay', 'may start without a second click');
		});
		[
			{'data-youtube': '1"><b>'},
			{'data-youtube': '1', 'data-ytparams': '"><b>'},
			{'data-vimeo': '1"><b>'},
			{'data-vimeo': '1', 'data-vimeoparams': '"><b>'}
		].forEach(function(attrs){
			test(Object.keys(attrs).pop() + ' cannot add other HTML', async function(assert, win){
				var box = await loadBox(win, attrs);
				box.click();
				assert.equal(box.children.length, 0);
			});
		});
	});

	// These repair browsers that 6.0 no longer supports.
	QUnit.module('plugin: fixes for old browsers', {beforeEach: setup('', [
		'../../plugins/fix-ios-sizes/fix-ios-sizes.js',
		'../../plugins/fix-edge-h-descriptor/ls.fix-edge-h-descriptor.js',
		'../../plugins/object-fit/ls.object-fit.js',
		'../../plugins/static-gecko-picture/ls.static-gecko-picture.js'
	])});
	test('leave the page alone in current ones', async function(assert, win){
		var css = 'width:100px;font-family:"object-fit: contain"';
		var srcset = photo(200, 100) + ' 200w 100h';
		var changes = 0;
		var img = add(win, {'data-sizes': 'auto', 'data-srcset': srcset}, css);
		new win.MutationObserver(function(records){ changes += records.length; }).observe(win.document.body, {childList: true, subtree: true});
		await becomes(win, isLoaded(img));
		var inPicture = await loadPicture(win, [{'data-srcset': srcset}], {'data-sizes': 'auto'}, css);
		win.dispatchEvent(new win.Event('resize'));
		await sleep(400);
		assert.ok(isLoaded(img)() && isLoaded(inPicture)(), 'images load');
		assert.equal(img.getAttribute('data-srcset'), srcset);
		assert.equal(changes, 3, 'nothing added but the picture, its source and image');
	});
})();
