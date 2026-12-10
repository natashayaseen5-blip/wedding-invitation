/* Background music: plays ./song.mp3 if present, otherwise a soft synthesized music-box melody. */
(function () {
  if (window.IN_LAYER) return; // the main page underneath is already playing
  var KEY = "wmusic";
  var want = null;
  try { want = sessionStorage.getItem(KEY); } catch (e) {}
  var playing = false, audio = null, useSynth = false, ctx = null, master = null, timer = null, step = 0;

  var css = document.createElement("style");
  css.textContent =
    "#mbtn{position:fixed;right:16px;bottom:16px;z-index:2147483000;width:46px;height:46px;border-radius:50%;border:1px solid rgba(105,91,61,.45);background:rgba(250,244,238,.88);color:#695b3d;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(0,0,0,.15);padding:0}" +
    "#mbtn svg{width:20px;height:20px;fill:currentColor}#mbtn .off{display:none}#mbtn.mute .on{display:none}#mbtn.mute .off{display:block}";
  document.head.appendChild(css);
  var b = document.createElement("button");
  b.id = "mbtn"; b.type = "button"; b.className = "mute"; b.setAttribute("aria-label", "Play or pause music");
  b.innerHTML = '<svg class="on" viewBox="0 0 24 24"><path d="M9 3v11.2A3.5 3.5 0 1 0 11 17V8h6V3z"/></svg>' +
    '<svg class="off" viewBox="0 0 24 24"><path d="M3 3.5 21 20.5l-1.4 1.4-4-3.8A3.5 3.5 0 1 1 11 14.2V9.8L1.6 4.9zM13 3h5v5h-5z" opacity=".0"/><path d="M9 3v7.2l8 7.5V8h-6V3zM4.3 4.3 3 5.7l6 5.6V17a3.5 3.5 0 1 0 2 3.2v-4.4l8.3 7.8 1.4-1.4z"/></svg>';
  document.body.appendChild(b);

  function setUI() { b.classList.toggle("mute", !playing); }
  function save() { try { sessionStorage.setItem(KEY, playing ? "on" : "off"); } catch (e) {} }

  // ---- synth fallback: soft piano-style arrangement of the public-domain Canon in D chord cycle ----
  function hz(n){var m=/^([A-G])(#?)(\d)$/.exec(n),b={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]]+(m[2]?1:0)+12*(+m[3]+1);return 440*Math.pow(2,(b-69)/12)}
  // each chord = 4 eighth notes: [bass, arpeggio x4 pattern notes]
  var C=[["D3","D4","F#4","A4"],["A2","C#4","E4","A4"],["B2","D4","F#4","B4"],["F#2","C#4","F#4","A4"],["G2","B3","D4","G4"],["D3","D4","F#4","A4"],["G2","B3","D4","G4"],["A2","C#4","E4","A4"]];
  // melody: cycle 1 = slow half-bar notes, cycle 2 = flowing eighths, cycle 3 = high singing line
  var M1=[["F#5","E5"],["D5","C#5"],["B4","A4"],["B4","C#5"],["D5","B4"],["A4","B4"],["D5","C#5"],["B4","E5"]];
  var M2=[["F#5","D5","E5","C#5"],["D5","A4","B4","C#5"],["B4","D5","F#5","A5"],["A5","C#5","F#5","E5"],["D5","B4","G5","B4"],["F#5","A5","F#5","D5"],["B4","D5","G5","F#5"],["E5","A5","C#6","E5"]];
  var M3=[["A5","F#5","A5","D6"],["C#6","A5","E5","C#6"],["D6","B5","F#5","D6"],["C#6","A5","F#5","A5"],["B5","G5","B5","D6"],["A5","F#5","D5","F#5"],["G5","B5","D6","B5"],["A5","C#6","E6","A5"]];
  function tone(f,t,dur,vol,type){
    var o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
    o.type=type||"triangle";o.frequency.value=f;o2.type="sine";o2.frequency.value=f*2;
    var g2=ctx.createGain();g2.gain.value=.25;
    lp.type="lowpass";lp.frequency.value=Math.min(6000,f*7);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.012);
    g.gain.exponentialRampToValueAtTime(vol*.35,t+0.25);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g);o2.connect(g2);g2.connect(g);g.connect(lp);lp.connect(master);
    o.start(t);o2.start(t);o.stop(t+dur+.05);o2.stop(t+dur+.05);
  }
  function startSynth(){
    if(!ctx){
      var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      ctx=new AC();master=ctx.createGain();master.gain.value=.55;
      var d=ctx.createDelay(1),d2=ctx.createDelay(1);d.delayTime.value=.29;d2.delayTime.value=.47;
      var fb=ctx.createGain();fb.gain.value=.38;var wet=ctx.createGain();wet.gain.value=.42;
      master.connect(ctx.destination);master.connect(d);master.connect(d2);d.connect(fb);fb.connect(d);d.connect(wet);d2.connect(wet);wet.connect(ctx.destination);
    }
    if(ctx.resume)ctx.resume();
    var eighth=60/58/2;
    function tick(){
      var t=ctx.currentTime+.05,ci=Math.floor(step/4)%8,i=step%4,cyc=Math.floor(step/32)%4,ch=C[ci];
      if(i===0)tone(hz(ch[0]),t,2.2,.2,"triangle");
      tone(hz(ch[1+[0,1,2,1][i]]),t,1.3,.075,"triangle");
      if(cyc===0){if(i===0||i===2)tone(hz(M1[ci][i/2]),t,1.6,.11,"sine")}
      else if(cyc===1)tone(hz(M2[ci][i]),t,1.0,.1,"sine");
      else if(cyc===2)tone(hz(M3[ci][i]),t,1.0,.09,"sine");
      else{if(i===0||i===2)tone(hz(M1[ci][i/2]),t,1.6,.11,"sine")}
      step++;
    }
    tick();timer=setInterval(tick,eighth*1000);
  }
  function stopSynth(){clearInterval(timer);timer=null;if(ctx&&ctx.suspend)ctx.suspend()}

  // ---- control ----
  function play() {
    playing = true; setUI(); save();
    if (useSynth) { if (!timer) startSynth(); return; }
    if (!audio) {
      audio = new Audio("song.mp3"); audio.loop = true; audio.volume = 0.6; audio.preload = "auto";
      try { var t0 = parseFloat(sessionStorage.getItem("wmusic_t") || "0"); if (t0 > 0) audio.addEventListener("loadedmetadata", function () { try { audio.currentTime = t0 % (audio.duration || 1e9); } catch (e) {} }, { once: true }); } catch (e) {}
      audio.addEventListener("error", function () { audio = null; useSynth = true; if (playing) startSynth(); });
    }
    var p = audio.play(); if (p && p.then) p.then(function () { if (typeof done === "function") done(); }, function () { if (!useSynth) { playing = false; setUI(); } });
  }
  function pause() {
    playing = false; want = "off"; setUI(); save();
    if (audio) audio.pause();
    if (useSynth) stopSynth();
  }
  b.addEventListener("click", function (e) { e.stopPropagation(); playing ? pause() : play(); });

  addEventListener("pagehide", function () { try { if (audio) sessionStorage.setItem("wmusic_t", String(audio.currentTime || 0)); } catch (e) {} });
  // continue straight away if the guest already had music on (other page); if the browser blocks it, the first tap starts it
  // try to start as soon as the page opens (allowed by some browsers), unless the guest turned it off
  if (want !== "off") play();
  // browsers that block sound until the guest interacts: start on the very first touch, click or key press anywhere
  var EV = ["pointerdown", "pointerup", "touchend", "click", "keydown"];
  function first(e) {
    if (e && e.target && e.target.closest && e.target.closest("#mbtn")) return; // the music button handles itself
    if (want === "off" || playing) { if (playing) done(); return; }
    play();
  }
  function done() { EV.forEach(function (t) { document.removeEventListener(t, first, true); }); }
  EV.forEach(function (t) { document.addEventListener(t, first, true); });
  // pause when the tab is hidden
  document.addEventListener("visibilitychange", function () {
    if (!playing) return;
    if (document.hidden) { if (audio) audio.pause(); if (useSynth) stopSynth(); }
    else { if (audio) audio.play().catch(function () {}); if (useSynth) startSynth(); }
  });
})();
