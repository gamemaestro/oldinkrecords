/* The Art of Record Keeping show page: stars that fade in and out as you scroll, plus the trailer player. */
(function(){
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- starfield ----
  var cv = document.querySelector("canvas.starfield");
  if (cv && cv.getContext) {
    var ctx = cv.getContext("2d"), stars = [], W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), raf = 0;
    var seed = 7; function rnd(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function build(){
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed = 7; stars = [];
      var n = Math.round(Math.min(260, W * H / 5200));
      for (var i = 0; i < n; i++) stars.push({ x: rnd() * W, y: rnd() * H * 1.6, r: rnd() < .9 ? .5 + rnd() * .8 : 1.2 + rnd() * .8, p: rnd() * 6.283, s: .6 + rnd() * 1.4, d: .15 + rnd() * .35, warm: rnd() < .18 });
      draw();
    }
    function draw(){
      raf = 0;
      var y0 = window.scrollY || 0;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var y = ((st.y - y0 * st.d) % (H * 1.6) + H * 1.6) % (H * 1.6) - H * .3;
        if (y < -4 || y > H + 4) continue;
        var a = reduce ? .55 : .12 + .88 * Math.pow(Math.abs(Math.sin(st.p + y0 / (260 * st.s))), 1.6);
        ctx.globalAlpha = a;
        ctx.fillStyle = st.warm ? "#f3dcae" : "#eef2ff";
        ctx.beginPath(); ctx.arc(st.x, y, st.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    build();
    window.addEventListener("resize", function(){ build(); });
    if (!reduce) window.addEventListener("scroll", function(){ if (!raf) raf = requestAnimationFrame(draw); }, { passive: true });
  }

  // ---- background trailer: paused for reduced motion ----
  var bg = document.querySelector(".trailer-bleed video.bg");
  if (bg && reduce) { try { bg.removeAttribute("autoplay"); bg.pause(); } catch (e) {} }

  // ---- full trailer in a dialog ----
  var link = document.querySelector("[data-trailer]"), dlg = document.querySelector("dialog.trailer-modal");
  if (link && dlg && typeof dlg.showModal === "function") {
    var frame = dlg.querySelector(".frame");
    var close = function(){ dlg.close(); };
    link.addEventListener("click", function(e){
      e.preventDefault();
      frame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + link.getAttribute("data-trailer") + '?autoplay=1&rel=0" title="The Art of Record Keeping: Official Trailer" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
      dlg.showModal();
      if (bg) { try { bg.pause(); } catch (e) {} }
    });
    dlg.querySelector(".close").addEventListener("click", close);
    dlg.addEventListener("click", function(e){ if (e.target === dlg) close(); });
    dlg.addEventListener("close", function(){ frame.innerHTML = ""; if (bg && !reduce) { try { bg.play(); } catch (e) {} } });
  }
})();
