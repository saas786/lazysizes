(function(){
	'use strict';
	// QUnit 3 stops a test after 3 seconds; some of these wait longer on purpose.
	QUnit.config.testTimeout = 20000;
	var source = document.createElement('source');
	var requestAnimationFrame = window.requestAnimationFrame || setTimeout;
	window.createBeforeEach = function(params){
		params = encodeURIComponent(JSON.stringify(params || {}));
		return function(){
			var that = this;
			this.promise = $.Deferred();
			var $oldIframe = $('#test-iframe');

			// A fresh iframe: resizing the old one would trigger the finished test's resize handlers.
			this.$iframe = $oldIframe.clone();

			this.$iframe.css({width: 300, height: 300});

			this.$iframe.one('load', function(){
				that.promise.resolveWith(that, [that.$iframe.prop('contentWindow').jQuery, that.$iframe.prop('contentWindow')]);
			});

			this.$iframe.prop('src', 'test-files/content-file.html?'+params);
			$oldIframe.replaceWith(this.$iframe);
		};
	};

	window.createPicture = function($, srces){
		var $picture = $('<picture />');
		$.each(srces, function(i, attrs){
			var $elem;
			if(i >= srces.length -1){
				$elem = 'img';
			} else {
				$elem = 'source';
			}
			$elem = $('<' + $elem + '/>');
			$picture.append($elem);
			$elem.attr(attrs);
		});
		return $picture;
	};
	window.cleanUpDensity = function(ar){
		(ar || []).forEach(function(obj){
			if(obj.d){
				delete obj.d;
			}
			if(obj.cached){
				delete obj.cached;
			}
		});
		return ar;
	};

	window.isTrident = /rident/.test(navigator.userAgent);
	window.bustedSrcset = (('srcset' in document.createElement('img')) && !('sizes' in document.createElement('img')));
	window.supportsPicture = !window.bustedSrcset && window.HTMLPictureElement;
	window.afterUnveil = (function(){
		return function(fn, delay){
			setTimeout(function(){
				requestAnimationFrame(function(){
					setTimeout(fn,0);
				});
			}, delay || 9);
		};
	})();

	// Tools for tests that add elements to the page in the test iframe.
	var gif = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

	// Runs js in the iframe before the core, then loads the plugins.
	function setup(js, plugins){
		return createBeforeEach({libs: ['data:text/javascript,' + encodeURIComponent(js)], plugins: plugins});
	}

	function sleep(ms){
		return new Promise(function(resolve){ setTimeout(resolve, ms); });
	}

	// Polls fn until it is true or ms have passed. Asks the core to check
	// again each time, unless the test is about the core noticing by itself.
	// Give ms only for things that should not happen: a busy computer can need seconds.
	async function becomes(win, fn, ms = 10000, alone){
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

	window.frameTools = {gif, setup, sleep, becomes, add, at, isLoaded, test};
})();
