// Le pain est inclus par défaut : on retire sa carte
const cartePain = document.querySelector('#ingredients li[data-name="Pain"]');
if (cartePain) cartePain.remove();

// Nouveaux ingrédients : leurs cartes sont créées ici
const O = 'stroke="#1f2b24" stroke-width="2.5" stroke-linejoin="round"';
const NOUVEAUX = {
    Boisson: '<path ' + O + ' fill="#d94332" d="M20 10 H44 L40 38 H24 Z"/><path d="M34 10 L42 1" stroke="#1f2b24" stroke-width="3" stroke-linecap="round"/><path d="M22 20 H42" stroke="#fff" stroke-width="4"/>',
    Thon: '<rect ' + O + ' x="6" y="12" width="52" height="16" rx="7" fill="#d9a39a"/><path d="M18 14 L14 26 M32 14 L28 26 M46 14 L42 26" stroke="#b9776f" stroke-width="2"/>',
    Crevette: '<path ' + O + ' fill="#f4946b" d="M10 30 Q8 8 32 8 Q56 8 56 30 L46 30 Q44 19 32 19 Q22 19 20 30 Z"/>',
    "Œuf": '<ellipse ' + O + ' cx="32" cy="20" rx="26" ry="13" fill="#fff"/><circle cx="32" cy="20" r="7" fill="#f5c542"/>',
    Cornichon: '<rect ' + O + ' x="6" y="14" width="52" height="12" rx="6" fill="#7ea83a"/><path d="M18 20 h2 M31 20 h2 M44 20 h2" stroke="#dbe9a8" stroke-width="3"/>'
};
for (const nom in NOUVEAUX) {
    document.querySelector("#ingredients ul").insertAdjacentHTML("beforeend",
        '<li data-name="' + nom + '">' +
        '<svg viewBox="0 0 64 40" role="img" aria-label="' + nom + '"><title>' + nom + '</title>' + NOUVEAUX[nom] + '</svg>' +
        '<span class="nom">' + nom + '</span>' +
        '<div class="commandes"><button type="button" class="moins">-</button>' +
        '<span class="quantite">0</span><button type="button" class="plus">+</button></div></li>');
}

// Récupérer tous les ingrédients
const ingredients = document.querySelectorAll("#ingredients li");

// Récupérer les éléments HTML
const listeSelection = document.getElementById("liste-selection");
const couches = document.getElementById("couches");
const message = document.getElementById("message");
const boutonReset = document.getElementById("reset");
const visualisation = document.getElementById("visualisation");
const zoneSandwich = document.getElementById("sandwich");

// Créer une scène : le sandwich d'un côté, les frites de l'autre
const scene = document.createElement("div");
scene.id = "scene";
visualisation.parentNode.insertBefore(scene, visualisation);
scene.appendChild(visualisation);

const accompagnement = document.createElement("div");
accompagnement.id = "accompagnement";
scene.appendChild(accompagnement);

// Créer un objet pour stocker les quantités
const quantites = {};

// Initialiser chaque quantité à zéro
ingredients.forEach(function(ingredient) {
    const nom = ingredient.dataset.name;
    quantites[nom] = 0;
});

// Recadre le dessin sur sa forme et l'étire sur toute la largeur de la couche
function ajuster(svg) {
    const contour = svg.getBBox();
    const marge = 0; // aucun vide autour du dessin

    svg.setAttribute(
        "viewBox",
        (contour.x - marge) + " " + (contour.y - marge) + " " +
        (contour.width + 2 * marge) + " " + (contour.height + 2 * marge)
    );
    svg.setAttribute("preserveAspectRatio", "none");
}

// Fonction pour actualiser l'affichage
function actualiser() {

    // Vider le sandwich, les frites et le résumé
    couches.innerHTML = "";
    accompagnement.innerHTML = "";
    listeSelection.innerHTML = "";

    let nombreTotal = 0;

    // Parcourir les ingrédients
    ingredients.forEach(function(ingredient) {

        const nom = ingredient.dataset.name;
        const quantite = quantites[nom];

        // Mettre à jour le nombre affiché
        ingredient.querySelector(".quantite").textContent = quantite;

        // Ajouter l'ingrédient au résumé
        if (quantite > 0) {

            const element = document.createElement("li");
            element.textContent = nom + " : " + quantite;
            listeSelection.appendChild(element);

            // Récupérer le dessin SVG original
            const dessin = ingredient.querySelector("svg");

            // Ajouter le dessin selon la quantité
            for (let i = 0; i < quantite; i++) {

                const copieDessin = dessin.cloneNode(true);

                if (nom === "Frites" || nom === "Boisson") {

                    // Les frites et la boisson vont à côté du sandwich
                    accompagnement.appendChild(copieDessin);

                } else {

                    // Les autres ingrédients vont dans le sandwich
                    const couche = document.createElement("div");
                    couche.classList.add("couche");

                    couche.appendChild(copieDessin);
                    couches.appendChild(couche);

                    // Recadrer le dessin (après l'ajout à la page, pour pouvoir le mesurer)
                    ajuster(copieDessin);
                }
            }

            nombreTotal += quantite;
        }
    });

    // Afficher un message si aucun ingrédient n'est sélectionné
    if (nombreTotal === 0) {

        const element = document.createElement("li");
        element.textContent = "Aucun ingrédient sélectionné";

        listeSelection.appendChild(element);

        message.textContent =
            "Ajoutez des ingrédients pour créer votre sandwich !";

    } else {

        message.textContent =
            "Votre sandwich contient " + nombreTotal + " ingrédient(s) !";
    }
}

// Gérer les boutons + et -
ingredients.forEach(function(ingredient) {

    const nom = ingredient.dataset.name;

    const boutonPlus = ingredient.querySelector(".plus");
    const boutonMoins = ingredient.querySelector(".moins");

    // Ajouter un ingrédient
    boutonPlus.addEventListener("click", function() {

        quantites[nom]++;

        actualiser();
    });

    // Retirer un ingrédient
    boutonMoins.addEventListener("click", function() {

        if (quantites[nom] > 0) {

            quantites[nom]--;

            actualiser();
        }
    });
});

// Réinitialiser toutes les quantités
boutonReset.addEventListener("click", function() {

    ingredients.forEach(function(ingredient) {

        const nom = ingredient.dataset.name;

        quantites[nom] = 0;
    });

    actualiser();
});

// ----- Ajouter un ingrédient en le glissant avec la souris -----

let fantome = null;            // petit dessin qui suit la souris
let ingredientEnCours = null;  // carte attrapée
let departX = 0;
let departY = 0;
let glisse = false;

// Vérifie si la souris est au-dessus de la zone "Mon sandwich"
function estSurSandwich(event) {
    const zone = zoneSandwich.getBoundingClientRect();
    return event.clientX >= zone.left && event.clientX <= zone.right &&
           event.clientY >= zone.top && event.clientY <= zone.bottom;
}

// Remet tout à zéro à la fin du glissement
function terminer() {
    if (fantome) fantome.remove();
    if (ingredientEnCours) ingredientEnCours.classList.remove("en-deplacement");
    zoneSandwich.classList.remove("zone-active");
    fantome = null;
    ingredientEnCours = null;
    glisse = false;
}

// 1. On appuie sur une carte
ingredients.forEach(function(ingredient) {

    ingredient.addEventListener("pointerdown", function(event) {

        // Seulement la souris, clic gauche
        if (event.pointerType !== "mouse" || event.button !== 0) return;

        // On laisse les boutons + et - fonctionner normalement
        if (event.target.closest("button")) return;

        ingredientEnCours = ingredient;
        departX = event.clientX;
        departY = event.clientY;
        glisse = false;

        ingredient.setPointerCapture(event.pointerId);
        event.preventDefault(); // évite de sélectionner du texte
    });
});

// 2. On déplace la souris
document.addEventListener("pointermove", function(event) {

    if (!ingredientEnCours) return;

    // Le glissement commence après un petit déplacement
    if (!glisse) {
        const dx = event.clientX - departX;
        const dy = event.clientY - departY;
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;

        glisse = true;

        // Créer le petit dessin qui suit la souris
        fantome = document.createElement("div");
        fantome.className = "fantome";
        fantome.appendChild(ingredientEnCours.querySelector("svg").cloneNode(true));
        document.body.appendChild(fantome);

        ingredientEnCours.classList.add("en-deplacement");
    }

    // Le dessin suit le curseur
    fantome.style.left = event.clientX + "px";
    fantome.style.top = event.clientY + "px";

    // Entourer "Mon sandwich" quand la souris est dessus
    zoneSandwich.classList.toggle("zone-active", estSurSandwich(event));
});

// 3. On relâche le clic : si on est sur le sandwich, on ajoute
document.addEventListener("pointerup", function(event) {

    if (!ingredientEnCours) return;

    if (glisse && estSurSandwich(event)) {
        quantites[ingredientEnCours.dataset.name]++;
        actualiser();
    }

    terminer();
});

// Si le glissement est interrompu
document.addEventListener("pointercancel", terminer);

// ----- Fin de la préparation : "Bon appétit !" -----

// Bouton "Servir mon sandwich", placé à côté du bouton de réinitialisation
const boutonServir = document.createElement("button");
boutonServir.id = "servir";
boutonServir.type = "button";
boutonServir.textContent = "Servir mon sandwich";
boutonReset.parentNode.insertBefore(boutonServir, boutonReset);

// Fenêtre finale (cachée tant qu'on ne clique pas sur "Servir")
const fondFinal = document.createElement("div");
fondFinal.id = "fond-final";
fondFinal.innerHTML =
    '<div class="carte-finale">' +
    '<h2>🥪 Bon appétit !</h2>' +
    '<p id="resume-final"></p>' +
    '<button id="nouveau" type="button">Nouveau sandwich</button> ' +
    '<button id="fermer" type="button">Fermer</button>' +
    '</div>';
document.body.appendChild(fondFinal);

function fermerFinal() {
    fondFinal.classList.remove("visible");
}

// Pluie de confettis (désactivée si l'utilisateur préfère moins d'animations)
function lancerConfettis() {

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const couleurs = ["#c66b43", "#e8b923", "#6fbb4a", "#c8381e", "#b94b2c", "#f5c778"];

    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement("span");
        confetti.className = "confetti";
        confetti.style.left = Math.random() * 100 + "vw";
        confetti.style.background = couleurs[Math.floor(Math.random() * couleurs.length)];
        confetti.style.animationDelay = Math.random() * 0.8 + "s";
        confetti.style.animationDuration = (2 + Math.random() * 2) + "s";
        document.body.appendChild(confetti);

        setTimeout(function() { confetti.remove(); }, 4500);
    }
}

// Clic sur "Servir mon sandwich"
boutonServir.addEventListener("click", function() {

    // Construire la liste : "Pain × 1, Tomate × 2"
    const elements = [];
    let total = 0;

    ingredients.forEach(function(ingredient) {
        const nom = ingredient.dataset.name;
        if (quantites[nom] > 0) {
            elements.push(nom + " × " + quantites[nom]);
            total += quantites[nom];
        }
    });

    // Rien à servir si le sandwich est vide
    if (total === 0) {
        message.textContent = "Ajoutez d'abord des ingrédients à votre sandwich !";
        return;
    }

    document.getElementById("resume-final").textContent =
        "Votre sandwich : " + elements.join(", ");

    fondFinal.classList.add("visible");
    lancerConfettis();
});

// Boutons de la fenêtre finale
document.getElementById("fermer").addEventListener("click", fermerFinal);

document.getElementById("nouveau").addEventListener("click", function() {
    boutonReset.click();
    fermerFinal();
});

// Cliquer à côté de la fenêtre, ou appuyer sur Échap, la ferme aussi
fondFinal.addEventListener("click", function(event) {
    if (event.target === fondFinal) fermerFinal();
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") fermerFinal();
});

// Affichage initial
actualiser();

// ----- Valeur ajoutée : prix en direct et jeu "Défi du client" -----
// Ce fichier utilise les variables de script.js : ingredients, quantites, actualiser...

const PRIX = { Pain: 3, Salade: 2, Frites: 8, Tomate: 2, Fromage: 4,
               Poulet: 10, Viande: 12, Mayonnaise: 1, Ketchup: 1, Oignons: 1,
               Boisson: 6, Thon: 9, Crevette: 15, "Œuf": 3, Cornichon: 1 };
const DUREE = 30; // secondes

// Créer le panneau
const panneau = document.createElement("section");
panneau.id = "defi";
panneau.innerHTML =
    '<p id="prix"></p>' +
    '<div id="client"><span aria-hidden="true">🧑</span>' +
    '<p id="commande" aria-live="polite">Un client attend : serez-vous assez rapide ?</p></div>' +
    '<p>Temps : <strong id="temps">' + DUREE + '</strong> s | Score : <strong id="score">0</strong>' +
    ' | Record : <strong id="record">0</strong></p>' +
    '<button type="button" id="jouer">Nouvelle commande</button> ' +
    '<button type="button" id="livrer" disabled>Livrer la commande</button>';
document.querySelector("main").before(panneau);

const texte = document.getElementById("commande");
const boutonJouer = document.getElementById("jouer");
const boutonLivrer = document.getElementById("livrer");

let commande = {};
let temps = DUREE;
let score = 0;
let record = 0;
let chrono = null;

try { record = Number(localStorage.getItem("record-sandwich")) || 0; } catch (e) {}
document.getElementById("record").textContent = record;

// Prix total du sandwich, recalculé à chaque changement de la liste
function afficherPrix() {
    let total = PRIX.Pain; // le pain est toujours compté
    for (const nom in quantites) total += quantites[nom] * PRIX[nom];
    document.getElementById("prix").textContent = "Prix : " + total + " DH";
}
new MutationObserver(afficherPrix).observe(listeSelection, { childList: true });
afficherPrix();

// Le client commande : 3 ingrédients différents (1 ou 2 de chaque)
function creerCommande() {
    const choix = Object.keys(PRIX).filter(nom => nom !== "Pain");
    commande = {};
    for (let i = 0; i < 3; i++) {
        const nom = choix.splice(Math.floor(Math.random() * choix.length), 1)[0];
        commande[nom] = 1 + Math.floor(Math.random() * 2);
    }
}

let ecriture = null;

// Le client écrit sa phrase lettre par lettre, puis lance la suite
function ecrire(phrase, ensuite) {
    clearInterval(ecriture);
    const lettres = Array.from(phrase);
    let i = 0;
    texte.textContent = "";
    texte.classList.add("en-ecriture");
    ecriture = setInterval(function() {
        texte.textContent += lettres[i];
        i++;
        if (i === lettres.length) {
            clearInterval(ecriture);
            texte.classList.remove("en-ecriture");
            if (ensuite) ensuite();
        }
    }, 40);
}

function finir(phrase) {
    clearInterval(chrono);
    boutonLivrer.disabled = true;
    ecrire(phrase);
}

boutonJouer.addEventListener("click", function() {
    clearInterval(chrono);
    boutonReset.click();
    creerCommande();
    temps = DUREE;
    document.getElementById("temps").textContent = temps;
    boutonLivrer.disabled = true;

    const phrase = "Bonjour ! Je voudrais : " +
        Object.entries(commande).map(([nom, q]) => q + " × " + nom).join(", ");

    // Le chrono démarre quand le client a fini d'écrire
    ecrire(phrase, function() {
        boutonLivrer.disabled = false;
        chrono = setInterval(function() {
            temps--;
            document.getElementById("temps").textContent = temps;
            if (temps === 0) {
                score = 0;
                document.getElementById("score").textContent = score;
                finir("Trop tard, je m'en vais !");
            }
        }, 1000);
    });
});

boutonLivrer.addEventListener("click", function() {
    const correct = Object.keys(quantites)
        .every(nom => quantites[nom] === (commande[nom] || 0));

    if (!correct) {
        ecrire("Ce n'est pas ça ! Je voulais : " +
            Object.entries(commande).map(([nom, q]) => q + " × " + nom).join(", "));
        return;
    }

    score += 10 + temps; // bonus de rapidité
    document.getElementById("score").textContent = score;

    if (score > record) {
        record = score;
        document.getElementById("record").textContent = record;
        try { localStorage.setItem("record-sandwich", record); } catch (e) {}
    }

    lancerConfettis();
    finir("Parfait, merci ! +" + (10 + temps) + " points");
});

// ----- Le client tape sa commande au clavier -----

const saisie = document.createElement("div");
saisie.id = "saisie";
saisie.innerHTML =
    '<input type="text" id="texte-client" aria-label="Commande du client" ' +
    'placeholder="Ex : 2 tomates, 1 boisson, sans oignons">' +
    '<button type="button" id="commander">Commander</button>';
document.getElementById("client").after(saisie);

const champ = document.getElementById("texte-client");

const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5 };

// Minuscules et sans accents, pour accepter "oeuf", "Œufs", etc.
function simplifier(t) {
    return t.toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Lit la phrase et trouve les ingrédients et leurs quantités
function lireCommande(phrase) {
    const propre = simplifier(phrase);
    const resultat = {};

    for (const nom in quantites) {
        const mot = simplifier(nom).replace(/s$/, "");
        const regle = new RegExp(
            "(?:\\b(sans|\\d+|une|un|deux|trois|quatre|cinq)\\s*(?:[x×]\\s*)?)?" +
            "(?:\\b(?:de la |du |des |de |d'))?\\b" + mot + "s?\\b", "g");

        for (const trouve of propre.matchAll(regle)) {
            const q = trouve[1];
            if (q === "sans") continue;
            const nombre = q ? (NOMBRES[q] || Number(q)) : 1;
            if (nombre > 0) resultat[nom] = Math.min((resultat[nom] || 0) + nombre, 10);
        }
    }
    return resultat;
}

function preparer() {
    const demande = lireCommande(champ.value);

    if (Object.keys(demande).length === 0) {
        finir("Je ne trouve aucun ingrédient dans ma phrase. Exemple : 2 tomates et 1 thon.");
        return;
    }

    for (const nom in quantites) quantites[nom] = demande[nom] || 0;
    actualiser();
    champ.value = "";
    finir("Merci ! J'ai commandé : " +
        Object.entries(demande).map(([nom, q]) => q + " × " + nom).join(", "));
}

document.getElementById("commander").addEventListener("click", preparer);
champ.addEventListener("keydown", function(event) {
    if (event.key === "Enter") preparer();
});