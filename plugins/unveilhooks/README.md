# lazysizes unveilhooks extension

The unveilhooks plugin extends lazySizes to also unveil / lazyload scripts/widgets, background images, styles and video/audio elements. The script, style and require.js examples need [a setting](#allow-scripts-and-styles).

```html
<!-- Background image example: -->
<div class="lazyload" data-bg="bg-img.jpg">
	<!-- content -->
</div>

<!-- Scripts/Widgets example: -->
<div class="lazyload" data-script="module-name.js">

</div>

<!-- Styles -->
<div class="lazyload" data-link="my-style.css">

</div>

<!-- Video example: -->
<video class="lazyload" data-poster="poster.jpg" preload="none">
 	<!-- sources -->
</video>

<!-- require.js * example -->
<div class="lazyload" data-require="module-name"></div>


<!-- Styles & script combined -->
<div class="lazyload" data-script="my-script.js" data-link="my-style.css">

</div>
```

Note: In case you want to lazyload a background image via a ``class`` you can do so by using the ``addClasses`` option:

```html
<style>
	.bg-stage.lazyloaded {
		background-image: url(lazyloaded-bg.jpg);
	}
</style>

<div class="bg-stage lazyload">
	<!-- content -->
</div>
```

For support responsive background images see the [bgset extension](../bgset).

For more complex loading of styles and AMD modules please see the [include extension](../include).

Note: To support the require example you need to the requireJs option:

```js
window.lazySizesConfig = window.lazySizesConfig || {};
window.lazySizesConfig.requireJs = function(modules, cb){
	window.require(modules, cb);
};
```

## Allow scripts and styles

To use ``data-script``, ``data-require`` or ``data-link``, allow them in your own code before lazysizes loads. Since 6.0 they do nothing without this, and the value must be ``true``:

```js
window.lazySizesConfig = window.lazySizesConfig || {};
window.lazySizesConfig.allowScripts = true;
```

Only do this if you trust everyone who can add HTML to your pages, because they can then run scripts on them. That is why it is off by default: WordPress, for example, removes ``<script>`` from the posts of Contributors and Authors, but keeps these attributes.

lazysizes 5.3.2 has no such setting, so the attributes always work there. If you use this plugin with 5.3.2 but not these attributes, switch them off. This code also has to run before lazysizes:

```js
addEventListener('lazybeforeunveil', function(e){
	['data-script', 'data-require', 'data-link'].forEach(function(name){
		// A form field named removeAttribute would replace e.target.removeAttribute.
		Element.prototype.removeAttribute.call(e.target, name);
	});
}, true);
```

If you use ``import``, put the code in its own file and import that file first. Imports run before the rest of a file.
