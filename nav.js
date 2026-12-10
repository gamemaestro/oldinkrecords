// Mobile menu: the main nav collapses behind a Menu button on phones.
(function(){var b=document.querySelector('.menu-btn'),n=document.getElementById('mainnav');if(!b||!n)return;
b.addEventListener('click',function(){var o=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',String(!o));n.classList.toggle('open',!o);});})();
// Dropdowns: click or tap to open, Escape or outside click to close.
(function(){var dds=[].slice.call(document.querySelectorAll('.dd'));
function close(except){dds.forEach(function(d){if(d!==except){d.classList.remove('open');d.querySelector('.dd-btn').setAttribute('aria-expanded','false');}});}
dds.forEach(function(d){var b=d.querySelector('.dd-btn');b.addEventListener('click',function(e){e.stopPropagation();var o=!d.classList.contains('open');close(d);d.classList.toggle('open',o);b.setAttribute('aria-expanded',String(o));});});
document.addEventListener('click',function(){close();});document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});})();
