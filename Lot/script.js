document.addEventListener('DOMContentLoaded', () => {
    const rouletteRail = document.getElementById('rouletteRail');
    const drawBtn = document.getElementById('drawBtn');
    const countInput = document.getElementById('countInput');
    const resultOverlay = document.getElementById('resultOverlay');
    const winnerList = document.getElementById('winnerList');
    const closeResult = document.getElementById('closeResult');
    const spinSfx = document.getElementById('spinSfx');
    const winSfx = document.getElementById('winSfx');
    const liveWinnerList = document.getElementById('liveWinnerList');

    let students = [];
    const CARD_WIDTH = 160;
    const STORAGE_KEY = 'dooh_student_list';

    async function init() {
        // 1. Try Server API (Integrated /api/students)
        try {
            const response = await fetch('/api/students?t=' + Date.now());
            if (response.ok) {
                const names = await response.json();
                if (names && names.length > 0) {
                    students = names;
                    setupRoulette(students);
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
                    setupRoulette(students);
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
            .map(s => s.trim())
            .filter(s => s && !s.startsWith('#'));

        if (students.length === 0) {
            console.warn('Student list is empty.');
            return;
        }

        setupRoulette(students);
    }

    // Event Listeners for manual load/edit removed as they are now in the Portal

    function setupRoulette(list) {
        rouletteRail.innerHTML = '';
        // Create a long rail for infinite-feeling spin
        const displayList = [...list, ...list, ...list, ...list, ...list];
        displayList.forEach(name => {
            const card = document.createElement('div');
            card.className = 'student-card';
            card.textContent = name;
            rouletteRail.appendChild(card);
        });
    }

    async function draw() {
        const count = parseInt(countInput.value) || 1;
        if (count > students.length) {
            alert(`학생 수가 부족합니다. (최대 ${students.length}명)`);
            return;
        }

        drawBtn.disabled = true;
        liveWinnerList.innerHTML = ''; // Clear previous live results

        // Clone student list to manage winners without repeats in one session
        let availableStudents = [...students];
        const winners = [];

        for (let i = 0; i < count; i++) {
            spinSfx.currentTime = 0;
            spinSfx.play();

            // Pick one winner for this loop
            const randomIndex = Math.floor(Math.random() * availableStudents.length);
            const winner = availableStudents.splice(randomIndex, 1)[0];
            winners.push(winner);

            // Roulette animation for THIS winner
            const railCards = Array.from(rouletteRail.children);
            const middleIndex = Math.floor(railCards.length / 2);
            // Search for winner in cards
            const targetIndex = railCards.findIndex((card, idx) => idx > middleIndex && card.textContent === winner);

            const offset = -(targetIndex * CARD_WIDTH) - (CARD_WIDTH / 2);

            rouletteRail.style.transition = 'transform 2.5s cubic-bezier(0.15, 0, 0.15, 1)';
            rouletteRail.style.transform = `translateX(${offset}px)`;

            // Wait for THIS spin to finish (2.5s spin + 0.5s pause)
            await new Promise(resolve => setTimeout(resolve, 3000));

            // Show intermediate result
            const winnerCard = document.createElement('div');
            winnerCard.className = 'live-winner-card';
            winnerCard.textContent = winner;
            liveWinnerList.appendChild(winnerCard);

            // Subtle confetti for each winner
            confetti({
                particleCount: 40,
                spread: 60,
                origin: { y: 0.7 }
            });

            // Reset position subtly for next spin if more to go
            if (i < count - 1) {
                rouletteRail.style.transition = 'none';
                rouletteRail.style.transform = 'translateX(0)';
                // Force reflow
                rouletteRail.offsetHeight;
            }
        }

        // Final result summary
        setTimeout(() => {
            showResult(winners);
            drawBtn.disabled = false;
        }, 500);
    }

    function showResult(winners) {
        winSfx.play();
        winnerList.innerHTML = '';
        winners.forEach(name => {
            const card = document.createElement('div');
            card.className = 'winner-card';
            card.textContent = name;
            winnerList.appendChild(card);
        });

        resultOverlay.classList.remove('hidden');

        // Fireworks effect
        const duration = 3 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

        function randomInRange(min, max) {
            return Math.random() * (max - min) + min;
        }

        const interval = setInterval(function () {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);
            confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
            confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
        }, 250);
    }

    drawBtn.addEventListener('click', draw);
    closeResult.addEventListener('click', () => {
        resultOverlay.classList.add('hidden');
        // Reset roulette position subtly
        rouletteRail.style.transition = 'none';
        rouletteRail.style.transform = 'translateX(0)';
    });

    init();
});
