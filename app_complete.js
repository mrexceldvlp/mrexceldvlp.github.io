// Configuration de la roulette européenne
const ROULETTE_CONFIG = {
    red: [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36],
    black: [2,4,6,8,10,11,13,15,17,20,22,24,26,28,29,31,33,35],
    douzaines: {
        D1: [1,2,3,4,5,6,7,8,9,10,11,12],
        D2: [13,14,15,16,17,18,19,20,21,22,23,24],
        D3: [25,26,27,28,29,30,31,32,33,34,35,36]
    },
    colonnes: {
        C1: [1,4,7,10,13,16,19,22,25,28,31,34],
        C2: [2,5,8,11,14,17,20,23,26,29,32,35],
        C3: [3,6,9,12,15,18,21,24,27,30,33,36]
    }
};

// État du jeu
let gameState = {
    uniteMise: 1,
    bankrollInitiale: 1000,
    bankrollActuelle: 1000,
    bankrollMax: 1000,
    bankrollMin: 1000,
    palierActuel: 0,
    palierMax: 0,
    permanence: [],
    currentIndex: 0,
    phase: 'observation', // 'observation' ou 'jeu'
    douzainesTendance: [],
    douzainePrincipale: null,
    douzaineComplementaire: null,
    couleurCible: null,
    couleurCiblePrecedente: null,
    colonneA: null,
    colonneB: null,
    numerosAJouer: [],
    miseUnitaireActuelle: 1,
    miseTotalePleins: 0,
    miseCSCouleur: 0,
    isProcessing: false,
    autoMode: false,
    numeroPrincipal: null,
    garderMemeCouleur: false
};

// Fonctions utilitaires
function getNumberColor(num) {
    if (num === 0) return 'green';
    return ROULETTE_CONFIG.red.includes(num) ? 'red' : 'black';
}

function getDouzaine(num) {
    if (num === 0) return null;
    if (ROULETTE_CONFIG.douzaines.D1.includes(num)) return 'D1';
    if (ROULETTE_CONFIG.douzaines.D2.includes(num)) return 'D2';
    if (ROULETTE_CONFIG.douzaines.D3.includes(num)) return 'D3';
    return null;
}

function getColonne(num) {
    if (num === 0) return null;
    if (ROULETTE_CONFIG.colonnes.C1.includes(num)) return 'C1';
    if (ROULETTE_CONFIG.colonnes.C2.includes(num)) return 'C2';
    if (ROULETTE_CONFIG.colonnes.C3.includes(num)) return 'C3';
    return null;
}

function addLog(message, type = 'info') {
    const logContainer = document.getElementById('historique-content');
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry ${type}`;
    logEntry.textContent = `${new Date().toLocaleTimeString()}: ${message}`;
    logContainer.appendChild(logEntry);
    logContainer.scrollTop = logContainer.scrollHeight;
}

function updateStats() {
    document.getElementById('bankroll-actuelle').textContent = gameState.bankrollActuelle;
    document.getElementById('bankroll-max').textContent = gameState.bankrollMax;
    document.getElementById('bankroll-min').textContent = gameState.bankrollMin;
    document.getElementById('palier-actuel').textContent = gameState.palierActuel;
    document.getElementById('palier-max').textContent = gameState.palierMax;
    document.getElementById('mise-unitaire').textContent = gameState.miseUnitaireActuelle;
    document.getElementById('mise-totale-pleins').textContent = gameState.miseTotalePleins;
    document.getElementById('mise-cs-couleur').textContent = gameState.miseCSCouleur;

    document.getElementById('douzaines-tendance').textContent = gameState.douzainesTendance.join(', ') || '-';
    document.getElementById('douzaine-principale').textContent = 
        gameState.douzainePrincipale ? `${gameState.douzainePrincipale} (${gameState.numeroPrincipal})` : '-';
    document.getElementById('douzaine-complementaire').textContent = gameState.douzaineComplementaire || '-';
    document.getElementById('couleur-cible').textContent = gameState.couleurCible || '-';
    document.getElementById('colonnes-tendance').textContent = 
        (gameState.colonneA && gameState.colonneB) ? `${gameState.colonneA}, ${gameState.colonneB}` : '-';

    document.getElementById('phase-actuelle').textContent = gameState.phase;
}

function highlightNumbers(numbers) {
    // Enlever tous les surlignages
    document.querySelectorAll('.number-cell').forEach(cell => {
        cell.classList.remove('highlighted');
    });

    // Ajouter le surlignage aux numéros spécifiés
    numbers.forEach(num => {
        const cell = document.querySelector(`[data-number="${num}"]`);
        if (cell) {
            cell.classList.add('highlighted');
        }
    });
}

function highlightChanceSimple(couleur) {
    document.querySelectorAll('.chance-cell').forEach(cell => {
        cell.classList.remove('highlighted');
    });

    if (couleur && couleur !== 'green') {
        const cell = document.querySelector(`.chance-cell.${couleur}`);
        if (cell) {
            cell.classList.add('highlighted');
        }
    }
}

// Analyse des tendances
function analyserTendances(permanence) {
    if (permanence.length < 2) return false;

    const douzaines = [];
    for (const num of permanence) {
        const douzaine = getDouzaine(num);
        if (douzaine && !douzaines.includes(douzaine)) {
            douzaines.push(douzaine);
            if (douzaines.length === 2) {
                gameState.douzainesTendance = [...douzaines];
                addLog(`Deux douzaines en tendance détectées: ${douzaines.join(', ')}`, 'observation');
                return true;
            }
        }
    }
    return false;
}

function trouverDouzainePrincipale(permanence) {
    const toutesLsDouzaines = ['D1', 'D2', 'D3'];
    const contreTendance = toutesLsDouzaines.find(d => !gameState.douzainesTendance.includes(d));

    for (let i = 0; i < permanence.length; i++) {
        const num = permanence[i];
        const douzaine = getDouzaine(num);
        if (douzaine === contreTendance) {
            gameState.douzainePrincipale = contreTendance;
            gameState.numeroPrincipal = num;

            if (!gameState.garderMemeCouleur) {
                gameState.couleurCible = getNumberColor(num);
            }

            addLog(`Douzaine principale trouvée: ${contreTendance} avec le numéro ${num} (${gameState.couleurCible})`, 'observation');
            return i;
        }
    }
    return -1;
}

function trouverDouzaineComplementaire(permanence, indexPrincipale) {
    for (let i = indexPrincipale - 1; i >= 0; i--) {
        const num = permanence[i];
        const douzaine = getDouzaine(num);
        if (douzaine && douzaine !== gameState.douzainePrincipale) {
            gameState.douzaineComplementaire = douzaine;
            addLog(`Douzaine complémentaire trouvée: ${douzaine}`, 'observation');
            return true;
        }
    }
    return false;
}

function determinerColonnes(permanence, indexPrincipale) {
    // Colonne A = colonne de la douzaine principale
    gameState.colonneA = getColonne(gameState.numeroPrincipal);
    addLog(`Colonne A définie: ${gameState.colonneA}`, 'observation');

    // Colonne B = première colonne différente avant
    for (let i = indexPrincipale - 1; i >= 0; i--) {
        const num = permanence[i];
        const colonne = getColonne(num);
        if (colonne && colonne !== gameState.colonneA) {
            gameState.colonneB = colonne;
            addLog(`Colonne B définie: ${colonne}`, 'observation');
            return true;
        }
    }
    return false;
}

function determinerNumerosAJouer() {
    const numeros = [];

    // Numéros de la douzaine principale dans colonnes A ou B avec bonne couleur
    ROULETTE_CONFIG.douzaines[gameState.douzainePrincipale].forEach(num => {
        const colonne = getColonne(num);
        const couleur = getNumberColor(num);
        if ((colonne === gameState.colonneA || colonne === gameState.colonneB) && 
            couleur === gameState.couleurCible) {
            numeros.push(num);
        }
    });

    // Numéros de la douzaine complémentaire dans colonnes A ou B avec bonne couleur
    ROULETTE_CONFIG.douzaines[gameState.douzaineComplementaire].forEach(num => {
        const colonne = getColonne(num);
        const couleur = getNumberColor(num);
        if ((colonne === gameState.colonneA || colonne === gameState.colonneB) && 
            couleur === gameState.couleurCible) {
            numeros.push(num);
        }
    });

    gameState.numerosAJouer = numeros.sort((a, b) => a - b);
    addLog(`Numéros à jouer: ${numeros.join(', ')}`, 'observation');
    return numeros;
}

function calculerMises() {
    const nbNumeros = gameState.numerosAJouer.length;
    gameState.miseTotalePleins = nbNumeros * gameState.miseUnitaireActuelle;

    // Couleur opposée pour CS
    const couleurCS = gameState.couleurCible === 'red' ? 'black' : 'red';
    gameState.miseCSCouleur = gameState.miseTotalePleins + (4 * gameState.uniteMise);

    addLog(`Mises calculées - Pleins: ${gameState.miseUnitaireActuelle}u x ${nbNumeros} = ${gameState.miseTotalePleins}u, CS ${couleurCS}: ${gameState.miseCSCouleur}u`, 'jeu');

    // Surligner les éléments joués
    highlightNumbers(gameState.numerosAJouer);
    highlightChanceSimple(couleurCS);
}

function phaseObservation(permanence) {
    addLog('=== PHASE D\'OBSERVATION ===', 'observation');

    // 1. Analyser les tendances
    if (!analyserTendances(permanence)) {
        addLog('Attente de deux douzaines différentes...', 'observation');
        return false;
    }

    // 2. Trouver la douzaine principale
    const indexPrincipale = trouverDouzainePrincipale(permanence);
    if (indexPrincipale === -1) {
        addLog('Attente de la sortie de la contre-tendance...', 'observation');
        return false;
    }

    // 3. Trouver la douzaine complémentaire
    if (!trouverDouzaineComplementaire(permanence, indexPrincipale)) {
        addLog('Impossible de trouver la douzaine complémentaire', 'observation');
        return false;
    }

    // 4. Déterminer les colonnes
    if (!determinerColonnes(permanence, indexPrincipale)) {
        addLog('Impossible de déterminer les colonnes A et B', 'observation');
        return false;
    }

    // 5. Déterminer les numéros à jouer
    determinerNumerosAJouer();

    // 6. Calculer les mises
    calculerMises();

    // Passer en phase de jeu
    gameState.phase = 'jeu';
    addLog('=== PASSAGE EN PHASE DE JEU ===', 'jeu');
    return true;
}

function evaluerResultat(numeroTire) {
    const couleurTiree = getNumberColor(numeroTire);
    const couleurCS = gameState.couleurCible === 'red' ? 'black' : 'red';

    const gainPlein = gameState.numerosAJouer.includes(numeroTire);
    const gainCS = couleurTiree === couleurCS;

    let gainTotal = 0;
    let perteTotal = gameState.miseTotalePleins + gameState.miseCSCouleur;

    addLog(`Numéro tiré: ${numeroTire} (${couleurTiree})`, 'resultat');

    if (gainPlein) {
        // Gain plein: 35 fois la mise + mise récupérée
        gainTotal += (gameState.miseUnitaireActuelle * 36);
        addLog(`GAIN sur plein ${numeroTire}: +${gameState.miseUnitaireActuelle * 36}u`, 'gain');
    }

    if (gainCS) {
        // Gain CS: mise doublée
        gainTotal += (gameState.miseCSCouleur * 2);
        addLog(`GAIN sur CS ${couleurCS}: +${gameState.miseCSCouleur * 2}u`, 'gain');
    }

    const beneficeNet = gainTotal - perteTotal;
    gameState.bankrollActuelle += beneficeNet;

    if (gameState.bankrollActuelle > gameState.bankrollMax) {
        gameState.bankrollMax = gameState.bankrollActuelle;
    }
    if (gameState.bankrollActuelle < gameState.bankrollMin) {
        gameState.bankrollMin = gameState.bankrollActuelle;
    }

    addLog(`Bilan: ${beneficeNet > 0 ? '+' : ''}${beneficeNet}u (Bankroll: ${gameState.bankrollActuelle}u)`, beneficeNet > 0 ? 'gain' : 'perte');

    // Déterminer le prochain état
    if (!gainPlein && !gainCS) {
        // Cas 1: Perte totale
        gameState.palierActuel++;
        if (gameState.palierActuel > gameState.palierMax) {
            gameState.palierMax = gameState.palierActuel;
        }
        gameState.miseUnitaireActuelle *= 2; // Doubler la mise
        gameState.garderMemeCouleur = false;
        addLog('PERTE TOTALE - Doublement des mises, retour observation', 'perte');
    } else if (gainCS && !gainPlein) {
        // Cas 2: Gain CS seulement
        gameState.palierActuel = 0;
        gameState.garderMemeCouleur = true; // Garder la même couleur
        addLog('GAIN CS - Mises identiques, même couleur cible', 'gain');
    } else if (gainPlein) {
        // Cas 3: Gain plein (avec ou sans CS)
        gameState.palierActuel = 0;
        gameState.miseUnitaireActuelle = gameState.uniteMise; // Reset à 1 unité
        gameState.garderMemeCouleur = false;
        addLog('GAIN PLEIN - Reset des mises à 1 unité, retour observation normale', 'gain');
    }

    // Retour en phase d'observation avec les 2 derniers numéros
    gameState.phase = 'observation';
    resetObservationState();
}

function resetObservationState() {
    gameState.douzainesTendance = [];
    gameState.douzainePrincipale = null;
    gameState.douzaineComplementaire = null;
    if (!gameState.garderMemeCouleur) {
        gameState.couleurCible = null;
    }
    gameState.colonneA = null;
    gameState.colonneB = null;
    gameState.numerosAJouer = [];
    gameState.miseTotalePleins = 0;
    gameState.miseCSCouleur = 0;

    // Enlever les surlignages
    highlightNumbers([]);
    highlightChanceSimple(null);
}

function traiterProchainNumero() {
    if (gameState.currentIndex >= gameState.permanence.length) {
        addLog('Fin de la permanence', 'info');
        gameState.isProcessing = false;

const numeroActuel = gameState.permanence[gameState.currentIndex];
const numberEl = document.querySelector(`[data-number="${numeroActuel}"]`);
if (numberEl) {
  numberEl.classList.add('playing');
  setTimeout(() => numberEl.classList.remove('playing'), 800);
}


        return false;
    }

    const numeroActuel = gameState.permanence[gameState.currentIndex];
    const permanenceJusquIci = gameState.permanence.slice(0, gameState.currentIndex + 1);

    addLog(`\n--- TRAITEMENT NUMÉRO ${numeroActuel} (index ${gameState.currentIndex}) ---`, 'info');

    if (gameState.phase === 'observation') {
        const observationTerminee = phaseObservation(permanenceJusquIci);
        if (!observationTerminee) {
            gameState.currentIndex++;
            return true; // Continue l'observation
        }
    } else if (gameState.phase === 'jeu') {
        evaluerResultat(numeroActuel);
    }

    gameState.currentIndex++;
    updateStats();
    return true;
}

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {
    // Mise à jour des paramètres
    document.getElementById('unite-mise').addEventListener('change', function() {
        gameState.uniteMise = parseInt(this.value) || 1;
        updateStats();
    });

    document.getElementById('bankroll-initiale').addEventListener('change', function() {
        const nouvelle = parseInt(this.value) || 1000;
        gameState.bankrollInitiale = nouvelle;
        gameState.bankrollActuelle = nouvelle;
        gameState.bankrollMax = nouvelle;
        gameState.bankrollMin = nouvelle;
        updateStats();
    });

    // Gestion de la permanence
    document.getElementById('btn-inversion').addEventListener('click', function() {
        const input = document.getElementById('permanence');
        const permanence = input.value.split(/[,\s]+/).filter(n => n.trim()).map(n => parseInt(n)).filter(n => !isNaN(n));
        permanence.reverse();
        input.value = permanence.join(', ');
        addLog('Permanence inversée', 'info');
    });

    document.getElementById('btn-clear').addEventListener('click', function() {
        document.getElementById('permanence').value = '';
        addLog('Permanence effacée', 'info');
    });

    // Clic sur les numéros de la table
    document.querySelectorAll('[data-number]').forEach(cell => {
        cell.addEventListener('click', function() {
            const numero = parseInt(this.dataset.number);
            const input = document.getElementById('permanence');
            const valeurActuelle = input.value.trim();
            input.value = valeurActuelle ? `${numero}, ${valeurActuelle}` : numero.toString();
            addLog(`Numéro ${numero} ajouté à la permanence`, 'info');
        });
    });

    // Boutons de contrôle
    document.getElementById('btn-reset').addEventListener('click', function() {
        // Reset complet
        gameState.bankrollActuelle = gameState.bankrollInitiale;
        gameState.bankrollMax = gameState.bankrollInitiale;
        gameState.bankrollMin = gameState.bankrollInitiale;
        gameState.palierActuel = 0;
        gameState.palierMax = 0;
        gameState.currentIndex = 0;
        gameState.phase = 'observation';
        gameState.miseUnitaireActuelle = gameState.uniteMise;
        gameState.isProcessing = false;
        gameState.autoMode = false;
        gameState.garderMemeCouleur = false;

        resetObservationState();
        updateStats();

        document.getElementById('historique-content').innerHTML = '';
        addLog('Interface réinitialisée', 'info');
    });

    document.getElementById('btn-spin').addEventListener('click', function() {
        if (gameState.isProcessing) return;

        // Charger la permanence
        const input = document.getElementById('permanence').value.trim();
        if (!input) {
            addLog('Aucune permanence saisie', 'info');
            return;
        }

        const permanence = input.split(/[,\s]+/).filter(n => n.trim()).map(n => parseInt(n)).filter(n => !isNaN(n) && n >= 0 && n <= 36);
        if (permanence.length === 0) {
            addLog('Permanence invalide', 'info');
            return;
        }

        gameState.permanence = permanence;
        gameState.isProcessing = true;

        traiterProchainNumero();

        gameState.isProcessing = false;
    });

    document.getElementById('btn-auto').addEventListener('click', function() {
        if (gameState.isProcessing) return;

        // Charger la permanence
        const input = document.getElementById('permanence').value.trim();
        if (!input) {
            addLog('Aucune permanence saisie', 'info');
            return;
        }

        const permanence = input.split(/[,\s]+/).filter(n => n.trim()).map(n => parseInt(n)).filter(n => !isNaN(n) && n >= 0 && n <= 36);
        if (permanence.length === 0) {
            addLog('Permanence invalide', 'info');
            return;
        }

        gameState.permanence = permanence;
        gameState.isProcessing = true;
        gameState.autoMode = true;

        function autoProcess() {
            if (!gameState.autoMode || !gameState.isProcessing) return;

            const continuer = traiterProchainNumero();
            if (continuer) {
                setTimeout(autoProcess, 1000); // 1 seconde entre chaque numéro
            } else {
                gameState.isProcessing = false;
                gameState.autoMode = false;
            }
        }

        autoProcess();
    });

    // Initialisation
    updateStats();
    addLog('Application initialisée', 'info');
});