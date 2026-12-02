// games/cyber.js — "Login Breaker" (Intro to Cybersecurity, in the EB).
// Learn how a website is put together, then break into a pretend login with SQL injection,
// then see how a "parameterized query" stops the same trick.
// EVERYTHING HERE IS A SIMULATION: there is no real database and nothing leaves this page.
window.CQ = window.CQ || {};

(function (CQ) {
  const cyber = (CQ.cyber = {});

  // The pretend "users" table. admin is first, so tricks that match every row log in as admin.
  cyber.USERS = [
    { username: 'admin', password: 'Y-Mountain-2026!' },
    { username: 'cosmo', password: 'GoCougs' }
  ];

  cyber.ETHICS = 'Only test systems you own or have permission to test.';

  // The SQL the server builds. The vulnerable version pastes your text straight in.
  cyber.buildQuery = function (user, pass, mode) {
    if (mode === 'patched') return 'SELECT * FROM users WHERE username = ? AND password = ?;';
    return "SELECT * FROM users WHERE username = '" + user + "' AND password = '" + pass + "';";
  };

  // --- A tiny SQL "WHERE clause" reader, just big enough for this game. ---

  // Split the text after WHERE into tokens. Returns an array, or null for a syntax error.
  function tokenize(text) {
    const tokens = [];
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (text.slice(i, i + 2) === '--' || ch === '#' || ch === ';') break; // comment or end
      if (ch === "'") {
        const end = text.indexOf("'", i + 1);
        if (end === -1) return null; // unterminated string
        tokens.push({ t: 'str', v: text.slice(i + 1, end) });
        i = end + 1; continue;
      }
      if (ch === '=') { tokens.push({ t: 'eq' }); i++; continue; }
      const num = /^\d+/.exec(text.slice(i));
      if (num) { tokens.push({ t: 'num', v: Number(num[0]) }); i += num[0].length; continue; }
      const word = /^[A-Za-z_]+/.exec(text.slice(i));
      if (word) {
        const w = word[0].toLowerCase();
        if (w === 'and' || w === 'or') tokens.push({ t: w });
        else if (w === 'username' || w === 'password') tokens.push({ t: 'col', v: w });
        else return null; // a word SQL wouldn't understand here
        i += word[0].length; continue;
      }
      return null; // any other symbol
    }
    return tokens;
  }

  // Parse tokens into a tree. AND binds tighter than OR, just like real SQL.
  //   expr := and (OR and)*      and := cmp (AND cmp)*      cmp := operand = operand
  function parse(tokens) {
    let pos = 0;
    const peek = () => tokens[pos];
    function operand() {
      const tok = tokens[pos++];
      if (!tok || (tok.t !== 'str' && tok.t !== 'num' && tok.t !== 'col')) throw new Error('syntax');
      return tok;
    }
    function cmp() {
      const left = operand();
      if (!peek() || peek().t !== 'eq') throw new Error('syntax');
      pos++;
      return { op: 'eq', left: left, right: operand() };
    }
    function and() {
      let node = cmp();
      while (peek() && peek().t === 'and') { pos++; node = { op: 'and', left: node, right: cmp() }; }
      return node;
    }
    function expr() {
      let node = and();
      while (peek() && peek().t === 'or') { pos++; node = { op: 'or', left: node, right: and() }; }
      return node;
    }
    const tree = expr();
    if (pos !== tokens.length) throw new Error('syntax');
    return tree;
  }

  function value(tok, row) {
    if (tok.t === 'col') return row[tok.v];
    return tok.v;
  }

  function evaluate(node, row) {
    if (node.op === 'or') return evaluate(node.left, row) || evaluate(node.right, row);
    if (node.op === 'and') return evaluate(node.left, row) && evaluate(node.right, row);
    const a = value(node.left, row), b = value(node.right, row);
    if (typeof a === 'number' && typeof b === 'number') return a === b;
    return String(a) === String(b);
  }

  // Try to log in. Returns { success, user } or { success: false, error: 'syntax' }.
  cyber.evaluateLogin = function (user, pass, mode) {
    if (mode === 'patched') {
      // Parameterized: the inputs are only ever compared as plain data.
      const row = cyber.USERS.find((r) => r.username === user && r.password === pass);
      return row ? { success: true, user: row.username } : { success: false };
    }
    const sql = cyber.buildQuery(user, pass, 'vulnerable');
    const where = sql.slice(sql.indexOf('WHERE') + 5);
    const tokens = tokenize(where);
    if (!tokens || !tokens.length) return { success: false, error: 'syntax' };
    let tree;
    try { tree = parse(tokens); } catch (err) { return { success: false, error: 'syntax' }; }
    const row = cyber.USERS.find((r) => evaluate(tree, r));
    return row ? { success: true, user: row.username } : { success: false };
  };

  cyber.scoreFor = function (usedHint) { return usedHint ? 150 : 250; };

  // ---------------------------------------------------------------------------
  // THE GAME SCREENS
  // ---------------------------------------------------------------------------
  CQ.registerGame({
    id: 'cyber',
    title: 'Login Breaker',
    className: 'Intro to Cybersecurity',
    start: function (root, finish) {
      const el = CQ.ui.el;
      let score = 0;

      // Screen 1: how a website works.
      function showIntro() {
        root.innerHTML = '';
        const box = (icon, name, lines) => el('div', { class: 'web-box' },
          el('div', { class: 'web-icon', text: icon }), el('div', { class: 'web-name', text: name }),
          ...lines.map((l) => el('div', { class: 'web-line', text: l })));
        root.appendChild(el('div', { class: 'web-title', text: 'How a website works' }));
        root.appendChild(el('div', { class: 'web-diagram' },
          box('🖥️', 'Browser', ['HTML = structure', 'CSS = style', 'JavaScript = behavior']),
          el('div', { class: 'web-arrow', text: '⇄' }),
          box('⚙️', 'Server', ['Runs the site\'s code', 'Builds SQL queries']),
          el('div', { class: 'web-arrow', text: '⇄' }),
          box('🗄️', 'Database', ['Stores users', 'and passwords'])));
        root.appendChild(el('p', { class: 'web-note', text: 'When you log in, the server pastes what you typed into a SQL query and asks the database "does this user exist?" If the server isn\'t careful, your typing can change the query itself. That\'s called SQL injection.' }));
        const go = el('button', { class: 'btn btn-gold', text: 'Let\'s hack (safely) ▶', onclick: showLevel1 });
        root.appendChild(el('div', { class: 'btn-row' }, go));
        go.focus();
      }

      // Show the query with the player's input highlighted.
      function renderQuery(box, user, pass, mode) {
        box.innerHTML = '';
        if (mode === 'patched') {
          box.appendChild(el('div', {}, 'SELECT * FROM users WHERE username = ', el('b', { class: 'q-ph', text: '?' }),
            ' AND password = ', el('b', { class: 'q-ph', text: '?' }), ';'));
          box.appendChild(el('div', { class: 'q-values' }, 'values sent separately → ',
            el('span', { class: 'q-in', text: JSON.stringify(user) }), ', ', el('span', { class: 'q-in', text: JSON.stringify(pass) })));
          return;
        }
        box.appendChild(el('div', {}, "SELECT * FROM users WHERE username = '", el('span', { class: 'q-in', text: user }),
          "' AND password = '", el('span', { class: 'q-in', text: pass }), "';"));
      }

      function loginForm(mode, onSubmit) {
        const user = el('input', { class: 'login-input', type: 'text', placeholder: 'username', autocomplete: 'off', spellcheck: 'false' });
        const pass = el('input', { class: 'login-input', type: 'text', placeholder: 'password', autocomplete: 'off', spellcheck: 'false' });
        const query = el('div', { class: 'query-box' });
        const update = () => renderQuery(query, user.value, pass.value, mode);
        user.addEventListener('input', update);
        pass.addEventListener('input', update);
        // preventDefault stops this same Enter press from also "clicking" the button we focus next.
        [user, pass].forEach((inp) => inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); onSubmit(user.value, pass.value); }
        }));
        update();
        const btn = el('button', { class: 'btn btn-navy', text: 'Log in', onclick: () => onSubmit(user.value, pass.value) });
        const site = el('div', { class: 'login-site' + (mode === 'patched' ? ' patched' : '') },
          el('div', { class: 'login-brand', text: '🛒 Cosmo\'s Campus Store — Staff Login' + (mode === 'patched' ? ' 🛡️' : '') }),
          el('div', { class: 'login-sim', text: 'practice site · simulation only' }),
          user, pass, btn);
        return { site: site, query: query, user: user, btn: btn };
      }

      // Screen 2: Level 1 — the vulnerable login.
      function showLevel1() {
        root.innerHTML = '';
        let hintsUsed = 0;
        const hints = [
          'What if your username had a quote mark \' in it? It would end the text early — and whatever you type next becomes part of the SQL.',
          'In SQL, -- starts a comment (the rest of the line is ignored). Try the username:  admin\'--'
        ];
        const msg = el('div', { class: 'feedback', style: 'display:none' });
        const hintBtn = el('button', { class: 'btn btn-ghost', text: '💡 Hint (2 left)', onclick: () => {
          if (hintsUsed >= hints.length) return;
          msg.className = 'feedback'; msg.style.display = ''; msg.textContent = '💡 ' + hints[hintsUsed];
          hintsUsed++;
          hintBtn.textContent = hintsUsed < hints.length ? '💡 Hint (' + (hints.length - hintsUsed) + ' left)' : '💡 No hints left';
          hintBtn.disabled = hintsUsed >= hints.length;
        } });

        const form = loginForm('vulnerable', function (u, p) {
          const res = cyber.evaluateLogin(u, p, 'vulnerable');
          msg.style.display = '';
          if (res.error) {
            CQ.audio.play('wrong'); CQ.ui.shake(form.site);
            msg.className = 'feedback bad';
            msg.textContent = '💥 SQL error! Your quote mark broke the query. Attackers love errors like this — it proves your typing goes straight into the SQL.';
          } else if (res.success && res.user === 'admin') {
            CQ.audio.play('correct');
            score += cyber.scoreFor(hintsUsed > 0);
            const how = /--|#/.test(u + p)
              ? 'Your quote closed the username early, and the comment (-- or #) made the database ignore the password check. It only asked: is username = \'admin\'?'
              : 'Your OR made the condition always true, so the database matched every user — and the first one is admin.';
            msg.className = 'feedback good'; msg.innerHTML = '';
            msg.appendChild(el('div', { class: 'fb-title', text: '🔓 You\'re in as admin — without the password!' }));
            msg.appendChild(el('div', { text: how }));
            const next = el('button', { class: 'btn btn-navy', text: 'Level 2: the patch ▶', onclick: showLevel2 });
            msg.appendChild(el('div', { class: 'btn-row' }, next));
            form.btn.disabled = true; hintBtn.disabled = true;
            next.focus();
          } else if (res.success) {
            msg.className = 'feedback';
            msg.textContent = 'You logged in as ' + res.user + ' with a real password — nice, but the goal is the admin account, and you don\'t know its password.';
          } else {
            CQ.audio.play('wrong'); CQ.ui.shake(form.site);
            msg.className = 'feedback bad';
            msg.textContent = 'Login failed. Normal guessing won\'t work — look at the query and think about what a quote mark would do.';
          }
        });

        root.appendChild(el('div', { class: 'level-tag', text: 'Level 1 of 2' }));
        root.appendChild(el('p', { class: 'goal' }, el('b', { text: 'Goal: ' }), 'log in as ', el('code', { text: 'admin' }), ' without knowing the password.'));
        root.appendChild(el('div', { class: 'login-layout' }, form.site,
          el('div', { class: 'query-wrap' }, el('div', { class: 'query-label', text: 'The SQL the server builds (live):' }), form.query)));
        root.appendChild(el('div', { class: 'btn-row' }, hintBtn));
        root.appendChild(msg);
        form.user.focus();
      }

      // Screen 3: Level 2 — the same form, fixed with a parameterized query.
      function showLevel2() {
        root.innerHTML = '';
        const msg = el('div', { class: 'feedback', style: 'display:none' });
        let done = false;
        const form = loginForm('patched', function (u, p) {
          const res = cyber.evaluateLogin(u, p, 'patched');
          msg.style.display = ''; msg.innerHTML = '';
          if (res.success) {
            msg.className = 'feedback';
            msg.appendChild(el('div', { text: 'Logged in as ' + res.user + ' — with the real password, so that\'s allowed. Now try your trick!' }));
            return;
          }
          if (!done) { done = true; score += cyber.scoreFor(false); }
          CQ.audio.play('correct');
          msg.className = 'feedback good';
          msg.appendChild(el('div', { class: 'fb-title', text: '🛡️ Blocked! The trick doesn\'t work anymore.' }));
          msg.appendChild(el('div', { text: 'Parameterized queries treat your input as data, never as code. The database looked for a user literally named ' + JSON.stringify(u) + ' — quotes, dashes and all — and found nobody.' }));
          msg.appendChild(el('div', { class: 'ethics', text: '⚖️ ' + cyber.ETHICS }));
          const fin = el('button', { class: 'btn btn-gold', text: 'Finish ▶', onclick: () => finish({
            score: score, max: 500,
            learned: 'SQL injection happens when user input becomes code — parameterized queries stop it.'
          }) });
          msg.appendChild(el('div', { class: 'btn-row' }, fin));
          fin.focus();
        });
        root.appendChild(el('div', { class: 'level-tag', text: 'Level 2 of 2 · Patched' }));
        root.appendChild(el('p', { class: 'goal' }, el('b', { text: 'The developer fixed it! ' }), 'Try your trick again and watch what happens.'));
        root.appendChild(el('div', { class: 'login-layout' }, form.site,
          el('div', { class: 'query-wrap' }, el('div', { class: 'query-label', text: 'The SQL now uses placeholders:' }), form.query)));
        root.appendChild(msg);
        form.user.focus();
      }

      showIntro();
      return function cleanup() {};
    }
  });
})(window.CQ);
