
const chat = document.getElementById('chat');
const statusEl = document.getElementById('status');
const mic = document.getElementById('mic');

const API_URL = 'https://aurora-ai.giovanni-pecoraro-81.workers.dev';

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

function addBubble(text, who) {
  const el = document.createElement('div');
  el.className = 'bubble ' + who;
  el.textContent = text;
  chat.appendChild(el);
  chat.scrollTop = chat.scrollHeight;
}

function speak(text) {
  if (!('speechSynthesis' in window)) {
    statusEl.textContent = 'Voce non supportata';
    return;
  }

  speechSynthesis.cancel();

  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'it-IT';
  u.rate = 1;
  u.pitch = 1.02;
  u.onend = () => {
    statusEl.textContent = 'Pronta';
  };

  speechSynthesis.speak(u);
  statusEl.textContent = 'Aurora sta parlando…';
}

async function reply(text) {
  statusEl.textContent = 'Aurora sta elaborando…';

  try {
    const response = await fetch(API_URL + '/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message: text })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        'Errore HTTP ' + response.status +
        ': ' + (data.error || 'Errore sconosciuto')
      );
    }

    const answer =
      data.message || 'Risposta non disponibile.';

    addBubble(answer, 'aurora');
    speak(answer);

  } catch (error) {
    const answer =
      'Problema di collegamento: ' + error.message;

    addBubble(answer, 'aurora');
    statusEl.textContent = 'Errore di connessione';

    console.error('Errore Aurora AI:', error);
  }
}

if (!SpeechRecognition) {
  statusEl.textContent = 'Riconoscimento vocale non disponibile';
  mic.disabled = true;
} else {
  mic.addEventListener('click', () => {
    const rec = new SpeechRecognition();

    rec.lang = 'it-IT';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      statusEl.textContent = 'Ti ascolto…';
    };

    rec.onresult = e => {
      const text = e.results[0][0].transcript;
      addBubble(text, 'user');
      reply(text);
    };

    rec.onerror = e => {
      statusEl.textContent = 'Microfono: ' + e.error;
    };

    rec.onend = () => {
      if (statusEl.textContent === 'Ti ascolto…') {
        statusEl.textContent = 'Pronta';
      }
    };

    try {
      rec.start();
    } catch (e) {
      statusEl.textContent = 'Riprova tra un momento';
    }
  });
}

document.getElementById('stop').onclick = () => {
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
  }

  statusEl.textContent = 'Pronta';
};

document.getElementById('clear').onclick = () => {
  chat.innerHTML = '';

  addBubble(
    'Conversazione cancellata. Da dove ripartiamo?',
    'aurora'
  );
};

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => {
      console.error('Errore Service Worker:', error);
    });
  });
}
