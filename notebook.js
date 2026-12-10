/* The Notebook: title types itself, paragraphs settle in, pages turn between notes. Text is in the HTML for readers and search. */
(function(){
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var page = document.querySelector(".nbk .page");
  if(!page) return;
  var turned = null;
  try{ turned = sessionStorage.getItem("nb-turn"); sessionStorage.removeItem("nb-turn"); }catch(e){}

  if(!reduce){
    document.documentElement.classList.add("js-anim");
    if(turned === "fwd") page.classList.add("turn-in");
    if(turned === "back") page.classList.add("turn-back-in");

    // typewriter title
    var h = page.querySelector("h1[data-type]");
    var reveals = [].slice.call(page.querySelectorAll(".reveal"));
    var showRest = function(){
      reveals.forEach(function(el,i){ setTimeout(function(){ el.classList.add("in"); }, 120 + i*140); });
    };
    if(h){
      var full = h.textContent; h.setAttribute("aria-label", full);
      h.textContent = "";
      var txt = document.createElement("span"); txt.setAttribute("aria-hidden","true");
      var caret = document.createElement("span"); caret.className = "caret"; caret.setAttribute("aria-hidden","true");
      h.appendChild(txt); h.appendChild(caret);
      var i = 0, speed = Math.max(12, Math.min(22, 700/full.length));
      var tick = function(){
        i++; txt.textContent = full.slice(0,i);
        if(i < full.length){ setTimeout(tick, speed + Math.random()*8); }
        else { setTimeout(function(){ caret.remove(); }, 1400); showRest(); }
      };
      setTimeout(tick, turned ? 650 : 250);
    } else showRest();

    // artist mode: bubbles and silver sparkles
    var stage = document.querySelector('.nbk[data-mode="artist"]');
    if(stage){
      var c = document.createElement("canvas"); c.className = "fx"; stage.insertBefore(c, stage.firstChild);
      var ctx = c.getContext("2d"), parts = [], dpr = Math.min(2, window.devicePixelRatio||1);
      var size = function(){ c.width = stage.clientWidth*dpr; c.height = stage.clientHeight*dpr; };
      size(); window.addEventListener("resize", size);
      for(var k=0;k<46;k++) parts.push({x:Math.random(),y:Math.random(),r:Math.random(),s:Math.random(),bub:k%3===0});
      var draw = function(t){
        ctx.clearRect(0,0,c.width,c.height);
        parts.forEach(function(p){
          var x = p.x*c.width, y = ((p.y - t*0.00002*(0.4+p.s)) % 1 + 1) % 1 * c.height;
          if(p.bub){
            var r = (6+p.r*18)*dpr; ctx.beginPath(); ctx.arc(x + Math.sin(t*0.0007+p.s*9)*8*dpr, y, r, 0, 6.283);
            ctx.strokeStyle = "rgba(120,200,220,.35)"; ctx.lineWidth = dpr; ctx.stroke();
            ctx.beginPath(); ctx.arc(x - r*.35 + Math.sin(t*0.0007+p.s*9)*8*dpr, y - r*.35, r*.18, 0, 6.283); ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fill();
          } else {
            var a = .35 + .65*Math.abs(Math.sin(t*0.002*(0.5+p.s) + p.r*9)), sz = (1+p.r*2.2)*dpr;
            ctx.fillStyle = "rgba(190,200,215,"+a+")";
            ctx.beginPath(); ctx.moveTo(x, y-sz*3); ctx.lineTo(x+sz*.6,y); ctx.lineTo(x,y+sz*3); ctx.lineTo(x-sz*.6,y); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(x-sz*3,y); ctx.lineTo(x,y+sz*.6); ctx.lineTo(x+sz*3,y); ctx.lineTo(x,y-sz*.6); ctx.closePath(); ctx.fill();
          }
        });
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    }
  }

  // page turn between notes
  [].forEach.call(document.querySelectorAll(".nbk .pager a, .nbk a[data-turn]"), function(a){
    a.addEventListener("click", function(e){
      if(reduce || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      var dir = a.classList.contains("prev") ? "back" : "fwd";
      try{ sessionStorage.setItem("nb-turn", dir); }catch(err){}
      page.classList.remove("turn-in","turn-back-in");
      page.classList.add(dir === "back" ? "turn-back-out" : "turn-out");
      setTimeout(function(){ location.href = a.href; }, 560);
    });
  });
})();
/* Paper notes: snap every block onto the 36px ruled lines, and size images to whole lines. */
(function(){
  var nbk=document.querySelector('.nbk[data-mode="keeper"]'); if(!nbk) return;
  var L=36, page=nbk.querySelector('.page');
  var blocks=function(){var out=[];[].forEach.call(page.children,function(el){ if(el.classList.contains('body')) [].forEach.call(el.children,function(c){out.push(c)}); else if(el.tagName!=='A'||true) out.push(el); });return out;};
  function snap(){
    var list=blocks();
    list.forEach(function(el){el.style.marginTop='';el.style.paddingBottom='';});
    list.forEach(function(el){
      if(el.tagName==='FIGURE'){var h=el.getBoundingClientRect().height; var extra=(L-(h%L))%L; el.style.paddingBottom=extra+'px';}
      var top=el.getBoundingClientRect().top-nbk.getBoundingClientRect().top;
      var cs=getComputedStyle(el), d=(L-(Math.round(top)%L))%L;
      if(d) el.style.marginTop=(parseFloat(cs.marginTop)+d)+'px';
    });
  }
  var run=function(){requestAnimationFrame(snap)};
  (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(run);
  window.addEventListener("load",run); setTimeout(run,2500); var t; window.addEventListener('resize',function(){clearTimeout(t);t=setTimeout(run,150)});
  [].forEach.call(page.querySelectorAll('img'),function(i){if(!i.complete)i.addEventListener('load',run)});
})();
