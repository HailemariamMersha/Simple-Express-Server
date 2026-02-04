(function () {
  // here am waiting for html to load/ I could have used defer in script tag
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  function init() {
    const show = (el) => {
      el.classList.remove("hidden");
      el.classList.add("visible");
    };
    const hide = (el) => {
      el.classList.add("hidden");
      el.classList.remove("visible");
    };
    const txt = (el, s) => { el.textContent = s; };

    // here I am filtering static dom elements from html
    const startDiv = document.querySelector(".start");
    const gameDiv = document.querySelector(".game");
    const resultDiv = document.querySelector(".result");
    const resetWrap = document.querySelector(".reset");
    const resetBtn = document.querySelector(".reset-btn");
    const errorBar = document.querySelector(".error-message");
    const errorBtn = document.querySelector(".error-btn");

    const numInput = document.querySelector("#total-cards");
    const maxInput = document.querySelector("#max-turns");
    const presetInput = document.querySelector("#card-faces");
    const playBtn = document.querySelector(".play-btn");

    // creating dynamic game DOM elements
    // HUD (turn counter + quit)
    const hud = document.createElement("div");
    hud.className = "hud hidden";
    const turnsSpan = document.createElement("span");
    turnsSpan.className = "turns";
    const quitBtn = document.createElement("button");
    quitBtn.className = "quit-btn";
    quitBtn.type = "button";
    quitBtn.textContent = "Quit";
    hud.append(turnsSpan, quitBtn);

    // Board container
    const board = document.createElement("div");
    board.className = "board hidden";

    // Turn message bubble (Match/No Match + OK)
    const turnMsg = document.createElement("div");
    turnMsg.className = "turn-message hidden";
    const msgP = document.createElement("p");
    msgP.className = "msg";
    const okBtn = document.createElement("button");
    okBtn.className = "ok-btn";
    okBtn.type = "button";
    okBtn.textContent = "OK";
    turnMsg.append(msgP, okBtn);

    // Attach to .game
    gameDiv.append(hud, board, turnMsg);

    // initial view
    show(startDiv);
    hide(gameDiv);
    hide(hud);
    hide(board);
    hide(turnMsg);
    hide(resultDiv);
    hide(resetWrap);
    hide(errorBar);

    // state tracking
    let state = {
      deck: [],         // [{id, symbol, matched, el}]
      flipped: [],      // indexes (0..n-1) of flipped this turn
      lock: false,      // prevent extra flips while resolving
      turns: 0,         // completed turns
      maxTurns: 0,
      numCards: 0
    };

    const EMOJI = [
      "🍎","🍌","🍇","🍊","🍓","🍉","🍒","🍍","🥝","🥑","🌽","🥕","🍆","🥦","🍔","🍕","🍟",
      "🍣","🍪","🍩","🍰","🍫","🍿","🧁","🍭","🧀","🍤","🍞","🥨","🥗","🍗","🥩","🍧","🍹","🍵"
    ];

    // helpers
    const inRangeEven = (n, lo, hi) =>
      Number.isInteger(n) && n % 2 === 0 && n >= lo && n <= hi;

    function parseCSV(str) {
      return str.split(",").map(s => s.trim()).filter(Boolean);
    }

    function shuffleInPlace(arr, rng = Math.random) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }

    function computeGridCols(n) {
      const s = Math.floor(Math.sqrt(n));
      for (let c = s; c >= 2; c--) {
        if (n % c === 0) return Math.max(c, n / c);
      }
      return Math.ceil(Math.sqrt(n));
    }

    function setError(msg) {
      errorBar.childNodes[0].nodeValue = msg + " ";
      hide(startDiv);
      show(errorBar);
    }

    // build
    function buildDeck(numCards, preset) {
      if (preset && preset.length === numCards) {
        return preset.map((sym, i) => ({ id: i, symbol: sym, matched: false, el: null }));
      }
      const needPairs = numCards / 2;
      const base = EMOJI.slice(0, needPairs);
      const vals = shuffleInPlace([...base, ...base]);
      return vals.map((sym, i) => ({ id: i, symbol: sym, matched: false, el: null }));
    }

    function renderBoard() {
      board.innerHTML = "";
      const cols = computeGridCols(state.numCards);
      board.style.setProperty('--grid-cols', cols);

      state.deck.forEach((card, idx) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "card";
        el.setAttribute("data-index", String(idx));
        el.setAttribute("aria-label", "Card face down");
        el.textContent = ""; // hidden initially
        el.addEventListener("click", onCardClick);
        card.el = el;
        board.appendChild(el);
      });
    }

    function updateHUD() {
      txt(turnsSpan, `TURN ${state.turns}/${state.maxTurns}`);
    }


    function startGame() {
      const num = parseInt(numInput.value, 10);
      const max = parseInt(maxInput.value, 10);
      const presetStr = (presetInput.value || "").trim();

      // Basic validation (spec)
      if (!inRangeEven(num, 4, 36)) {
        setError("Number of cards must be an even number between 4 and 36.");
        return;
      }
      if (!Number.isInteger(max) || max < num / 2) {
        setError("Max turns must be an integer ≥ (numCards / 2).");
        return;
      }

      let preset = null;
      if (presetStr) {
        const vals = parseCSV(presetStr);
        if (vals.length !== num) {
          setError(`Preset must contain exactly ${num} comma-separated values.`);
          return;
        }
        const counts = new Map();
        for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
        for (const [sym, cnt] of counts) {
          if (cnt !== 2) {
            setError(`Symbol "${sym}" does not occur exactly twice.`);
            return;
          }
        }
        preset = vals;
      }

      // Initialize state
      state = { deck: [], flipped: [], lock: false, turns: 0, maxTurns: max, numCards: num };
      let deck = buildDeck(num, preset);
    
      shuffleInPlace(deck);
      state.deck = deck;

      // Show game
      hide(startDiv);
      hide(errorBar);
      hide(resultDiv);
      hide(resetWrap);

      show(gameDiv);
      show(hud);
      show(board);
      hide(turnMsg);

      renderBoard();
      updateHUD();
    }

    function quitToStart() {
      // clear game DOM & state
      board.innerHTML = "";
      hide(gameDiv);
      hide(hud);
      hide(board);
      hide(turnMsg);
      hide(resultDiv);
      hide(resetWrap);
      show(startDiv);
      state = { deck: [], flipped: [], lock: false, turns: 0, maxTurns: 0, numCards: 0 };
    }

    function resetAll() {
      quitToStart();
    }

  
    function onCardClick(e) {
      if (state.lock) return;
      const idx = parseInt(e.currentTarget.getAttribute("data-index"), 10);
      const card = state.deck[idx];
      if (card.matched) return;
      if (state.flipped.includes(idx)) return;
      if (state.flipped.length === 2) return;

      flipUp(idx);

      if (state.flipped.length === 2) {
        state.lock = true;
        const [i1, i2] = state.flipped;
        const c1 = state.deck[i1];
        const c2 = state.deck[i2];
        const isMatch = c1.symbol === c2.symbol;
        state.turns += 1;
        updateHUD();
        txt(msgP, isMatch ? "Match" : "No Match");
        show(turnMsg);

        okBtn.onclick = () => {
          //state.turns += 1;
          if (isMatch) {
            c1.matched = true; c2.matched = true;
            c1.el.classList.add("matched");
            c2.el.classList.add("matched");
          } else {
            flipDown(i1);
            flipDown(i2);
          }
          state.flipped = [];
          state.lock = false;
          hide(turnMsg);
          updateHUD();
          checkEnd();
        };
      }
    }

    function flipUp(idx) {
      const c = state.deck[idx];
      c.el.classList.add("flipped");
      c.el.textContent = c.symbol;
      c.el.setAttribute("aria-label", `Card showing ${c.symbol}`);
      state.flipped.push(idx);
    }

    function flipDown(idx) {
      const c = state.deck[idx];
      c.el.classList.remove("flipped");
      c.el.textContent = "";
      c.el.setAttribute("aria-label", "Card face down");
    }

    
    function allMatched() {
      return state.deck.every(c => c.matched);
    }

    function checkEnd() {
      if (allMatched() || state.turns >= state.maxTurns) endGame();
    }

    function endGame() {
      const won = allMatched();
      const summary = `Turns: ${state.turns}/${state.maxTurns}`;
    
      let prevScore = null;
      try {
        prevScore = localStorage.getItem("memorEmojiLastScore");
        localStorage.setItem("memorEmojiLastScore", summary);
      } catch (_e) {_e};

      hide(gameDiv);
      hide(hud);
      hide(board);
      hide(turnMsg);

      resultDiv.innerHTML = "";
      const h2 = document.createElement("h2");
      txt(h2, won ? "🎉 You Win!" : "💀 Game Over");
      const p = document.createElement("p");
      txt(p, summary);
      resultDiv.append(h2, p);

      if (prevScore && prevScore.trim() !== "") {
        const prevP = document.createElement("p");
        prevP.className = "previous";
        txt(prevP, `Previous score ${prevScore}`);
        resultDiv.appendChild(prevP);
      }

      show(resultDiv);
      show(resetWrap);
    }
    playBtn.addEventListener("click", startGame);
    quitBtn.addEventListener("click", quitToStart);
    resetBtn.addEventListener("click", resetAll);
    errorBtn.addEventListener("click", () => {
      hide(errorBar);
      show(startDiv);
    });
  }
})();
