# 🎵 WAV Analyzer WebApp

**Analyseur WAV simple, complet et 100% offline**.\
Chargez un fichier `.wav`, visualisez **amplitude, forme d'onde, spectre
fréquentiel et énergies de bandes** en temps réel, puis exportez le tout
en **JSON lisible** (RMS, bandes bass/mid/treble, spectres downsamplés).

👉 Démo utilisable directement dans votre navigateur (via GitHub Pages)
ou en local avec un serveur statique (`http-server`, `live-server`...).

---

## ✨ Fonctionnalités

- **Chargement d'un fichier `.wav`** (un à la fois).
- **Visualisations en direct** :
  - Barre d'amplitude globale (RMS instantané).
  - Forme d'onde type oscilloscope.
  - Spectre fréquentiel (FFT).
  - Énergies moyennes par bandes (basses / médiums / aigus).
- **Export JSON complet** contenant :
  - métadonnées globales (sample rate, durée, canaux, FFT...)
  - timeline d'analyse (pas de temps selon fenêtre)
  - RMS (niveaux globaux)
  - énergies par bandes (brutes + normalisées 0--1)
  - spectres downsamplés (optionnels, `bins` configurables).

---

## 📦 Export JSON

L'export produit un `.json` structuré, directement exploitable avec
Python, R, MATLAB ou autre.

Exemple simplifié :

```json
{
  "meta": {
    "sampleRate": 44100,
    "channels": 2,
    "durationSec": 42.3,
    "fftSize": 512,
    "windowMs": 20,
    "hopMs": 10
  },
  "times": [0.01, 0.02, ...],
  "levels": [0.012, 0.018, ...],
  "bands": {
    "raw": {
      "bass": [0.1, 0.08, ...],
      "mid": [0.3, 0.25, ...],
      "treble": [0.05, 0.06, ...]
    },
    "norm01": {
      "bass": [0.8, 0.6, ...],
      "mid": [1.0, 0.9, ...],
      "treble": [0.2, 0.3, ...]
    }
  },
  "spectra": [
    [0.01, 0.05, 0.08, ...],
    [0.02, 0.06, 0.09, ...]
  ]
}
```

👉 **En clair** :\
tu as tout pour **visualiser, traiter et exploiter scientifiquement**
n'importe quel fichier audio WAV.

---

## 🚀 Installation & Usage

### 1. Clonez le dépôt

```bash
git clone https://github.com/jocke0406/WAV-Analyzer-WebApp.git
cd WAV-Analyzer-WebApp
```

### 2. Lancez un serveur local

Avec Node.js installé :

```bash
npm install -g http-server
http-server .
```

### 3. Ouvrez dans votre navigateur

Allez sur <http://localhost:8080>\
➡️ Importez un fichier `.wav` et explorez les résultats.

---

## 🌐 Déploiement GitHub Pages

L'appli étant 100% statique, vous pouvez l'héberger directement avec
**GitHub Pages** :

- Poussez le dépôt sur GitHub.\
- Activez Pages (branche `main`, dossier `/`).\
- L'outil sera disponible publiquement à une URL du type :

```{=html}
<!-- -->
```

    https://ton-pseudo.github.io/WAV-Analyzer-WebApp

---

## 🛠️ Stack technique

- **[p5.js](https://p5js.org/)** → gestion audio, FFT, amplitude.\
- **Vanilla JS + DOM API** → interactions simples.\
- **HTML + CSS responsive** → interface claire et lisible.

---

## 📜 Licence

Projet distribué sous licence **MIT**.\
Utilisable, modifiable et partageable librement.
