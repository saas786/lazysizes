// Never runs. `npm test` compiles it to check that the calls and events in the
// README work in a strict TypeScript project.
import lazySizes from '../lazysizes';

lazySizes.cfg.lazyClass = 'lazy';
lazySizes.init();
lazySizes.loader.checkElems();
window.addEventListener('resize', lazySizes.loader.checkElems);
lazySizes.loader.unveil(document.images[0]);
lazySizes.autoSizer.checkElems();

document.addEventListener('lazybeforeunveil', function(e){
	var bg = e.target.getAttribute('data-bg');
	if(bg){
		e.target.style.backgroundImage = 'url(' + bg + ')';
	}
});
document.addEventListener('lazybeforesizes', function(e){
	e.detail.width = e.target.parentElement!.offsetWidth || e.detail.width;
});
document.addEventListener('lazyloaded', function(e){
	e.target.classList.add(e.detail.instance.cfg.loadedClass);
});

// Servers and old browsers get an object with only init, cfg and noSupport.
export const supported: boolean = !lazySizes.noSupport;
