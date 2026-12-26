const chat=document.getElementById('chat');
const statusEl=document.getElementById('status');
const mic=document.getElementById('mic');
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
function addBubble(text,who){const el=document.createElement('div');el.className='bubble '+who;el.textContent=text;chat.appendChild(el);chat.scrollTop=chat.scrollHeight;}
function speak(text){if(!('speechSynthesis' in window)){statusEl.textContent='Voce non supportata';return;}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='it-IT';u.rate=1;u.pitch=1.02;u.onend=()=>statusEl.textContent='Pronta';speechSynthesis.speak(u);statusEl.textContent='Aurora sta parlando…';}
function reply(text){
 const t=text.toLowerCase(); let answer;
 if(t.includes('ciao')||t.includes('salve')) answer='Ciao! Bene, abbiamo rotto il ghiaccio. Raccontami: cosa ti incuriosisce oggi?';
 else if(t.includes('musica')||t.includes('rock')) answer='Ottimo argomento. La musica dice molto anche del periodo in cui nasce. Quale gruppo stai ascoltando ultimamente?';
 else if(t.includes('come stai')) answer='Sono pronta a conversare e a imparare dal contesto. Tu invece, come procede la giornata?';
 else answer='Interessante. Questa è una prima versione dimostrativa: non sono ancora collegata a un modello AI. Possiamo continuare a provare il microfono mentre prepariamo il collegamento intelligente.';
 addBubble(answer,'aurora');speak(answer);
}
if(!SpeechRecognition){statusEl.textContent='Riconoscimento vocale non disponibile';mic.disabled=true;}
else{
 mic.addEventListener('click',()=>{
  const rec=new SpeechRecognition();rec.lang='it-IT';rec.interimResults=false;rec.maxAlternatives=1;
  rec.onstart=()=>statusEl.textContent='Ti ascolto…';
  rec.onresult=e=>{const text=e.results[0][0].transcript;addBubble(text,'user');reply(text);};
  rec.onerror=e=>{statusEl.textContent='Microfono: '+e.error;};
  rec.onend=()=>{if(statusEl.textContent==='Ti ascolto…')statusEl.textContent='Pronta';};
  try{rec.start();}catch(e){statusEl.textContent='Riprova tra un momento';}
 });
}
document.getElementById('stop').onclick=()=>{if('speechSynthesis'in window)speechSynthesis.cancel();statusEl.textContent='Pronta';};
document.getElementById('clear').onclick=()=>{chat.innerHTML='';addBubble('Conversazione cancellata. Da dove ripartiamo?','aurora');};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));