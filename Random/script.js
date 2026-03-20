// State
let students = [];
let currentResults = []; // Store the latest shuffled list
let isAnimating = false;

// DOM Elements
const studentListEl = document.getElementById('studentList');
const shuffleBtn = document.getElementById('shuffleBtn');
const resultArea = document.getElementById('resultArea');
const resultListEl = document.getElementById('resultList');
const resetResultBtn = document.getElementById('resetResultBtn');
const screenshotBtn = document.getElementById('screenshotBtn');

const STORAGE_KEY = 'dooh_student_list';
const rouletteOverlay = document.getElementById('rouletteOverlay');
const rouletteWheel = document.getElementById('rouletteWheel');
const rouletteStatus = document.getElementById('rouletteStatus');

// Init
init();

async function init() {
    // 1. Try Server API (Integrated /api/students)
    try {
        const response = await fetch('/api/students?t=' + Date.now());
        if (response.ok) {
            const names = await response.json();
            if (names && names.length > 0) {
                students = names;
                renderList();
                // Sync storage for offline support
                localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
                return;
            }
        }
    } catch (e) {
        console.warn('Server API failed, falling back to storage/file');
    }

    // 2. Try LocalStorage (Secondary)
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        try {
            students = JSON.parse(stored);
            if (students.length > 0) {
                renderList();
                return;
            }
        } catch (e) {
            console.error('Storage parse error');
        }
    }

    // 3. Last Resort: Default List (If server and storage fail)
    const defaultList = `강리한\n김동석\n김민영\n김사윤\n김현진\n박성아\n배유찬\n백원석\n서성욱\n손승우\n유지원\n이건주\n장대한\n조성원\n최도희\n최민욱\n최승현\n허혁`;
    parseAndSetStudents(defaultList);
}

function parseAndSetStudents(text) {
    students = text.split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('#'))
        .map(line => line.replace(/^[-*•\d+\.]\s*/, ''));

    renderList();
}

// Event Listeners
shuffleBtn.addEventListener('click', randomizeOrder);
resetResultBtn.addEventListener('click', resetResult);
screenshotBtn.addEventListener('click', saveScreenshot);

// Event Listeners for manual load/edit removed as they are now in the Portal

function renderList() {
    studentListEl.innerHTML = '';
    students.forEach(name => {
        const chip = document.createElement('div');
        chip.className = 'chip';
        chip.textContent = name;
        studentListEl.appendChild(chip);
    });
    shuffleBtn.disabled = students.length < 2;
}

function randomizeOrder() {
    if (isAnimating || students.length < 2) return;
    isAnimating = true;
    shuffleBtn.disabled = true;
    startRoulette();
}

async function startRoulette() {
    rouletteOverlay.classList.remove('hidden');
    rouletteWheel.innerHTML = '';
    rouletteStatus.textContent = 'Deciding shuffle intensity...';

    const targetShuffleCount = Math.floor(Math.random() * 6) + 3; // 3 to 8
    const wheelNumbers = [];
    for (let i = 1; i <= 20; i++) wheelNumbers.push(Math.floor(Math.random() * 8) + 1);
    wheelNumbers[17] = targetShuffleCount;

    wheelNumbers.forEach(num => {
        const el = document.createElement('div');
        el.className = 'roulette-number';
        el.textContent = num;
        rouletteWheel.appendChild(el);
    });

    rouletteWheel.style.transition = 'none';
    rouletteWheel.style.transform = 'translateY(0)';
    rouletteWheel.offsetHeight;

    rouletteWheel.style.transition = 'transform 2.5s cubic-bezier(0.15, 0, 0.15, 1)';
    rouletteWheel.style.transform = `translateY(-${17 * 120}px)`;

    await new Promise(r => setTimeout(r, 3000));
    rouletteStatus.textContent = `Target: ${targetShuffleCount} shuffles!`;
    await new Promise(r => setTimeout(r, 1000));

    rouletteOverlay.classList.add('hidden');
    performShuffles(targetShuffleCount);
}

async function performShuffles(count) {
    let listToShuffle = [...students];
    for (let i = 0; i < count; i++) {
        shuffleBtn.querySelector('.btn-text').textContent = `SHUFFLING (${i + 1}/${count})...`;

        for (let j = listToShuffle.length - 1; j > 0; j--) {
            const k = Math.floor(Math.random() * (j + 1));
            [listToShuffle[j], listToShuffle[k]] = [listToShuffle[k], listToShuffle[j]];
        }

        currentResults = [...listToShuffle];
        renderVisualShuffle(listToShuffle);
        await new Promise(r => setTimeout(r, 400));

        confetti({
            particleCount: 20,
            spread: 50,
            origin: { y: 0.8 }
        });
    }

    showFinalResults(listToShuffle);
    isAnimating = false;
    shuffleBtn.disabled = false;
    shuffleBtn.querySelector('.btn-text').textContent = 'START SHUFFLE';
}

function renderVisualShuffle(list) {
    studentListEl.innerHTML = '';
    list.forEach(name => {
        const chip = document.createElement('div');
        chip.className = 'chip shuffling-item';
        chip.textContent = name;
        studentListEl.appendChild(chip);
    });
}

function showFinalResults(list) {
    currentResults = [...list];
    resultArea.classList.remove('hidden');
    resultListEl.innerHTML = '';

    list.forEach((name, index) => {
        const item = document.createElement('div');
        item.className = 'result-item';
        item.style.animationDelay = `${index * 0.1}s`;
        item.innerHTML = `<span class="rank">${index + 1}</span><span class="name">${name}</span>`;
        resultListEl.appendChild(item);
    });

    confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 }
    });
}

function resetResult() {
    resultArea.classList.add('hidden');
    resultListEl.innerHTML = '';
    renderList();
}

async function saveScreenshot() {
    if (isAnimating || currentResults.length === 0) return;

    const element = document.getElementById('resultArea');

    // Disable capture button during export
    screenshotBtn.disabled = true;
    screenshotBtn.textContent = '📸 EXPORTING...';

    try {
        const canvas = await html2canvas(element, {
            backgroundColor: '#0a0a0c',
            scale: 2,
            useCORS: true,
            logging: false,
            onclone: (clonedDoc) => {
                const items = clonedDoc.querySelectorAll('.result-item');
                items.forEach(item => {
                    item.style.animation = 'none';
                    item.style.opacity = '1';
                    item.style.transform = 'none';
                });
                const toIgnore = clonedDoc.querySelectorAll('[data-html2canvas-ignore]');
                toIgnore.forEach(el => el.style.display = 'none');
            }
        });

        const link = document.createElement('a');
        link.download = `Random_Result_${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    } catch (err) {
        console.error('Screenshot failed:', err);
        alert('이미지 저장에 실패했습니다.');
    } finally {
        screenshotBtn.disabled = false;
        screenshotBtn.textContent = '📷 SAVE IMAGE';
    }
}
