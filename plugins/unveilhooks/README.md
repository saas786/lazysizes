# lazysizes unveilhooks extension

The unveilhooks plugin extends lazySizes to also unveil / lazyload background images and video/audio elements.

```html
<!-- Background image example: -->
<div class="lazyload" data-bg="bg-img.jpg">
	<!-- content -->
</div>

<!-- Video example: -->
<video class="lazyload" data-poster="poster.jpg" preload="none">
 	<!-- sources -->
</video>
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

## Scripts and styles

6.0 removed `data-script`, `data-require` and `data-link`. WordPress removes `<script>` from the posts of Contributors and Authors but keeps these attributes, so anyone who could write a post could run scripts on the page.

Instead, name the file in your own JavaScript and only mark the place in the HTML. This uses the browser's `IntersectionObserver` and `import()`, so it also works without lazysizes:

```html
<div class="my-map"></div>
```

```js
// view.js, loaded with <script type="module">
const observer = new IntersectionObserver((entries) => {
	if (entries.some((entry) => entry.isIntersecting)) {
		observer.disconnect();
		import('./map.js');
	}
}, { rootMargin: '500px' });

document.querySelectorAll('.my-map').forEach((map) => observer.observe(map));
```

`map.js` lies next to `view.js` and loads once a `.my-map` element is 500px from the view. In WordPress, load `view.js` with `wp_enqueue_script_module()`.

For a stylesheet, use this instead of `import()`:

```js
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = new URL('./map.css', import.meta.url);
document.head.append(link);
```

A script that is not a module works the same way, with a `<script>` element and `src`.

One limit: `view.js` only watches elements that are in the page when it runs. For elements added later, use the [`lazybeforeunveil` event](../../README.md#js-api---events) of lazysizes. Add it before lazysizes loads.

### If you stay on 5.3.2

The attributes always work in 5.3.2. If you use this plugin with 5.3.2 but not these attributes, switch them off. This code has to run before lazysizes:

```js
addEventListener('lazybeforeunveil', function(e){
	['data-script', 'data-require', 'data-link'].forEach(function(name){
		// A form field named removeAttribute would replace e.target.removeAttribute.
		Element.prototype.removeAttribute.call(e.target, name);
	});
}, true);
```

If you use ``import``, put the code in its own file and import that file first. Imports run before the rest of a file.
