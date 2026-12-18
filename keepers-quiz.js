// The Keeper's Style quiz (free). Runs in the browser; answers are not stored or sent.
// Only the optional email signup at the end is sent, to Old Ink Records' own list (same as signup.js).
(function () {
  var Q = [
    ["After a great day, how do you want to remember it?", ["Write it down", "Tell someone, or record a voice note", "Take photos or review old ones", "Cross it off on a calendar or planner, or mark it in a tracker"]],
    ["The notes app on your phone is mostly full of", ["Random thoughts and writings", "Voice memos and videos", "Screenshots and photos", "Lists, recipes and to-dos"]],
    ["You want to remember how to make a family recipe. You", ["Write out the steps", "Ask someone to walk you through it, or film them", "Picture how it looks at each stage", "Make a numbered checklist with amounts"]],
    ["In school, your notes looked like", ["Full sentences", "Not much. You remembered what you heard", "Arrows, doodles and color", "Outlines and bullet points"]],
    ["You\u2019re lost in a new city. You\u2019d rather have", ["Written directions", "Someone on the phone talking you through it", "A map", "A list of turns and distances"]],
    ["After a hard week, what helps you make sense of it?", ["Writing it out", "Talking it through", "Replaying alternate endings and scenarios in your head", "Cleaning up and getting organized"]],
    ["In an emergency evacuation from your home, what do you grab first?", ["Letters and journals", "Computers, hard drives and other digital records", "Photos and art", "Important documents"]],
    ["Which line sounds most like you?", ["\u201cLet me write that down.\u201d", "\u201cLet me tell you what happened.\u201d", "\u201cYou have to see this.\u201d", "\u201cLet me check the numbers.\u201d"]]
  ];
  var S = [
    { l: "A", name: "The Scribe", one: "You think in words.", how: "Short written entries suit you best. A few honest sentences a day will build a record you can read back for years.", start: "the Daily Page, the Personal Log and the Keeper\u2019s Journal." },
    { l: "B", name: "The Herald", one: "You think out loud.", how: "Your record lives in your voice. Record a two-minute voice memo or video at the end of the day, then log it so you can find it later.", start: "the Voice and Video Log, and the monthly check-in (say it out loud, then jot the headlines)." },
    { l: "C", name: "The Illuminator", one: "You think in pictures.", how: "Photos, sketches and color carry your memory. Choose a few images each month that tell the true story, and caption them.", start: "This Month in Nine Pictures, and the Journal\u2019s photo and map prompts." },
    { l: "D", name: "The Ledger Keeper", one: "You think in lists and numbers.", how: "Checklists, trackers and counts are your language. Small marks made every day add up to a clear pattern.", start: "the Monthly Tracker, Life Admin Records and the Regular Pattern Reviews." }
  ];
  var $ = function (id) { return document.getElementById(id); };
  var answers = [], i = 0, last = null;
  var card = $("qcard"), res = $("result");
  var BUYER = !!document.querySelector(".rnext"); // thank-you page: buyers get a next step, not a buy button

  function render() {
    $("qcount").textContent = "Question " + (i + 1) + " of " + Q.length;
    $("qbar").style.width = (i / Q.length * 100) + "%";
    $("qq").textContent = Q[i][0];
    $("qback").hidden = i === 0;
    var box = $("qopts"); box.innerHTML = "";
    Q[i][1].forEach(function (t, k) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "qopt" + (answers[i] === k ? " on" : "");
      b.innerHTML = "<span class=\"ql\">" + "ABCD"[k] + "</span><span></span>";
      b.lastChild.textContent = t;
      b.addEventListener("click", function () { pick(k); });
      box.appendChild(b);
    });
    card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
  }
  function pick(k) {
    answers[i] = k;
    if (i < Q.length - 1) { i++; setTimeout(render, 160); }
    else { setTimeout(show, 200); }
  }
  function show() {
    var c = [0, 0, 0, 0]; answers.forEach(function (a) { c[a]++; });
    var order = [0, 1, 2, 3].sort(function (a, b) { return c[b] - c[a] || a - b; });
    var top = S[order[0]], second = S[order[1]];
    $("rletter").textContent = top.l; $("rname").textContent = top.name; $("rone").textContent = top.one;
    $("rhow").textContent = top.how;
    $("rblend").textContent = c[order[1]] >= 2 && c[order[1]] > c[order[2]] ? "Your second style is " + second.name + ". " + second.one + " Most people are a blend, so borrow from it too." : "";
    $("rstart").textContent = top.start.charAt(0).toUpperCase() + top.start.slice(1);
    res.setAttribute("data-style", top.l);
    last = { l: top.l, second: (c[order[1]] >= 2 && c[order[1]] > c[order[2]]) ? second.l : "", date: new Date().toISOString().slice(0, 10) };
    try { localStorage.setItem("oir-keepers-quiz", JSON.stringify(last)); } catch (e) {}
    card.hidden = true; res.hidden = false;
    res.classList.remove("swap"); void res.offsetWidth; res.classList.add("swap");
    res.focus({ preventScroll: true });
    res.scrollIntoView({ behavior: "smooth", block: "start" });
    try { history.replaceState(null, "", "#result"); } catch (e) {}
  }
  $("qback").addEventListener("click", function () { if (i > 0) { i--; render(); } });
  $("qretake").addEventListener("click", function () {
    answers = []; i = 0; res.hidden = true; card.hidden = false; render();
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
    card.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  // optional signup, same list and endpoint as signup.js; stays on the page
  var SHEET = "https://script.google.com/macros/s/AKfycbz01nViowjc9N7eZTjMwOLN-APJ-CNUNJGU0elmTdNUSYshCjPs_N9NF_NjbFGss2E/exec";
  var TOKEN = "ba13c2f44403906047db03d48bbf3b407770d520ba666f2e";
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  $("qsignup").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, msg = $("qmsg"), btn = f.querySelector("button");
    if (f.website.value.trim() !== "") return;
    var email = (f.email.value || "").trim().toLowerCase();
    if (!EMAIL.test(email)) { msg.textContent = "That email address doesn\u2019t look right. Try again?"; return; }
    btn.disabled = true; btn.textContent = "Joining\u2026";
    fetch(SHEET, { method: "POST", mode: "no-cors", body: new URLSearchParams({ token: TOKEN, email: email, source: (BUYER ? "buyer-quiz-" : "quiz-") + (res.getAttribute("data-style") || "x") }) })
      .then(function () { f.hidden = true; msg.innerHTML = "<b>You\u2019re in.</b> Welcome to The Notebook."; })
      .catch(function () { btn.disabled = false; btn.textContent = "Join The Notebook"; msg.textContent = "Something went wrong. Please try again."; });
  });

  // Download a results card (PNG) so the visitor keeps their own record
  function wrap(ctx, text, x, y, maxW, lh) {
    var words = text.split(" "), line = "";
    for (var n = 0; n < words.length; n++) {
      var t = line ? line + " " + words[n] : words[n];
      if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); line = words[n]; y += lh; } else line = t;
    }
    ctx.fillText(line, x, y); return y + lh;
  }
  $("qsave").addEventListener("click", function () {
    if (!last) return;
    var st = S["ABCD".indexOf(last.l)], W = 1080, H = 1350;
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var x = cv.getContext("2d");
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#eef6f2");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = "rgba(120,96,60,.12)"; x.lineWidth = 2;
    for (var y = 60; y < H; y += 54) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    x.fillStyle = "#8a6a32"; x.font = "500 26px 'IBM Plex Mono', monospace";
    x.fillText("MY KEEPER\u2019S STYLE  \u00b7  " + last.date, 90, 140);
    var COL = { A: ["#C9DDF0", "#3E6A96"], B: ["#F2C6BE", "#A84B3F"], C: ["#F5E3A6", "#8C6A12"], D: ["#C8E2C4", "#3F7A4A"] }[last.l];
    x.fillStyle = COL[0]; x.beginPath(); if (x.roundRect) x.roundRect(90, 190, 160, 160, 40); else x.rect(90, 190, 160, 160); x.fill();
    x.fillStyle = COL[1]; x.font = "600 96px Cinzel, serif"; x.textAlign = "center"; x.fillText(st.l, 170, 305); x.textAlign = "left";
    x.fillStyle = "#1d1913"; x.font = "600 64px Cinzel, serif"; x.fillText(st.name, 290, 270);
    x.fillStyle = "#5d5142"; x.font = "italic 36px Newsreader, Georgia, serif"; x.fillText(st.one, 292, 325);
    x.fillStyle = "#1d1913"; x.font = "38px Newsreader, Georgia, serif";
    var yy = wrap(x, st.how, 90, 460, 900, 56);
    if (last.second) { var s2 = S["ABCD".indexOf(last.second)]; x.fillStyle = "#5d5142"; x.font = "32px Newsreader, Georgia, serif"; yy = wrap(x, "Second style: " + s2.name + ". " + s2.one, 90, yy + 20, 900, 48); }
    x.fillStyle = "#00875A"; x.font = "500 26px 'IBM Plex Mono', monospace"; x.fillText("IN THE KEEPER\u2019S KIT, START WITH", 90, yy + 60);
    x.fillStyle = "#1d1913"; x.font = "34px Newsreader, Georgia, serif";
    wrap(x, st.start.charAt(0).toUpperCase() + st.start.slice(1), 90, yy + 115, 900, 50);
    x.fillStyle = "#8a6a32"; x.font = "600 30px Cinzel, serif"; x.fillText("OLD INK RECORDS", 90, H - 110);
    x.fillStyle = "#5d5142"; x.font = "500 24px 'IBM Plex Mono', monospace"; x.fillText("OLDINKRECORDS.COM/KEEPERS-QUIZ", 90, H - 70);
    cv.toBlob(function (b) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(b);
      a.download = "my-record-keeping-style-" + st.name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") + ".png";
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }, "image/png");
  });

  render();
})();
