(function(){var q=new URLSearchParams(location.search),d=document.documentElement;
if(q.get('theme')==='dark')d.setAttribute('data-theme','dark');
document.addEventListener('click',function(e){var b=e.target.closest('[data-toggle-theme]');if(!b)return;
var dk=d.getAttribute('data-theme')==='dark';if(dk)d.removeAttribute('data-theme');else d.setAttribute('data-theme','dark');
document.querySelectorAll('a[data-keep]').forEach(function(a){a.href=a.getAttribute('href').split('?')[0]+(dk?'':'?theme=dark');});});
if(q.get('theme')==='dark')document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('a[data-keep]').forEach(function(a){a.href+= '?theme=dark';});});
})();
