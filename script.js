// State
let students = [];

// DOM Elements
const listModal = document.getElementById('listModal');
const manageListBtn = document.getElementById('manageListBtn');
const closeListBtn = document.getElementById('closeListBtn');
const saveListBtn = document.getElementById('saveListBtn');
const loadBtn = document.getElementById('loadBtn');
const fileInput = document.getElementById('fileInput');
const listTextarea = document.getElementById('listTextarea');

// Constants
const STORAGE_KEY = 'dooh_student_list';

// Init
init();

function init() {
    loadFromStorage();
    setupEventListeners();
    updateLiveWidgets();
}

async function updateLiveWidgets() {
    try {
        const res = await fetch('/api/results');
        if (res.ok) {
            const data = await res.json();
            const voterCount = data.voters ? data.voters.length : 0;
            const widget = document.getElementById('voter-count-widget');
            if (widget) {
                widget.querySelector('span').textContent = `${voterCount}명`;
            }
        }
    } catch (e) {
        console.warn('Failed to update live widgets', e);
    }
}

function setupEventListeners() {
    manageListBtn.addEventListener('click', () => {
        updateTextarea();
        listModal.classList.remove('hidden');
    });

    closeListBtn.addEventListener('click', () => {
        listModal.classList.add('hidden');
    });

    saveListBtn.addEventListener('click', async () => {
        parseAndSetStudents(listTextarea.value);
        saveToStorage();

        // --- Added: Save to Server ---
        try {
            const response = await fetch('/api/save_students', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ names: students })
            });
            if (!response.ok) throw new Error('Server save failed');

            listModal.classList.add('hidden');
            alert('✅ 학생 명단이 서버에 저장되었습니다. 모든 도구에 즉시 반영됩니다.');
        } catch (err) {
            console.error(err);
            alert('⚠️ 서버 저장 중 오류가 발생했습니다. (LocalStorage에는 저장됨)');
            listModal.classList.add('hidden');
        }
    });

    loadBtn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            parseAndSetStudents(event.target.result);
            updateTextarea();
        };
        reader.readAsText(file);
    });
}

function loadFromStorage() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        try {
            students = JSON.parse(stored);
        } catch (e) {
            console.error('Failed to load students from storage');
            students = [];
        }
    } else {
        // Default if empty
        students = ["홍길동", "이순신", "유관순"];
    }
}

function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function parseAndSetStudents(text) {
    const lines = text.split('\n');
    students = [];
    lines.forEach(line => {
        let name = line.trim();
        name = name.replace(/^[-*•\d+\.]\s*/, ''); // Remove common markers
        if (name && !name.startsWith('#')) {
            students.push(name);
        }
    });
}

function updateTextarea() {
    listTextarea.value = students.join('\n');
}
