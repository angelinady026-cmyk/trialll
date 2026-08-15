const card = document.getElementById('card');
const cover = document.getElementById('cover');
const openButton = document.getElementById('openButton');
const insideSpread = document.getElementById('insideSpread');
const memoryLeaf = document.getElementById('memoryLeaf');

// PAGE 1: open the standalone cover and reveal the inside spread.
openButton.addEventListener('click', (event) => {
  event.stopPropagation();
  cover.classList.add('open');
  card.classList.add('opened');
  insideSpread.setAttribute('aria-hidden', 'false');
  openButton.style.display = 'none';
});

// PAGE 2: press the seal to reveal the letter.
const seal = document.getElementById('seal');
const letterRevealed = document.getElementById('letterRevealed');

seal.addEventListener('click', (event) => {
  event.stopPropagation();
  letterRevealed.classList.add('show');
  seal.style.display = 'none';
});

// PAGE 3: turn the entire memory page over to reveal PAGE 4.
function flipMemoryPage() {
  if (!card.classList.contains('opened')) return;
  memoryLeaf.classList.toggle('flipped');
}

memoryLeaf.addEventListener('click', (event) => {
  // Don't flip back when interacting with the microphone controls.
  if (event.target.closest('.mic-panel')) return;
  flipMemoryPage();
});

memoryLeaf.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    flipMemoryPage();
  }
});

// PAGE 4: microphone blowing interaction.
const micButton = document.getElementById('micButton');
const micStatus = document.getElementById('micStatus');
const flowerImage = document.getElementById('flowerImage');
const flowerEffects = document.getElementById('flowerEffects');

let audioContext = null;
let analyser = null;
let microphoneStream = null;
let audioData = null;
let listening = false;
let flowersRevealed = false;

async function enableMicrophone() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    revealFlowers();
    micStatus.textContent = 'Microphone is unavailable — flowers revealed 🌸';
    return;
  }

  try {
    microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioContext = new (window.AudioContext || window.webkitAudioContext)();

    const source = audioContext.createMediaStreamSource(microphoneStream);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);

    audioData = new Uint8Array(analyser.fftSize);
    listening = true;
    micButton.textContent = 'Microphone on';
    micStatus.textContent = 'Now blow gently toward your phone 🌬️';
    detectBlowing();
  } catch (error) {
    micButton.textContent = 'Reveal flowers';
    micStatus.textContent = 'Microphone permission was blocked — tap Reveal flowers 🌸';
    micButton.onclick = revealFlowers;
  }
}

function detectBlowing() {
  if (!listening || !analyser || flowersRevealed) return;

  analyser.getByteTimeDomainData(audioData);

  let sum = 0;
  for (let i = 0; i < audioData.length; i++) {
    const sample = (audioData[i] - 128) / 128;
    sum += sample * sample;
  }

  const rms = Math.sqrt(sum / audioData.length);

  // The threshold is intentionally modest so a gentle phone-mic blow works.
  if (rms > 0.11) {
    revealFlowers();
    return;
  }

  requestAnimationFrame(detectBlowing);
}

function revealFlowers() {
  if (flowersRevealed) return;
  flowersRevealed = true;
  listening = false;

  flowerImage.src = 'images/flowers-revealed.png';
  flowerEffects.classList.add('show');
  micStatus.textContent = 'The flowers are blooming for you 🌸';
  micButton.textContent = 'Flowers revealed';
  micButton.disabled = true;

  if (microphoneStream) {
    microphoneStream.getTracks().forEach(track => track.stop());
  }
  if (audioContext) {
    audioContext.close().catch(() => {});
  }
}

micButton.addEventListener('click', enableMicrophone);
