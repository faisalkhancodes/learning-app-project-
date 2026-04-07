// --- UI Elements ---
const views = {
    home: document.getElementById('view-home'),
    lesson: document.getElementById('view-lesson'),
    quiz: document.getElementById('view-quiz'),
    results: document.getElementById('view-results')
};

// Top Bar Elements
const xpCountEl = document.getElementById('xp-count');
const streakCountEl = document.getElementById('streak-count');

// Lesson (Flashcard) Elements
const lessonTitleEl = document.getElementById('lesson-title');
const lessonProgressFill = document.getElementById('lesson-progress-fill');
const langCard = document.getElementById('lang-card');
const targetWordEl = document.getElementById('target-word');
const translationWordEl = document.getElementById('translation-word');
const btnLessonPrev = document.getElementById('btn-lesson-prev');
const btnLessonNext = document.getElementById('btn-lesson-next');
const btnStartQuiz = document.getElementById('btn-start-quiz');
const btnBackFromLesson = views.lesson.querySelector('.btn-back');

// Quiz Elements
const quizTargetWordEl = document.getElementById('quiz-target-word');
const quizOptionsEl = document.getElementById('quiz-options');
const quizFeedback = document.getElementById('quiz-feedback');
const feedbackTitle = document.getElementById('feedback-title');
const feedbackMsg = document.getElementById('feedback-msg');
const btnQuizContinue = document.getElementById('btn-quiz-continue');
const btnBackFromQuiz = views.quiz.querySelector('.btn-back');
const quizLivesIcons = document.querySelectorAll('.quiz-lives i');

// Results Elements
const resultScoreEl = document.getElementById('result-score');
const resultXpEl = document.getElementById('result-xp');
const btnReturnHome = document.getElementById('btn-return-home');

// Category Cards
const categoryCards = document.querySelectorAll('.category-card:not(.locked)');

// --- App Data ---
const vocabularyData = {
    basics: [
        { target: "Hola", translation: "Hello", lang: "es-ES" },
        { target: "Adiós", translation: "Goodbye", lang: "es-ES" },
        { target: "Sí", translation: "Yes", lang: "es-ES" },
        { target: "No", translation: "No", lang: "es-ES" },
        { target: "Por favor", translation: "Please", lang: "es-ES" },
        { target: "Gracias", translation: "Thanks", lang: "es-ES" }
    ],
    numbers: [
        { target: "Uno", translation: "One", lang: "es-ES" },
        { target: "Dos", translation: "Two", lang: "es-ES" },
        { target: "Tres", translation: "Three", lang: "es-ES" },
        { target: "Cuatro", translation: "Four", lang: "es-ES" },
        { target: "Cinco", translation: "Five", lang: "es-ES" }
    ],
    colors: [
        { target: "Rojo", translation: "Red", lang: "es-ES" },
        { target: "Azul", translation: "Blue", lang: "es-ES" },
        { target: "Verde", translation: "Green", lang: "es-ES" },
        { target: "Amarillo", translation: "Yellow", lang: "es-ES" }
    ]
};

// --- App State ---
let userProfile = {
    xp: 0,
    streak: 1,
    progress: { basics: 0, numbers: 0, colors: 0 }
};

let currentCategory = null;
let currentVocab = [];
let currentFlashcardIndex = 0;

let quizQuestions = [];
let currentQuizIndex = 0;
let lives = 3;
let score = 0;

// --- Initialize App ---
function init() {
    loadProfile();
    updateHeaderStats();
    updateCategoryProgress();
    switchView('home');

    // Bind category click events
    categoryCards.forEach(card => {
        card.addEventListener('click', () => {
            const category = card.dataset.category;
            startLesson(category);
        });
    });
}

// Load from LocalStorage
function loadProfile() {
    const savedProfile = localStorage.getItem('lingoLearnProfile');
    if (savedProfile) {
        userProfile = JSON.parse(savedProfile);
    }
}

// Save to LocalStorage
function saveProfile() {
    localStorage.setItem('lingoLearnProfile', JSON.stringify(userProfile));
}

// Update Top Bar
function updateHeaderStats() {
    xpCountEl.textContent = userProfile.xp;
    streakCountEl.textContent = userProfile.streak;
}

// Update rings on home screen
function updateCategoryProgress() {
    categoryCards.forEach(card => {
        const cat = card.dataset.category;
        const pctEl = card.querySelector('.pct');
        if (pctEl && userProfile.progress[cat] !== undefined) {
            pctEl.textContent = `${userProfile.progress[cat]}%`;
            if (userProfile.progress[cat] === 100) {
                // Style if complete
                card.style.borderColor = "var(--primary)";
                pctEl.style.color = "var(--primary)";
            }
        }
    });

    // Unlock food if Basics is 100%
    if (userProfile.progress.basics === 100) {
        const foodCard = document.querySelector('.category-card.locked');
        if (foodCard) {
            foodCard.classList.remove('locked');
            foodCard.querySelector('h3 i').remove();
            let p = foodCard.querySelector('p');
            p.textContent = "Pizza, Apple, Bread, Water.";

            // Allow clicking
            foodCard.addEventListener('click', () => {
                alert("Food lesson ready in premium version!");
            });
        }
    }
}

// Switch between views
function switchView(viewName) {
    Object.keys(views).forEach(key => {
        views[key].classList.remove('section-active');
        views[key].classList.add('section-hidden');
    });
    views[viewName].classList.remove('section-hidden');
    views[viewName].classList.add('section-active');
}

// --- Text to Speech ---
window.playAudio = function (elementId) {
    const text = document.getElementById(elementId).innerText;
    // Getting language based on current word if possible
    let lang = "es-ES"; // Default to Spanish for this demo

    if (currentCategory && currentVocab.length > 0) {
        lang = currentVocab[0].lang;
    }

    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.rate = 0.9; // Slightly slower for learning
        window.speechSynthesis.speak(utterance);
    } else {
        console.log("Speech Synthesis not supported");
    }
};

// ================== LESSON MODULE ==================
function startLesson(category) {
    currentCategory = category;
    currentVocab = vocabularyData[category];
    currentFlashcardIndex = 0;

    lessonTitleEl.textContent = `Lesson: ${category.charAt(0).toUpperCase() + category.slice(1)}`;
    btnStartQuiz.classList.add('hidden');
    btnLessonNext.classList.remove('hidden');

    updateFlashcard();
    switchView('lesson');
}

function updateFlashcard() {
    langCard.classList.remove('flipped');
    const word = currentVocab[currentFlashcardIndex];
    targetWordEl.textContent = word.target;
    translationWordEl.textContent = word.translation;

    // Update progress bar
    const progressPct = ((currentFlashcardIndex) / currentVocab.length) * 100;
    lessonProgressFill.style.width = `${progressPct}%`;

    // Update buttons
    btnLessonPrev.disabled = currentFlashcardIndex === 0;

    if (currentFlashcardIndex === currentVocab.length - 1) {
        btnLessonNext.classList.add('hidden');
        btnStartQuiz.classList.remove('hidden');
    } else {
        btnLessonNext.classList.remove('hidden');
        btnStartQuiz.classList.add('hidden');
    }
}

langCard.addEventListener('click', () => {
    langCard.classList.toggle('flipped');
});

btnLessonNext.addEventListener('click', () => {
    if (currentFlashcardIndex < currentVocab.length - 1) {
        currentFlashcardIndex++;
        updateFlashcard();
    }
});

btnLessonPrev.addEventListener('click', () => {
    if (currentFlashcardIndex > 0) {
        currentFlashcardIndex--;
        updateFlashcard();
    }
});

btnBackFromLesson.addEventListener('click', () => {
    switchView('home');
});

// ================== QUIZ MODULE ==================
btnStartQuiz.addEventListener('click', () => {
    startQuiz();
});

function startQuiz() {
    // Generate questions from currentVocab
    quizQuestions = [...currentVocab].sort(() => Math.random() - 0.5); // shuffle
    currentQuizIndex = 0;
    lives = 3;
    score = 0;

    updateLivesUI();
    loadQuizQuestion();
    switchView('quiz');
}

function updateLivesUI() {
    quizLivesIcons.forEach((icon, index) => {
        if (index < lives) {
            icon.classList.remove('fa-heart-crack', 'text-muted');
            icon.classList.add('fa-heart', 'text-red');
        } else {
            icon.classList.remove('fa-heart', 'text-red');
            icon.classList.add('fa-heart-crack', 'text-muted');
        }
    });
}

function loadQuizQuestion() {
    quizFeedback.classList.add('hidden');
    quizOptionsEl.innerHTML = '';

    const question = quizQuestions[currentQuizIndex];
    quizTargetWordEl.textContent = question.target;

    // Generate options: 1 correct, 3 random incorrect from WHOLE vocabulary
    let allTranslations = [];
    Object.values(vocabularyData).forEach(arr => {
        arr.forEach(word => allTranslations.push(word.translation));
    });

    // Remove correct answer from pool
    const pool = allTranslations.filter(t => t !== question.translation);

    // Shuffle pool and take 3
    pool.sort(() => Math.random() - 0.5);
    const wrongOptions = pool.slice(0, 3);

    const finalOptions = [question.translation, ...wrongOptions].sort(() => Math.random() - 0.5);

    finalOptions.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'quiz-option';
        btn.textContent = opt;
        btn.addEventListener('click', () => checkAnswer(opt, question.translation, btn));
        quizOptionsEl.appendChild(btn);
    });
}

function checkAnswer(selectedOpt, correctOpt, btnElement) {
    // Disable all options
    const allBtns = quizOptionsEl.querySelectorAll('.btn');
    allBtns.forEach(b => b.style.pointerEvents = 'none');

    // Style chosen button
    btnElement.classList.add('selected');

    const isCorrect = selectedOpt === correctOpt;

    quizFeedback.classList.remove('hidden', 'correct', 'incorrect');

    if (isCorrect) {
        score++;
        playAudio('quiz-target-word'); // speak words on correct guess
        quizFeedback.classList.add('correct');
        feedbackTitle.textContent = "Excellent!";
        feedbackMsg.textContent = "You got the right answer.";
    } else {
        lives--;
        updateLivesUI();
        quizFeedback.classList.add('incorrect');
        feedbackTitle.textContent = "Not quite!";
        feedbackMsg.textContent = `The correct answer was "${correctOpt}".`;
    }
}

btnQuizContinue.addEventListener('click', () => {
    if (lives <= 0) {
        showResults(false);
    } else if (currentQuizIndex < quizQuestions.length - 1) {
        currentQuizIndex++;
        loadQuizQuestion();
    } else {
        // Finished all questions
        showResults(true);
    }
});

btnBackFromQuiz.addEventListener('click', () => {
    if (confirm("End quiz? Progress won't be saved.")) {
        switchView('home');
    }
});

// ================== RESULTS MODULE ==================
function showResults(success) {
    const totalQ = quizQuestions.length;
    const finalScorePct = Math.round((score / totalQ) * 100);

    resultScoreEl.textContent = `${finalScorePct}%`;
    resultScoreEl.className = 'stat-num'; // reset

    let xpGained = 0;

    if (success && finalScorePct >= 60) {
        xpGained = 15 + score * 5; // Base XP + bonus per correct
        resultScoreEl.classList.add('text-green');

        // Update User Profile
        userProfile.xp += xpGained;

        // Update Progress if better than before
        if (finalScorePct > userProfile.progress[currentCategory]) {
            userProfile.progress[currentCategory] = finalScorePct;
        }

    } else {
        resultScoreEl.classList.add('text-red');
        xpGained = score * 2; // small consolation XP
        userProfile.xp += xpGained;
    }

    resultXpEl.textContent = `+${xpGained}`;

    saveProfile();
    updateHeaderStats();
    updateCategoryProgress();

    switchView('results');
}

btnReturnHome.addEventListener('click', () => {
    switchView('home');
});

// Start the app
init();
