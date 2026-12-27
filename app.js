
const chat = document.getElementById('chat');
const statusEl = document.getElementById('status');
const mic = document.getElementById('mic');
const stop = document.getElementById('stop');
const clear = document.getElementById('clear');

const API_URL = 'https://aurora-ai.giovanni-pecoraro-81.workers.dev';

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;
let listening = false;
let speaking = false;
let processing = false;

function addBubble(text, who) {
  const el = document.createElement('div');
  el.className = 'bubble ' + who;
  el.textContent = text;
  chat.appendChild(el);
  chat.scrollTop = chat.scrollHeight;
}

function getItalianVoice() {
  if (!('speechSynthesis' in window)) return null;

  const voices = speechSynthesis.getVoices();

  const italian = voices.filter(voice =>
    voice.lang.toLowerCase().startsWith('it')
  );

  if (!italian.length) return null;

  const preferred = italian.find(voice =>
    /google italiano|it-it.*female|female.*it-it/i.test(voice.name)
  );

  return preferred || italian.find(voice =>
    voice.lang.toLowerCase() === 'it-it'
  ) || italian[0];
}

function speak(text) {
  if (!('speechSynthesis' in window)) {
    statusEl.textContent = 'Voce non supportata';
    return;
  }

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const voice = getItalianVoice();

  utterance.lang = 'it-IT';

  if (voice) {
    utterance.voice = voice;
  }

  utterance.rate = 0.92;
  utterance.pitch = 1.0;
  utterance.volume = 1;

  utterance.onstart = () => {
    speaking = true;
    statusEl.textContent = 'Aurora sta parlando…';
  };

  utterance.onend = () => {
    speaking = false;

    if (!listening && !processing) {
      statusEl.textContent = 'Pronta';
    }
  };

  utterance.onerror = () => {
    speaking = false;

    if (!listening && !processing) {
      statusEl.textContent = 'Pronta';
    }
  };

  speechSynthesis.speak(utterance);
}

async function reply(text) {
  processing = true;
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
      data.reply ||
      data.message ||
      'Risposta non disponibile.';

    addBubble(answer, 'aurora');

    processing = false;
    speak(answer);

  } catch (error) {
    processing = false;

    const answer =
      'Problema di collegamento: ' + error.message;

    addBubble(answer, 'aurora');
    statusEl.textContent = 'Errore di connessione';

    console.error('Errore Aurora AI:', error);
  }
}

function stopListening() {
  if (recognition && listening) {
    recognition.stop();
  }
}

function startListening() {
  if (!SpeechRecognition) {
    statusEl.textContent = 'Riconoscimento vocale non disponibile';
    return;
  }

  if (listening) {
    stopListening();
    return;
  }

  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
  }

  speaking = false;

  recognition = new SpeechRecognition();

  recognition.lang = 'it-IT';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    listening = true;
    statusEl.textContent = 'Ti ascolto…';
  };

  recognition.onresult = event => {
    const text = event.results[0][0].transcript.trim();

    if (text) {
      addBubble(text, 'user');
      reply(text);
    }
  };

  recognition.onerror = event => {
    listening = false;
    statusEl.textContent = 'Microfono: ' + event.error;
  };

  recognition.onend = () => {
    listening = false;

    if (!processing && !speaking) {
      statusEl.textContent = 'Pronta';
    }
  };

  try {
    recognition.start();
  } catch (error) {
    listening = false;
    statusEl.textContent = 'Riprova tra un momento';
  }
}

if (mic) {
  mic.addEventListener('click', startListening);
}

if (stop) {
  stop.addEventListener('click', () => {
    stopListening();

    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
    }

    speaking = false;
    processing = false;
    statusEl.textContent = 'Pronta';
  });
}

if (clear) {
  clear.addEventListener('click', () => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
    }

    stopListening();

    speaking = false;
    processing = false;

    chat.innerHTML = '';

    addBubble(
      'Conversazione cancellata. Da dove ripartiamo?',
      'aurora'
    );

    statusEl.textContent = 'Pronta';
  });
}

if ('speechSynthesis' in window) {
  speechSynthesis.onvoiceschanged = () => {
    getItalianVoice();
  };
}

if (!SpeechRecognition && mic) {
  mic.disabled = true;
  statusEl.textContent = 'Riconoscimento vocale non disponibile';
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => {
      console.error('Errore Service Worker:', error);
    });
  });
}
