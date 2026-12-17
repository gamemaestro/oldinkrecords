// Free record keeping style quiz. Runs in the browser; answers are not stored or sent.
// Only the optional email signup at the end is sent, to Old Ink Records' own list (same as signup.js).
(function () {
  var Q = [
    ["After a great day, what do you want to do with it?", ["Write it down", "Tell someone, or record a voice note", "Look back through the photos", "Mark it on a calendar or tracker"]],
    ["The notes app on your phone is mostly full of", ["Paragraphs and thoughts", "Voice memos and videos", "Screenshots and photos", "Lists"]],
    ["You want to remember how to make a family recipe. You", ["Write out the steps", "Ask someone to walk you through it, or film them", "Picture how it looks at each stage", "Make a numbered checklist with amounts"]],
    ["In school, your notes looked like", ["Full sentences", "Not much. You remembered what you heard", "Arrows, doodles and color", "Outlines and bullet points"]],
    ["You\u2019re lost in a new city. You\u2019d rather have", ["Written directions", "Someone on the phone talking you through it", "A map", "A list of turns and distances"]],
    ["After a hard week, what helps you make sense of it?", ["Writing it out", "Talking it through", "Making something, or looking at images", "Getting organized"]],
    ["Everyone is safe. What do you grab from your home first?", ["Letters and journals", "Recordings and videos of the people you love", "Photos and art", "Important documents"]],
    ["Which line sounds most like you?", ["\u201cLet me write that down.\u201d", "\u201cLet me tell you what happened.\u201d", "\u201cYou have to see this.\u201d", "\u201cLet me check the numbers.\u201d"]]
  ];
  var S = [
    { l: "A", name: "The Scribe", one: "You think in words.", how: "Short written entries suit you best. A few honest sentences a day will build a record you can read back for years.", start: "the Daily Page, the Personal Changelog and the Keeper\u2019s Journal." },
    { l: "B", name: "The Herald", one: "You think out loud.", how: "Your record lives in your voice. Record a two-minute voice memo or video at the end of the day, then log it so you can find it later.", start: "the Voice and Video Log, and the monthly check-in (say it out loud, then jot the headlines)." },
    { l: "C", name: "The Illuminator", one: "You think in pictures.", how: "Photos, sketches and color carry your memory. Choose a few images each month that tell the true story, and caption them.", start: "This Month in Nine Pictures, and the Journal\u2019s photo and map prompts." },
    { l: "D", name: "The Ledger Keeper", one: "You think in lists and numbers.", how: "Checklists, trackers and counts are your language. Small marks made every day add up to a clear pattern.", start: "the Monthly Tracker, Life Admin Records and the quarterly pattern review." }
  ];
  var $ = function (id) { return document.getElementById(id); };
  var answers = [], i = 0;
  var card = $("qcard"), res = $("result");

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
  var URL = "https://script.google.com/macros/s/AKfycbz01nViowjc9N7eZTjMwOLN-APJ-CNUNJGU0elmTdNUSYshCjPs_N9NF_NjbFGss2E/exec";
  var TOKEN = "ba13c2f44403906047db03d48bbf3b407770d520ba666f2e";
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  $("qsignup").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, msg = $("qmsg"), btn = f.querySelector("button");
    if (f.website.value.trim() !== "") return;
    var email = (f.email.value || "").trim().toLowerCase();
    if (!EMAIL.test(email)) { msg.textContent = "That email address doesn\u2019t look right. Try again?"; return; }
    btn.disabled = true; btn.textContent = "Joining\u2026";
    fetch(URL, { method: "POST", mode: "no-cors", body: new URLSearchParams({ token: TOKEN, email: email, source: "quiz-" + (res.getAttribute("data-style") || "x") }) })
      .then(function () { f.hidden = true; msg.innerHTML = "<b>You\u2019re in.</b> Welcome to The Notebook."; })
      .catch(function () { btn.disabled = false; btn.textContent = "Join The Notebook"; msg.textContent = "Something went wrong. Please try again."; });
  });

  render();
})();
