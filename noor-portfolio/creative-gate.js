// password screen for the creative pages. Every creative page starts with <html class="locked">; creative.css hides it until this takes the class off.
// The password isn't written here, only a scrambled copy (PBKDF2) to compare with. One correct entry opens all creative pages until the tab is closed.
// This keeps casual visitors out. It isn't real security: the pages and pictures are still public files.
(function () {
  const SALT = 'e7c98f44a8117aff2061b700415f22ba', KEY = '17844e0c6f8d242fb291094a950b3cee335d156fbcb567c5bb55096c59acae5a', ROUNDS = 300000, STORE = 'noor-creative';
  const html = document.documentElement;
  let pass = null;
  try { pass = sessionStorage.getItem(STORE); } catch (e) {}
  if (pass === KEY) { html.classList.remove('locked'); return; }

  async function scramble(text) {
    const salt = Uint8Array.from(SALT.match(/../g), h => parseInt(h, 16));
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(text), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, k, 256);
    return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const gate = document.createElement('main');
    gate.className = 'gate';
    gate.innerHTML = `
      <form class="win" aria-labelledby="gate-title">
        <div class="win-bar"><h1 id="gate-title">CREATIVE PORTFOLIO</h1></div>
        <div class="gate-in">
          <label for="gate-word">password</label>
          <div class="gate-row"><input id="gate-word" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" required aria-describedby="gate-note"><button type="submit">enter</button></div>
          <p id="gate-note" role="status"></p>
          <a href="index.html">back to main portfolio</a>
        </div>
      </form>
      <img src="media/creative-noor-khan.webp" width="3000" height="622" alt="">`;
    document.body.prepend(gate);
    const form = gate.querySelector('form'), word = gate.querySelector('input'), note = gate.querySelector('#gate-note'), go = gate.querySelector('button');
    if (matchMedia('(hover: hover)').matches) word.focus();
    word.addEventListener('input', () => { note.textContent = ''; });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (go.disabled) return;
      go.disabled = true; note.textContent = '';
      try {
        if (await scramble(word.value.trim()) === KEY) {
          sessionStorage.setItem(STORE, KEY);
          location.reload(); // start the page fresh, so its effects measure a visible page
          return;
        }
        note.textContent = "that's not it. check the capitals and try again.";
        word.select();
      } catch (err) { note.textContent = "this browser can't open the page. try another one."; }
      go.disabled = false;
    });
  });
})();
