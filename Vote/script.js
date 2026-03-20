// State
let students = [];
let userVotes = {}; // { studentName: score }

// DOM Elements
const voteSection = document.getElementById('voteSection');
const studentCardsEl = document.getElementById('studentCards');
const voterNameInput = document.getElementById('voterName');
const submitVoteBtn = document.getElementById('submitVoteBtn');

// Init
init();

async function init() {
    setupEventListeners();
    await fetchStudents();
}

function setupEventListeners() {
    voterNameInput.addEventListener('input', validateForm);
    submitVoteBtn.addEventListener('click', submitVote);
}

async function fetchStudents() {
    const STORAGE_KEY = 'dooh_student_list';
    try {
        // 1. Try Server API (Integrated /api/students)
        const response = await fetch('/api/students?t=' + Date.now());
        if (response.ok) {
            const names = await response.json();
            if (names && names.length > 0) {
                students = names;
                renderStudentCards();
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
            const names = JSON.parse(stored);
            if (names.length > 0) {
                students = names;
                renderStudentCards();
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
    const lines = text.split('\n');
    students = [];
    lines.forEach(line => {
        let name = line.trim();
        name = name.replace(/^[-*•\d+\.]\s*/, '');
        if (name && !name.startsWith('#')) {
            students.push(name);
        }
    });
    renderStudentCards();
}

function renderStudentCards() {
    studentCardsEl.innerHTML = '';
    userVotes = {};
    students.forEach(name => {
        userVotes[name] = 5;
        const card = document.createElement('div');
        card.className = 'student-card';
        card.innerHTML = `
            <h3>${name}</h3>
            <div class="score-slider-container">
                <input type="range" min="0" max="10" value="5" class="score-slider">
                <span class="score-display">5점</span>
            </div>
        `;
        const slider = card.querySelector('.score-slider');
        const display = card.querySelector('.score-display');
        slider.addEventListener('input', (e) => {
            const val = e.target.value;
            display.textContent = `${val}점`;
            userVotes[name] = parseInt(val);
            validateForm();
        });
        studentCardsEl.appendChild(card);
    });
    validateForm();
}

function validateForm() {
    const nameFilled = voterNameInput.value.trim().length > 0;
    const allVoted = Object.keys(userVotes).length === students.length && students.length > 0;
    submitVoteBtn.disabled = !(nameFilled && allVoted);
}

async function submitVote() {
    const voter = voterNameInput.value.trim();
    if (!voter) return;

    const payload = {
        voter: voter,
        scores: userVotes
    };

    submitVoteBtn.disabled = true;
    submitVoteBtn.textContent = '🚀 투표 전송 중...';

    try {
        const res = await fetch('/api/vote', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            alert('🎉 투표가 성공적으로 완료되었습니다!');
            window.location.reload();
        } else if (res.status === 403) {
            alert('❌ 동일한 이름으로 이미 투표하셨습니다.');
            submitVoteBtn.disabled = false;
            submitVoteBtn.textContent = '🚀 투표 결과 전송하기';
        } else {
            throw new Error('Vote submission failed');
        }
    } catch (err) {
        alert('오류가 발생했습니다: ' + err.message);
        submitVoteBtn.disabled = false;
        submitVoteBtn.textContent = '🚀 투표 결과 전송하기';
    }
}

