// ==========================
// État & réglages
// ==========================
let sound; // buffer audio
let amp; // analyseur d'amplitude
let fft; // analyseur fréquentiel
let started = false; // l'audio a-t-il démarré ?

// Réglage d'échelle pour la barre amplitude
const LEVEL_MAX = 0.3; // ajuste selon ton fichier .wav
const WINDOW_MS = 20; // taille de fenêtre (ms) pour RMS/FFT
const HOP_MS = 10; // pas (ms) entre deux fenêtres (overlap 50%)
const FFT_SIZE = 512; // puissance de 2 (256, 512, 1024...)
const INCLUDE_SPECTRUM = true; // true => exporte aussi les spectres (gros fichiers)
const SPECTRUM_BINS = 128; // downsample du spectre exporté (pour limiter la taille)

// UI DOM
let btn, stateEl;

// ==========================
// p5 : preload / setup / draw
// ==========================

function setup() {
  createCanvas(window.innerWidth, window.innerHeight);

  // Analyseurs
  amp = new p5.Amplitude();
  fft = new p5.FFT(0.9, 1024); // (lissage visuel, résolution)

  // UI
  btn = document.getElementById("btn");
  stateEl = document.getElementById("state");
  btn.addEventListener("click", togglePlay);
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
    }
  });
  // juste après btn/stateEl dans setup()
  const fileInput = document.getElementById("file");

  fileInput.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;

    const url = URL.createObjectURL(f);
    stateEl.textContent = "chargement…";

    // Nettoie un éventuel son précédent
    try {
      if (sound) {
        sound.stop();
        sound.disconnect();
      }
    } catch (_) {}

    // Charge depuis l’URL blob
    sound = loadSound(
      url,
      () => {
        // (ré)affecte les analyseurs au nouveau son
        amp.setInput(sound);
        fft.setInput(sound);

        started = false; // on n’auto-démarre pas
        updateUI();
        stateEl.textContent = `chargé (${
          sound.buffer
            ? Math.round(sound.buffer.duration * 10) / 10 + "s"
            : "ok"
        })`;
      },
      (err) => {
        console.error("Erreur chargement WAV:", err);
        stateEl.textContent = "erreur chargement";
      }
    );
  });

  updateUI();
}

function draw() {
  background(12, 14, 18);

  if (!started) {
    noStroke();
    fill(230);
    textAlign(CENTER, CENTER);
    textSize(18);
    text('Clique sur "Démarrer" ou appuie sur Espace', width / 2, height / 2);
    return;
  }

  // ===== 1) Barre d'amplitude (EN HAUT) =====
  drawAmplitudeBar();

  // ===== 2) Waveform / Oscilloscope (au centre-haut) =====
  drawWaveformMinimal();

  // ===== 2) Énergie par bandes (milieu) =====
  drawBandEnergies();

  // ===== 3) Spectre fréquentiel (EN BAS) =====
  drawSpectrumMinimal();
}

function windowResized() {
  resizeCanvas(window.innerWidth, window.innerHeight);
}

// ==========================
// Lecture / Pause & UI
// ==========================
function togglePlay() {
  userStartAudio(); // requis par l’autoplay policy

  if (!sound || !sound.isLoaded || !sound.isLoaded()) {
    stateEl.textContent = "aucun fichier chargé";
    return;
  }

  if (!started) {
    started = true;
    if (!sound.isPlaying()) sound.loop();
  } else {
    if (sound.isPlaying()) sound.pause();
    else sound.play();
  }
  updateUI();
}

function updateUI() {
  const playing = sound && sound.isPlaying && sound.isPlaying();
  btn.textContent = playing ? "Pause" : started ? "Reprendre" : "Démarrer";
  stateEl.textContent = playing ? "lecture" : started ? "pause" : "prêt";
}

// ==========================
// Rendu : Amplitude (barre)
// ==========================
function drawAmplitudeBar() {
  const level = amp.getLevel();

  const margin = 48;
  const trackY = height * 0.18;
  const trackH = 20;
  const barMaxW = width - margin * 2;

  // Piste
  noStroke();
  fill(255, 255, 255, 28);
  rect(margin, trackY - trackH / 2, barMaxW, trackH, 8);

  // Remplissage
  const w = map(level, 0, LEVEL_MAX, 0, barMaxW, true);
  fill(255);
  rect(margin, trackY - trackH / 2, w, trackH, 8);

  // Titre + description
  fill(220);
  textAlign(CENTER, BASELINE);
  textSize(16);
  text("Amplitude globale", width / 2, trackY - 40);
  textSize(12);
  text(
    "Volume instantané du signal (0 → " + LEVEL_MAX.toFixed(2) + ")",
    width / 2,
    trackY - 24
  );

  // Valeur numérique
  textSize(14);
  text(`Valeur: ${nf(level, 1, 3)}`, width / 2, trackY + 44);
}

// ==========================
// Rendu : Spectre minimal
// ==========================
function drawSpectrumMinimal() {
  const spectrum = fft.analyze();

  const margin = 24;
  const bars = 96;
  const graphH = height * 0.25;
  const yBase = height - margin;
  const fullW = width - margin * 2;
  const barW = (fullW / bars) * 0.9;

  // Fond
  noStroke();
  fill(255, 255, 255, 18);
  rectMode(CORNER);
  rect(margin, yBase - graphH - 28, fullW, graphH + 40, 12);

  // Titre + description
  fill(220);
  noStroke();
  textAlign(CENTER, BASELINE);
  textSize(16);
  text("Spectre fréquentiel (FFT)", width / 2, yBase - graphH - 36);
  textSize(12);
  text(
    "Intensité 0–255, de graves (gauche) à aigus (droite)",
    width / 2,
    yBase - graphH - 22
  );

  // Barres
  noStroke();
  for (let i = 0; i < bars; i++) {
    const idx = floor(map(i, 0, bars - 1, 0, spectrum.length - 1));
    const v = spectrum[idx];
    const h = map(v, 0, 255, 2, graphH);
    const x = margin + i * (fullW / bars);
    fill(255);
    rect(x, yBase - h, barW, h, 3);
  }

  // Base
  stroke(200, 80);
  line(margin, yBase + 0.5, width - margin, yBase + 0.5);

  // Légendes
  noStroke();
  fill(200);
  textSize(12);
  textAlign(LEFT, BASELINE);
  text("Graves", margin, yBase + 16);
  textAlign(RIGHT, BASELINE);
  text("Aigus", width - margin, yBase + 16);
}

function drawBandEnergies() {
  const eBass = fft.getEnergy("bass");
  const eMid = fft.getEnergy("mid");
  const eTreble = fft.getEnergy("treble");

  const panelW = Math.min(520, width * 0.9);
  const panelH = 120;
  const cx = width / 2;
  const cy = height * 0.62; // descend pour ne pas chevaucher waveform

  // Fond
  noStroke();
  fill(255, 255, 255, 18);
  rectMode(CENTER);
  rect(cx, cy, panelW, panelH, 12);

  // Titre + description
  fill(220);
  textAlign(CENTER, BASELINE);
  textSize(16);
  text("Énergie par bandes", cx, cy - panelH / 2 - 24);
  textSize(12);
  text(
    "Moyenne du spectre sur 3 zones (bass/mid/treble)",
    cx,
    cy - panelH / 2 - 10
  );

  // Layout
  const labels = [
    "Basses (20–140 Hz)",
    "Médiums (140–4000 Hz)",
    "Aigus (4kHz+ Hz)",
  ];
  const values = [eBass, eMid, eTreble];
  const cols = 3;
  const colGap = 16;
  const innerW = panelW - 32;
  const barW = (innerW - (cols - 1) * colGap) / cols;
  const barMaxH = 60;

  for (let i = 0; i < cols; i++) {
    const x = cx - innerW / 2 + i * (barW + colGap) + barW / 2;
    const v = values[i];
    const h = map(v, 0, 255, 2, barMaxH);

    fill(255, 255, 255, 28);
    rect(x, cy + 8, barW, barMaxH + 4, 6);

    fill(255);
    rect(x, cy + 8 + (barMaxH - h) / 2, barW, h, 6);

    fill(220);
    textAlign(CENTER, BASELINE);
    textSize(12);
    text(labels[i], x, cy - 18);
    textSize(11);
    text(`${v.toFixed(0)}/255`, x, cy + barMaxH + 28);
  }
}

// ==========================
// Rendu : Waveform (oscilloscope minimal)
// ==========================
function drawWaveformMinimal() {
  const wave = fft.waveform();

  const marginX = 32;
  const panelW = width - marginX * 2;
  const panelH = Math.max(120, height * 0.18);
  const cx = width / 2;
  const cy = height * 0.38; // un peu plus haut pour laisser la place aux bandes

  // Fond
  noStroke();
  fill(255, 255, 255, 18);
  rectMode(CENTER);
  rect(cx, cy, panelW, panelH, 12);

  // Axe zéro
  stroke(200, 90);
  line(cx - panelW / 2 + 8, cy, cx + panelW / 2 - 8, cy);

  // Courbe
  noFill();
  stroke(255);
  strokeWeight(1.5);
  const x0 = cx - panelW / 2 + 8;
  const x1 = cx + panelW / 2 - 8;
  const yTop = cy - panelH / 2 + 8;
  const yBot = cy + panelH / 2 - 8;

  beginShape();
  for (let i = 0; i < wave.length; i++) {
    const x = map(i, 0, wave.length - 1, x0, x1);
    const y = map(wave[i], -1, 1, yBot, yTop);
    vertex(x, y);
  }
  endShape();

  // Titre + description
  noStroke();
  fill(220);
  textAlign(CENTER, BASELINE);
  textSize(16);
  text("Forme d’onde (waveform)", width / 2, cy - panelH / 2 - 24);
  textSize(12);
  text(
    "Signal brut -1 → 1, comme un oscilloscope",
    width / 2,
    cy - panelH / 2 - 10
  );
}
// ==========================
// ---- ANALYSE HORS-LECTURE : EXPORT JSON COMPLET ----
// ==========================

// Réglages d'analyse (tu peux ajuster)

// Plug UI pour le bouton
const analyzeBtn = document.getElementById("analyze");
if (analyzeBtn) {
  analyzeBtn.addEventListener("click", async () => {
    if (!sound || !sound.buffer) {
      alert(
        "Le son n'est pas chargé. Clique d'abord sur Démarrer (ou attends le preload)."
      );
      return;
    }
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Analyse en cours…";
    try {
      const result = await analyzeWholeTrack(sound.buffer, {
        windowMs: WINDOW_MS,
        hopMs: HOP_MS,
        fftSize: FFT_SIZE,
        includeSpectrum: INCLUDE_SPECTRUM,
        spectrumBins: SPECTRUM_BINS,
      });
      saveJSON(result, "analysis.json"); // déclenche le téléchargement
    } catch (e) {
      console.error(e);
      alert("Erreur d'analyse (voir console).");
    } finally {
      analyzeBtn.disabled = false;
      analyzeBtn.textContent = "Analyser (export JSON)";
    }
  });
}

/**
 * Analyse tout l'audio (buffer décodé) et génère un JSON.
 * - RMS (levels) par fenêtre
 * - Énergies de bandes (bass/mid/treble) moyennées depuis le spectre
 * - (optionnel) spectres downsamplés pour chaque fenêtre
 */
async function analyzeWholeTrack(audioBuffer, opts) {
  const { windowMs, hopMs, fftSize, includeSpectrum, spectrumBins } = opts;

  const sr = audioBuffer.sampleRate;
  const ch = audioBuffer.numberOfChannels;
  const dur = audioBuffer.duration;

  // Mixage mono simple (moyenne des canaux)
  const mono = mixToMono(audioBuffer);

  // Fenêtrage Hann
  const winSize = Math.max(64, nearestPow2(Math.round((sr * windowMs) / 1000)));
  const hopSize = Math.max(1, Math.round((sr * hopMs) / 1000));
  const windowArr = hannWindow(winSize);

  // Map plages de bandes (en Hz)
  const bandDefs = [
    { key: "bass", fmin: 20, fmax: 140 },
    { key: "mid", fmin: 140, fmax: 4000 },
    { key: "treble", fmin: 4000, fmax: 12000 },
  ];

  // Prépare FFT
  const N = fftSize;
  if ((N & (N - 1)) !== 0)
    throw new Error("fftSize doit être une puissance de 2");
  const fft = makeFFT(N);

  // Itère fenêtres
  const frames = [];
  for (let start = 0; start + winSize <= mono.length; start += hopSize) {
    frames.push(start);
  }

  const times = new Array(frames.length);
  const levels = new Array(frames.length);
  const bands = {
    bass: new Array(frames.length),
    mid: new Array(frames.length),
    treble: new Array(frames.length),
  };
  const spectra = includeSpectrum ? new Array(frames.length) : undefined;

  // Pré-calcul : indices de bins pour bandes
  const hzPerBin = sr / N; // Nyquist = sr/2, bins 0..N-1 couvrent 0..(sr) mais l'utile est 0..N/2
  function binForHz(f) {
    return Math.max(0, Math.min(N / 2, Math.round(f / hzPerBin)));
  }
  const bandBins = bandDefs.map((b) => ({
    key: b.key,
    i0: binForHz(b.fmin),
    i1: binForHz(b.fmax),
  }));

  // Boucle d'analyse
  const frameBufRe = new Float32Array(N);
  const frameBufIm = new Float32Array(N);

  for (let fi = 0; fi < frames.length; fi++) {
    const start = frames[fi];

    // 1) Fenêtre + zero-pad à N si winSize < N
    frameBufRe.fill(0);
    frameBufIm.fill(0);
    for (let i = 0; i < winSize; i++) {
      frameBufRe[i] = mono[start + i] * windowArr[i];
    }

    // 2) RMS (amplitude globale) sur la fenêtre NON fenêtrée (classique RMS)
    let sumSq = 0;
    for (let i = 0; i < winSize; i++) {
      const s = mono[start + i];
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / winSize);

    // 3) FFT magnitude (0..N/2)
    fft.forward(frameBufRe, frameBufIm);
    const mag = new Float32Array(N / 2 + 1);
    for (let k = 0; k <= N / 2; k++) {
      const re = frameBufRe[k],
        im = frameBufIm[k];
      mag[k] = Math.sqrt(re * re + im * im); // magnitude linéaire
    }

    // 4) Énergies par bandes = moyenne des magnitudes dans l'intervalle
    for (const bb of bandBins) {
      let acc = 0,
        cnt = 0;
      const i0 = Math.max(0, bb.i0),
        i1 = Math.min(N / 2, bb.i1);
      for (let k = i0; k <= i1; k++) {
        acc += mag[k];
        cnt++;
      }
      const mean = cnt ? acc / cnt : 0;
      bands[bb.key][fi] = mean;
    }

    // 5) Downsample spectre si demandé
    if (includeSpectrum) {
      const out = new Float32Array(spectrumBins);
      for (let i = 0; i < spectrumBins; i++) {
        // moyenne de la bande correspondante
        const k0 = Math.round((i * (mag.length - 1)) / spectrumBins);
        const k1 = Math.round(((i + 1) * (mag.length - 1)) / spectrumBins);
        let acc = 0,
          cnt = 0;
        for (let k = k0; k <= k1; k++) {
          acc += mag[k];
          cnt++;
        }
        out[i] = cnt ? acc / cnt : 0;
      }
      spectra[fi] = Array.from(out);
    }

    // 6) Temps (centre de la fenêtre)
    const tCenter = (start + winSize / 2) / sr;
    times[fi] = tCenter;

    // 7) Sauvegarde RMS
    levels[fi] = rms;
  }

  // Normaliser “visuellement” les bandes (optionnel)
  const bandsNorm = {};
  for (const key of Object.keys(bands)) {
    const arr = bands[key];
    const max = Math.max(...arr, 1e-9);
    bandsNorm[key] = arr.map((v) => v / max); // 0..1
  }

  // Assemblage
  const result = {
    meta: {
      sampleRate: sr,
      channels: ch,
      durationSec: dur,
      windowMs,
      hopMs,
      fftSize: N,
      frames: frames.length,
      includeSpectrum,
      spectrumBins: includeSpectrum ? SPECTRUM_BINS : 0,
      bandsHz: {
        bass: [20, 140],
        mid: [140, 4000],
        treble: [4000, 12000],
      },
    },
    times, // [t0, t1, ...] en secondes
    levels, // RMS par fenêtre (0..~1)
    bands: {
      raw: bands, // valeurs moyennes linéaires
      norm01: bandsNorm, // normalisées 0..1 pour visualiser facilement
    },
    spectra: includeSpectrum ? spectra : undefined,
  };

  return result;
}

// ---- utilitaires ----

// Mixage mono (moyenne des canaux)
function mixToMono(audioBuffer) {
  const ch = audioBuffer.numberOfChannels;
  const len = audioBuffer.length;
  if (ch === 1) return audioBuffer.getChannelData(0).slice(); // copie
  const out = new Float32Array(len);
  for (let c = 0; c < ch; c++) {
    const data = audioBuffer.getChannelData(c);
    for (let i = 0; i < len; i++) out[i] += data[i] / ch;
  }
  return out;
}

// Fenêtre Hann
function hannWindow(N) {
  const w = new Float32Array(N);
  for (let n = 0; n < N; n++) {
    w[n] = 0.5 * (1 - Math.cos((2 * Math.PI * n) / (N - 1)));
  }
  return w;
}

// Puissance de 2 la plus proche (<=)
function nearestPow2(n) {
  return 1 << Math.floor(Math.log2(n));
}

// FFT minimaliste (radix-2, in-place) — Cooley–Tukey
function makeFFT(N) {
  // pré-calcul des tables
  const cosTable = new Float32Array(N / 2);
  const sinTable = new Float32Array(N / 2);
  for (let i = 0; i < N / 2; i++) {
    const ang = (-2 * Math.PI * i) / N;
    cosTable[i] = Math.cos(ang);
    sinTable[i] = Math.sin(ang);
  }

  return {
    forward(re, im) {
      const n = re.length;
      if (n !== N || im.length !== N) throw new Error("Taille FFT incorrecte");

      // bit-reversal
      for (let i = 0, j = 0; i < n; i++) {
        if (j > i) {
          let tr = re[j];
          re[j] = re[i];
          re[i] = tr;
          let ti = im[j];
          im[j] = im[i];
          im[i] = ti;
        }
        let m = n >> 1;
        while (m >= 1 && j >= m) {
          j -= m;
          m >>= 1;
        }
        j += m;
      }

      // passes
      for (let size = 2; size <= n; size <<= 1) {
        const half = size >> 1;
        const step = N / size;
        for (let i = 0; i < n; i += size) {
          for (let k = 0; k < half; k++) {
            const tpre =
              re[i + k + half] * cosTable[k * step] -
              im[i + k + half] * sinTable[k * step];
            const tpim =
              re[i + k + half] * sinTable[k * step] +
              im[i + k + half] * cosTable[k * step];
            re[i + k + half] = re[i + k] - tpre;
            im[i + k + half] = im[i + k] - tpim;
            re[i + k] += tpre;
            im[i + k] += tpim;
          }
        }
      }
    },
  };
}
