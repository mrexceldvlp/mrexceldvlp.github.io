// Configuration de la roulette européenne officielle
const ROULETTE_CONFIG = {
    red_numbers: [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36],
    black_numbers: [2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35],
    douzaines: {
        D1: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        D2: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
        D3: [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36]
    },
    colonnes: {
        C1: [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34],
        C2: [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35],
        C3: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36]
    }
};

// État de l'application
let gameState = {
    permanence: [],
    currentIndex: 0,
    phase: 'observation',
    bankroll: 1000,
    bankrollMax: 1000,
    bankrollMin: 1000,
    uniteInitiale: 1,
    miseUnitaire: 1,
    palier: 0,
    palierMax: 0,

    // Variables de stratégie
    douzainesTendance: [],
    douzainePrincipale: null,
    numeroPrincipal: null,
    couleurCible: null,
    douzaineComplementaire: null,
    colonneA: null,
    colonneB: null,
    numerosAJouer: [],
    misePleins: 0,
    miseCouleur: 0,

    isAutoPlay: false,
    autoPlayInterval: null
};

// Fonctions utilitaires
function getNumberColor(number) {
    if (number === 0) return 'green';
    return ROULETTE_CONFIG.red_numbers.includes(number) ? 'red' : 'black';
}

function getNumberDouzaine(number) {
    if (number === 0) return null;
    if (ROULETTE_CONFIG.douzaines.D1.includes(number)) return 'D1';
    if (ROULETTE_CONFIG.douzaines.D2.includes(number)) return 'D2';
    if (ROULETTE_CONFIG.douzaines.D3.includes(number)) return 'D3';
    return null;
}

function getNumberColonne(number) {
    if (number === 0) return null;
    if (ROULETTE_CONFIG.colonnes.C1.includes(number)) return 'C1';
    if (ROULETTE_CONFIG.colonnes.C2.includes(number)) return 'C2';
    if (ROULETTE_CONFIG.colonnes.C3.includes(number)) return 'C3';
    return null;
}

// Ajoute un message dans la zone de logs
function addLog(message, type = 'info') {
    const logsContainer = document.getElementById('logs-container');
    if (!logsContainer) {
        console.error('Logs container not found');
        return;
    }

    const logEntry = document.createElement('div');
    logEntry.className = `log-entry ${type}`;
    const timestamp = new Date().toLocaleTimeString();
    logEntry.textContent = `[${timestamp}] ${message}`;

    logsContainer.appendChild(logEntry);
    logsContainer.scrollTop = logsContainer.scrollHeight;

    // Limiter le nombre de logs pour éviter les problèmes de performance
    const maxLogs = 100;
    while (logsContainer.children.length > maxLogs) {
        logsContainer.removeChild(logsContainer.firstChild);
    }
}

// Met à jour les statistiques affichées
function updateStats() {
    document.getElementById('stat-phase').textContent = gameState.phase;
    document.getElementById('stat-bankroll').textContent = gameState.bankroll;
    document.getElementById('stat-bankroll-max').textContent = gameState.bankrollMax;
    document.getElementById('stat-bankroll-min').textContent = gameState.bankrollMin;
    document.getElementById('stat-palier').textContent = gameState.palier;
    document.getElementById('stat-palier-max').textContent = gameState.palierMax;
    document.getElementById('stat-mise-unitaire').textContent = gameState.miseUnitaire;
    document.getElementById('stat-mise-pleins').textContent = gameState.misePleins;
    document.getElementById('stat-mise-couleur').textContent = gameState.miseCouleur;
    document.getElementById('stat-douzaines-tendance').textContent = gameState.douzainesTendance.join(', ') || '-';
    document.getElementById('stat-douzaine-principale').textContent = gameState.douzainePrincipale || '-';
    document.getElementById('stat-numero-principal').textContent = gameState.numeroPrincipal || '-';
    document.getElementById('stat-douzaine-complementaire').textContent = gameState.douzaineComplementaire || '-';
    document.getElementById('stat-couleur-cible').textContent = 
      gameState.couleurCible === 'red' ? 'Rouge' 
      : gameState.couleurCible === 'black' ? 'Noir' : (gameState.couleurCible || '-');
    document.getElementById('stat-colonne-a').textContent = gameState.colonneA || '-';
    document.getElementById('stat-colonne-b').textContent = gameState.colonneB || '-';
}

// Efface toutes les surbrillances
function clearHighlights() {
    document.querySelectorAll('.highlighted').forEach(el => el.classList.remove('highlighted'));
}

// Applique la surbrillance aux numéros/éléments ciblés
function highlightElements() {
    clearHighlights();

    // Surligner les numéros à jouer
    gameState.numerosAJouer.forEach(num => {
        const numberEl = document.querySelector(`[data-number="${num}"]`);
        if (numberEl) numberEl.classList.add('highlighted');
    });

    // Surligner la couleur opposée
    if (gameState.couleurCible) {
        const couleurOpposee = gameState.couleurCible === 'red' ? 'noir' : 'rouge';
        const couleurEl = document.querySelector(`[data-chance="${couleurOpposee}"]`);
        if (couleurEl) couleurEl.classList.add('highlighted');
    }

    // Surligner douzaines et colonnes
    if (gameState.douzainePrincipale) {
        document.querySelector(`[data-dozen="${gameState.douzainePrincipale}"]`)?.classList.add('highlighted');
    }
    if (gameState.douzaineComplementaire) {
        document.querySelector(`[data-dozen="${gameState.douzaineComplementaire}"]`)?.classList.add('highlighted');
    }
    if (gameState.colonneA) {
        document.querySelectorAll(`[data-column="${gameState.colonneA}"]`).forEach(el => el.classList.add('highlighted'));
    }
    if (gameState.colonneB) {
        document.querySelectorAll(`[data-column="${gameState.colonneB}"]`).forEach(el => el.classList.add('highlighted'));
    }
}

// Fonction pour afficher la permanence avec encadrement du numéro courant
function renderPermanenceDisplay() {
  const display = document.getElementById('permanence-display');
  if (!display) return;
  display.innerHTML = gameState.permanence.map((num, idx) => {
    const isCurrent = idx === gameState.currentIndex;
    return `<span class="permanence-num${isCurrent ? ' current' : ''}">${isCurrent ? '[' + num + ']' : num}</span>`;
  }).join(' ');
}


// Analyse la permanence pour définir la stratégie
function analyseObservation(permanence) {
    if (permanence.length < 2) {
        addLog("Attente de minimum 2 numéros pour l'analyse", 'observation');
        return false;
    }

    // Identifier les douzaines des derniers numéros (ignorer les zéros)
    const douzaines = permanence.slice(-5).map(num => getNumberDouzaine(num)).filter(d => d !== null);

    if (douzaines.length < 2) {
        addLog("Attente de plus de numéros valides (non-zéro)", 'observation');
        return false;
    }

    // Identifier 2 douzaines différentes en tendance
    const douzainesUniques = [...new Set(douzaines)];
    if (douzainesUniques.length < 2) {
        addLog("Attente de 2 douzaines différentes en tendance", 'observation');
        return false;
    }

    // Les 2 premières douzaines différentes sont en tendance
    gameState.douzainesTendance = douzainesUniques.slice(0, 2);

    // Chercher la contre-tendance (3ème douzaine)
    const dernierNumero = permanence[permanence.length - 1];
    const derniereDouzaine = getNumberDouzaine(dernierNumero);

    if (!derniereDouzaine || gameState.douzainesTendance.includes(derniereDouzaine)) {
        addLog(`Attente de la contre-tendance. Tendances: ${gameState.douzainesTendance.join(', ')}`, 'observation');
        return false;
    }

    // La contre-tendance devient la douzaine principale
    gameState.douzainePrincipale = derniereDouzaine;
    gameState.numeroPrincipal = dernierNumero;
    gameState.couleurCible = getNumberColor(dernierNumero);

    addLog(`Douzaine principale trouvée: ${gameState.douzainePrincipale} (numéro ${gameState.numeroPrincipal})`, 'observation');
    addLog(`Couleur cible: ${gameState.couleurCible === 'red' ? 'Rouge' : 'Noir'}`, 'observation');

    // Trouver la douzaine complémentaire (première douzaine différente de la principale dans la permanence précédente)
    for (let i = permanence.length - 2; i >= 0; i--) {
        const douzaine = getNumberDouzaine(permanence[i]);
        if (douzaine && douzaine !== gameState.douzainePrincipale) {
            gameState.douzaineComplementaire = douzaine;
            break;
        }
    }

    if (!gameState.douzaineComplementaire) {
        addLog("Douzaine complémentaire non trouvée", 'observation');
        return false;
    }

    addLog(`Douzaine complémentaire: ${gameState.douzaineComplementaire}`, 'observation');

    // Définir les colonnes
    gameState.colonneA = getNumberColonne(gameState.numeroPrincipal);

    // Trouver la colonne B (première colonne différente de A dans la permanence précédente)
    for (let i = permanence.length - 2; i >= 0; i--) {
        const colonne = getNumberColonne(permanence[i]);
        if (colonne && colonne !== gameState.colonneA) {
            gameState.colonneB = colonne;
            break;
        }
    }

    if (!gameState.colonneB) {
        addLog("Colonne B non trouvée", 'observation');
        return false;
    }

    addLog(`Colonne A: ${gameState.colonneA}, Colonne B: ${gameState.colonneB}`, 'observation');

    // Calculer les numéros à jouer
    calculateNumerosAJouer();

    // Calculer les mises
    calculateMises();

    return true;
}

// Calcul des numéros à jouer selon la stratégie
function calculateNumerosAJouer() {
    gameState.numerosAJouer = [];

    // Recueillir les numéros des douzaines principale et complémentaire
    const numerosDouzaines = [
        ...ROULETTE_CONFIG.douzaines[gameState.douzainePrincipale],
        ...ROULETTE_CONFIG.douzaines[gameState.douzaineComplementaire]
    ];

    // Recueillir les numéros des colonnes A et B
    const numerosColonnes = [
        ...ROULETTE_CONFIG.colonnes[gameState.colonneA],
        ...ROULETTE_CONFIG.colonnes[gameState.colonneB]
    ];

    // Numéros de la couleur cible
    const numerosCouleur = gameState.couleurCible === 'red' ?
        ROULETTE_CONFIG.red_numbers : ROULETTE_CONFIG.black_numbers;

    for (const num of numerosDouzaines) {
        if (numerosColonnes.includes(num) && numerosCouleur.includes(num)) {
            gameState.numerosAJouer.push(num);
        }
    }

    gameState.numerosAJouer.sort((a, b) => a - b);
    addLog(`Numéros à jouer: ${gameState.numerosAJouer.join(', ')}`, 'jeu');
}

// Calcul des mises selon la stratégie
function calculateMises() {
    gameState.misePleins = gameState.numerosAJouer.length * gameState.miseUnitaire;
    // Mise couleur opposée = mise pleins + 4 unités supplémentaires (arbitraire pour compenser)
    gameState.miseCouleur = gameState.misePleins + 4 * gameState.miseUnitaire;

    addLog(`Mise pleins: ${gameState.misePleins} (${gameState.numerosAJouer.length} × ${gameState.miseUnitaire})`, 'jeu');
    addLog(`Mise couleur opposée: ${gameState.miseCouleur}`, 'jeu');
}

// Évaluer le résultat du spin et ajuster la stratégie
function evaluateResult(numero) {
    const couleurSortie = getNumberColor(numero);
    const couleurOpposee = gameState.couleurCible === 'red' ? 'black' : 'red';

    let gainPlein = 0;
    let gainCouleur = 0;
    const misePerdue = gameState.misePleins + gameState.miseCouleur;

    // Gain sur plein (35:1, donc 36 fois la mise unitaire car on récupère la mise)
    if (gameState.numerosAJouer.includes(numero)) {
        gainPlein = 36 * gameState.miseUnitaire;
        addLog(`🎯 Gain sur plein ${numero}: +${gainPlein}`, 'gain');
    }

    // Gain sur couleur simple (1:1, donc 2 fois la mise couleur car mise + gain)
    if (couleurSortie === couleurOpposee && numero !== 0) {
        gainCouleur = 2 * gameState.miseCouleur;
        addLog(`🎯 Gain couleur simple: +${gainCouleur}`, 'gain');
    }

    const gainTotal = gainPlein + gainCouleur - misePerdue;
    gameState.bankroll += gainTotal;

    // Mise à jour des extrêmes
    if (gameState.bankroll > gameState.bankrollMax) {
        gameState.bankrollMax = gameState.bankroll;
    }
    if (gameState.bankroll < gameState.bankrollMin) {
        gameState.bankrollMin = gameState.bankroll;
    }

    // Cas selon gain/perte
    if (gainPlein > 0) {
        // Gain sur plein : reset mises, retour en observation
        addLog(`✅ Gain total: +${gainTotal} (plein + couleur)`, 'gain');
        gameState.miseUnitaire = gameState.uniteInitiale;
        gameState.palier = 0;
        gameState.phase = 'observation';
        return 'reset';
    } else if (gainCouleur > 0) {
        // Gain couleur seule : mise identique, même couleur
        addLog(`⚠️ Gain couleur seulement: +${gainTotal}`, 'gain');
        gameState.phase = 'observation';
        return 'continue';
    } else {
        // Perte totale : double la mise unitaire, palier +1
        addLog(`❌ Perte totale: ${gainTotal}`, 'perte');
        gameState.miseUnitaire *= 2;
        gameState.palier++;
        if (gameState.palier > gameState.palierMax) {
            gameState.palierMax = gameState.palier;
        }
        gameState.phase = 'observation';
        return 'double';
    }
}

// Traitement d'un spin
function processSpin() {
    if (gameState.currentIndex >= gameState.permanence.length) {
        addLog("Fin de la permanence", 'info');
        if (gameState.isAutoPlay) {
            stopAutoPlay();
        }
        renderPermanenceDisplay(); // Affiche au cas où
        return;
    }

    const numero = gameState.permanence[gameState.currentIndex];
    const couleurTexte = getNumberColor(numero) === 'red' ? 'Rouge'
        : getNumberColor(numero) === 'black' ? 'Noir' : 'Vert';

    // Animation sur grille (jaune flash)
    const numberEl = document.querySelector(`[data-number="${numero}"]`);
    if (numberEl) {
        numberEl.classList.add('playing');
        setTimeout(() => numberEl.classList.remove('playing'), 800);
    }

    addLog(`🎲 Numéro sorti: ${numero} (${couleurTexte})`, 'info');

    if (gameState.phase === 'observation') {
        const permanenceActuelle = gameState.permanence.slice(0, gameState.currentIndex + 1);

        if (analyseObservation(permanenceActuelle)) {
            gameState.phase = 'jeu';
            addLog("🎯 Passage en phase de jeu", 'jeu');
            highlightElements();
        }
    } else if (gameState.phase === 'jeu') {
        const resultat = evaluateResult(numero);

        if (resultat === 'double') {
            addLog("🔄 Doublement des mises, retour en observation", 'perte');
            gameState.phase = 'observation';
            clearHighlights();
        } else {
            if (resultat === 'reset') {
                addLog("🔄 Reset des mises, retour observation", 'gain');
            } else {
                addLog("🔄 Mises identiques, retour observation", 'gain');
            }
            gameState.phase = 'observation';
            clearHighlights();
        }
    }

    gameState.currentIndex++;
    updateStats();
    renderPermanenceDisplay();

    if (gameState.isAutoPlay && gameState.currentIndex < gameState.permanence.length) {
        gameState.autoPlayInterval = setTimeout(processSpin, 200); // vitesse autoPlay à modifier si besoin
    } else if (gameState.isAutoPlay) {
        stopAutoPlay();
    }
}

// Parse la chaîne permanence en tableau de numéros
function parsePermanence(text) {
    return text.split(/[\s,]+/)
        .map(s => s.trim())
        .filter(s => s !== '')
        .map(s => parseInt(s))
        .filter(n => !isNaN(n) && n >= 0 && n <= 36);
}

// Met à jour le textarea de la permanence avec l'état actuel
function updatePermanenceDisplay() {
    const textarea = document.getElementById('permanence-input');
    if (textarea) {
        textarea.value = gameState.permanence.join(' ');
    }
}

// Efface la permanence, reset état
function clearPermanence() {
    if (gameState.isAutoPlay) {
        stopAutoPlay();
    }
    gameState.permanence = [];
    gameState.currentIndex = 0;
    gameState.phase = 'observation';
    gameState.douzainesTendance = [];
    gameState.douzainePrincipale = null;
    gameState.numeroPrincipal = null;
    gameState.couleurCible = null;
    gameState.douzaineComplementaire = null;
    gameState.colonneA = null;
    gameState.colonneB = null;
    gameState.numerosAJouer = [];
    gameState.misePleins = 0;
    gameState.miseCouleur = 0;

    updatePermanenceDisplay();
    renderPermanenceDisplay();
    updateStats();
    clearHighlights();

    addLog("Permanence effacée", 'info');
}

// Réinitialise complètement le simulateur
function resetGame() {
    if (gameState.autoPlayInterval) {
        clearTimeout(gameState.autoPlayInterval);
        gameState.autoPlayInterval = null;
    }
    const uniteInitiale = parseInt(document.getElementById('unite-mise').value) || 1;
    const bankrollInitiale = parseInt(document.getElementById('bankroll-initiale').value) || 1000;

    gameState = {
        permanence: [],
        currentIndex: 0,
        phase: 'observation',
        bankroll: bankrollInitiale,
        bankrollMax: bankrollInitiale,
        bankrollMin: bankrollInitiale,
        uniteInitiale: uniteInitiale,
        miseUnitaire: uniteInitiale,
        palier: 0,
        palierMax: 0,

        douzainesTendance: [],
        douzainePrincipale: null,
        numeroPrincipal: null,
        couleurCible: null,
        douzaineComplementaire: null,
        colonneA: null,
        colonneB: null,
        numerosAJouer: [],
        misePleins: 0,
        miseCouleur: 0,

        isAutoPlay: false,
        autoPlayInterval: null
    };

    const logsContainer = document.getElementById('logs-container');
    if (logsContainer) {
        logsContainer.innerHTML = '';
    }

    updatePermanenceDisplay();
    renderPermanenceDisplay();
    updateStats();
    clearHighlights();

    addLog("Application réinitialisée", 'info');
}

// Arrête l'autoPlay
function stopAutoPlay() {
    gameState.isAutoPlay = false;
    if (gameState.autoPlayInterval) {
        clearTimeout(gameState.autoPlayInterval);
        gameState.autoPlayInterval = null;
    }

    const autoBtn = document.getElementById('btn-auto-play');
    if (autoBtn) {
        autoBtn.textContent = 'Auto Play';
        autoBtn.classList.remove('btn--secondary');
        autoBtn.classList.add('btn--primary');
    }

    const spinBtn = document.getElementById('btn-spin-by-spin');
    const resetBtn = document.getElementById('btn-reset');
    if (spinBtn) spinBtn.disabled = false;
    if (resetBtn) resetBtn.disabled = false;
}

// Initialisation des event listeners et de l’état à l’ouverture
document.addEventListener('DOMContentLoaded', function () {
    addLog("Application de stratégie roulette européenne initialisée", 'info');
    updateStats();

    // Désactive Ctrl+A sur textarea pour éviter problèmes
    document.getElementById('permanence-input').addEventListener('keydown', function (e) {
        if (e.ctrlKey && e.key === 'a') {
            e.stopPropagation();
        }
    });

    // Clic sur numéros de la roulette (ajoute à permanence)
    document.querySelectorAll('.number').forEach(numberEl => {
        numberEl.addEventListener('click', function () {
            const number = parseInt(this.dataset.number);
            gameState.permanence.push(number);
            updatePermanenceDisplay();
            renderPermanenceDisplay();
            addLog(`Numéro ${number} ajouté à la permanence`, 'info');
        });
    });

    // Clic sur étiquettes colonnes (affiche dans log)
    document.querySelectorAll('.column-label, .column-bet').forEach(columnEl => {
        columnEl.addEventListener('click', function () {
            const column = this.dataset.column;
            if (column && ROULETTE_CONFIG.colonnes[column]) {
                const numbers = ROULETTE_CONFIG.colonnes[column];
                addLog(`Colonne ${column} cliquée: ${numbers.join(', ')}`, 'info');
            }
        });
    });

    // Bouton inversion
    document.getElementById('btn-invert').addEventListener('click', function () {
        if (gameState.permanence.length === 0) {
            addLog("Aucun numéro à inverser", 'info');
            return;
        }
        gameState.permanence.reverse();
        updatePermanenceDisplay();
        renderPermanenceDisplay();
        addLog("Permanence inversée", 'info');
    });

    // Bouton clear
    document.getElementById('btn-clear').addEventListener('click', clearPermanence);

    // Bouton reset
    document.getElementById('btn-reset').addEventListener('click', resetGame);

    // Bouton spin by spin
    document.getElementById('btn-spin-by-spin').addEventListener('click', function () {
        const permanenceText = document.getElementById('permanence-input').value;
        const nouveauxNumeros = parsePermanence(permanenceText);

        if (nouveauxNumeros.length === 0) {
            addLog("Aucun numéro valide dans la permanence", 'perte');
            return;
        }

        gameState.permanence = nouveauxNumeros;
        if (gameState.currentIndex >= gameState.permanence.length) {
            gameState.currentIndex = 0;
            addLog("Redémarrage de la permanence depuis le début", 'info');
        }

        addLog(`Traitement du numéro ${gameState.currentIndex + 1}/${gameState.permanence.length}`, 'info');
        renderPermanenceDisplay();
        processSpin();
    });

    // Bouton auto play
    document.getElementById('btn-auto-play').addEventListener('click', function () {
        if (gameState.isAutoPlay) {
            stopAutoPlay();
            addLog("Auto-play arrêté", 'info');
            return;
        }

        const permanenceText = document.getElementById('permanence-input').value;
        const nouveauxNumeros = parsePermanence(permanenceText);

        if (nouveauxNumeros.length === 0) {
            addLog("Aucun numéro valide dans la permanence", 'perte');
            return;
        }

        gameState.permanence = nouveauxNumeros;
        if (gameState.currentIndex >= gameState.permanence.length) {
            gameState.currentIndex = 0;
            addLog("Redémarrage de la permanence depuis le début", 'info');
        }

        gameState.isAutoPlay = true;

        this.textContent = 'Arrêter';
        this.classList.remove('btn--primary');
        this.classList.add('btn--secondary');

        document.getElementById('btn-spin-by-spin').disabled = true;
        document.getElementById('btn-reset').disabled = true;

        addLog("Auto-play démarré", 'info');
        renderPermanenceDisplay();
        processSpin();
    });

    // Mise à jour de la permanence en temps réel au texte
    document.getElementById('permanence-input').addEventListener('input', function () {
        const nouveauxNumeros = parsePermanence(this.value);
        gameState.permanence = nouveauxNumeros;
        renderPermanenceDisplay();
    });

document.getElementById('btn-toggle-permanence').addEventListener('click', function () {
  const permaInput = document.getElementById('permanence-input');
  if (!permaInput) return;

  if (permaInput.style.display === 'none') {
    permaInput.style.display = 'block';  // 'block' pour textarea
    this.textContent = 'Masquer la permanence';
  } else {
    permaInput.style.display = 'none';
    this.textContent = 'Afficher la permanence';
  }
});




    // Validation unité de mise
    document.getElementById('unite-mise').addEventListener('change', function () {
        const value = parseInt(this.value);
        if (value < 1 || value > 200) {
            this.value = Math.max(1, Math.min(200, value || 1));
            addLog(`Unité de mise ajustée à ${this.value}`, 'info');
        }
    });

    // Validation bankroll initiale
    document.getElementById('bankroll-initiale').addEventListener('change', function () {
        const value = parseInt(this.value);
        if (value < 1) {
            this.value = 1000;
            addLog("Bankroll ajustée à 1000 minimum", 'info');
        }
    });

    // Initial render permanence display au chargement
    renderPermanenceDisplay();
});
