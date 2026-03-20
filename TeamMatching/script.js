// State
let students = []; // Full list of objects { id, name, teamId (null if waiting) }
let teams = []; // List of team IDs
const MAX_TEAMS = 8;
let dragSourceId = null;

// DOM Elements
const teamsGrid = document.getElementById('teamsGrid');
const waitingListEl = document.getElementById('waitingList');
const waitingCountEl = document.getElementById('waitingCount');
const addTeamBtn = document.getElementById('addTeamBtn');
const screenshotBtn = document.getElementById('screenshotBtn');
const STORAGE_KEY = 'dooh_student_list';

// Init
setupEventListeners();
init();

async function init() {
    // 1. Try Server API (Integrated /api/students)
    try {
        const response = await fetch('/api/students?t=' + Date.now());
        if (response.ok) {
            const names = await response.json();
            if (names && names.length > 0) {
                setStudentsFromNames(names);
                // Sync storage for offline support
                localStorage.setItem(STORAGE_KEY, JSON.stringify(names));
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
                setStudentsFromNames(names);
                return;
            }
        } catch (e) {
            console.error('Storage parse error');
        }
    }

    // 3. Last Resort: Default List (If server and storage fail)
    const defaultList = `강리한\n김동석\n김민영\n김사윤\n김현진\n박성아\n배유찬\n백원석\n서성욱\n손승우\n유지원\n이건주\n장대한\n조성원\n최도희\n최민욱\n최승현\n허혁`;
    parseStudents(defaultList);
}

function setupEventListeners() {
    addTeamBtn.addEventListener('click', addNewTeam);
    if (screenshotBtn) screenshotBtn.addEventListener('click', saveTeamImage);

    document.addEventListener('dragover', (e) => {
        e.preventDefault();
    });

    waitingListEl.addEventListener('dragover', handleDragOver);
    waitingListEl.addEventListener('dragleave', handleDragLeave);
    waitingListEl.addEventListener('drop', (e) => handleDrop(e, 'waiting'));
}

function setStudentsFromNames(names) {
    students = names.map((name, index) => ({
        id: `student-${index}`,
        name: name,
        teamId: null
    }));
    renderAll();
}

function parseStudents(text) {
    const lines = text.split('\n');
    const names = [];
    lines.forEach(line => {
        let name = line.trim();
        name = name.replace(/^[-*•\d+\.]\s*/, '');
        if (name && !name.startsWith('#')) {
            names.push(name);
        }
    });
    setStudentsFromNames(names);
}

function addNewTeam() {
    if (teams.length >= MAX_TEAMS) {
        alert('최대 8팀까지만 생성할 수 있습니다.');
        return;
    }

    const teamId = `team-${Date.now()}`;
    teams.push(teamId);
    renderAll();
}

function removeTeam(teamId) {
    if (!confirm('팀을 삭제하시겠습니까? 팀원들은 대기 명단으로 이동합니다.')) return;

    // Move members back to waiting
    students.forEach(s => {
        if (s.teamId === teamId) s.teamId = null;
    });

    teams = teams.filter(id => id !== teamId);
    renderAll();
}

// Drag & Drop Handlers
function handleDragStart(e) {
    e.dataTransfer.setData('text/plain', e.target.dataset.id);
    e.target.classList.add('dragging');
    dragSourceId = e.target.dataset.id;
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
}

function handleDragOver(e) {
    e.preventDefault();
    const zone = e.target.closest('.team-card') || e.target.closest('.waiting-list');
    if (zone) zone.classList.add('drag-over');
}

function handleDragLeave(e) {
    const zone = e.target.closest('.team-card') || e.target.closest('.waiting-list');
    if (zone) zone.classList.remove('drag-over');
}

function handleDrop(e, targetTeamId) {
    e.preventDefault();
    const studentId = e.dataTransfer.getData('text/plain');
    const student = students.find(s => s.id === studentId);

    if (student) {
        // If dropping into specific position logic is needed, we need more complex sorting.
        // For now, simple append effectively puts them at the end.
        // If we want "first is leader", the render order matters.
        // We will just change the teamId, and the render order will be preserved 
        // if we didn't implement re-ordering within the team list.
        // But wait, the user said "Drag to make team". 
        // If we want to change order WITHIN a team to change leader, we need to handle drop target index.

        // Simplified Logic: 
        // 1. Change teamId
        // 2. If dropped on top of another student, insert before? 
        // For MVP, just appending to team is fine, but re-ordering is key for Leader logic.

        // Let's implement Reordering Check
        const dropTarget = e.target.closest('.student-item');

        student.teamId = targetTeamId === 'waiting' ? null : targetTeamId;

        // Moves to end by default due to render order if we don't swap.
        // To support "Bring to top = Leader", we need array re-ordering in `students` list or a separate order list.
        // Easy way: Remove from array and splice into new position? No, `students` is flat.

        // Better Loop: We render based on filtering `students`. Order in `students` array matters?
        // Let's rely on DOM order for complex re-ordering? No, we must update state.

        // *** Advanced Sorting Implementation ***
        // We will just put them at the end of the target team list in our internal state logic
        // But to allow "Becoming Leader", we need to allow dropping BEFORE the first element.

        // Let's Re-order the `students` array to reflect the visual order if possible.
        // Actually, easiest way is to re-assign the student to the team.
        // If user wants to change leader, they just drag the current leader OUT and back IN (to end) or specific sort.

        // Let's enable Sortable-like behavior later if needed. 
        // For now: Drop = Append to Team. 
        // To change leader: The user says "Top is leader". 
        // If I append, they become last. 
        // To make someone leader, the user must empty the team and put leader first? No inconvenient.

        // FIX: Let's simple "Click to Promote" or allow dropping ON a team header to prepend?
        // OR: Simple "Swap" logic?

        // Let's try simple append for V1. If target is 'waiting', it goes to waiting.
    }

    renderAll();
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
}

// Rendering
function renderAll() {
    // Render Teams Grid
    teamsGrid.innerHTML = '';

    if (teams.length === 0) {
        teamsGrid.innerHTML = `<div class="empty-placeholder"><p>+ 팀 추가 버튼을 눌러 시작하세요</p></div>`;
    } else {
        teams.forEach((teamId, index) => {
            const teamEl = document.createElement('div');
            teamEl.className = 'team-card';
            teamEl.dataset.teamId = teamId;

            // Header
            teamEl.innerHTML = `
                <div class="team-header">
                    <span class="team-title">TEAM ${index + 1}</span>
                    <button class="team-remove" onclick="removeTeam('${teamId}')">&times;</button>
                </div>
                <div class="team-members" data-team-id="${teamId}"></div>
            `;

            // Drop Zone Events
            const memberZone = teamEl.querySelector('.team-members');
            memberZone.addEventListener('dragover', handleDragOver);
            memberZone.addEventListener('dragleave', handleDragLeave);
            memberZone.addEventListener('drop', (e) => handleSpecificDrop(e, teamId));

            // Members
            const members = students.filter(s => s.teamId === teamId);
            members.forEach(member => {
                memberZone.appendChild(createStudentEl(member));
            });

            teamsGrid.appendChild(teamEl);
        });
    }

    // Render Waiting List
    waitingListEl.innerHTML = '';
    const waitingMembers = students.filter(s => s.teamId === null);
    waitingCountEl.textContent = waitingMembers.length;

    if (students.length > 0 && waitingMembers.length === 0) {
        waitingListEl.innerHTML = '<p class="placeholder-text">모든 학생이 팀에 배정되었습니다! 🎉</p>';
    } else if (students.length === 0) {
        waitingListEl.innerHTML = '<p class="placeholder-text">명단 파일을 불러와주세요</p>';
    } else {
        waitingMembers.forEach(member => {
            waitingListEl.appendChild(createStudentEl(member));
        });
    }
}

function createStudentEl(student) {
    const el = document.createElement('div');
    el.className = 'student-item';
    el.draggable = true;
    el.textContent = student.name;
    el.dataset.id = student.id;

    el.addEventListener('dragstart', handleDragStart);
    el.addEventListener('dragend', handleDragEnd);

    return el;
}

// Improved Drop Handler for Re-ordering (Basic Insert)
function handleSpecificDrop(e, teamId) {
    e.preventDefault();
    e.stopPropagation(); // Stop bubbling to container if nested

    const studentId = e.dataTransfer.getData('text/plain');
    const draggedStudent = students.find(s => s.id === studentId);
    if (!draggedStudent) return;

    // Logic: Remove from current position in array, insert at new position
    // We need to manage the ORDER in the `students` array or a separate structure.
    // Let's use `students` array order as the source of truth for "Leader" (first in filter).

    // 1. Remove from `students` array temp
    const currentIndex = students.indexOf(draggedStudent);
    students.splice(currentIndex, 1);

    // 2. Change teamId
    draggedStudent.teamId = teamId;

    // 3. Find drop target index
    // If dropped on another student, insert before them.
    const dropTargetEl = e.target.closest('.student-item');
    if (dropTargetEl) {
        const targetId = dropTargetEl.dataset.id;
        const targetIndex = students.findIndex(s => s.id === targetId);
        // Insert before target
        students.splice(targetIndex, 0, draggedStudent);
    } else {
        // Dropped in empty space of team -> Append to end of global array (will appear at end of filter)
        students.push(draggedStudent);
    }

    renderAll();
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
}

// Make removeTeam global
window.removeTeam = removeTeam;

// Image Export Logic (Canvas)
async function saveTeamImage() {
    if (teams.length === 0) {
        alert('생성된 팀이 없습니다.');
        return;
    }

    screenshotBtn.innerHTML = '📸 생성 중...';
    screenshotBtn.disabled = true;

    try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Layout Config
        const cardWidth = 300;
        const itemHeight = 45;
        const headerHeight = 120;
        const footerHeight = 60;
        const columnGap = 30;
        const rowGap = 40;
        const padding = 60;

        // Calculate Rows and Columns
        const maxCols = 3;
        const numCols = Math.min(teams.length, maxCols);
        const numRows = Math.ceil(teams.length / numCols);

        // Find max members for height
        let maxMembers = 0;
        teams.forEach(tid => {
            const count = students.filter(s => s.teamId === tid).length;
            if (count > maxMembers) maxMembers = count;
        });

        const effectiveCardHeight = 60 + (maxMembers * itemHeight); // header + members

        canvas.width = (numCols * cardWidth) + ((numCols - 1) * columnGap) + (padding * 2);
        canvas.height = headerHeight + (numRows * effectiveCardHeight) + ((numRows - 1) * rowGap) + padding + footerHeight;

        // 1. Background
        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, '#0f172a');
        gradient.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 2. Title
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 44px Pretendard, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🏆 Team Matching Results', canvas.width / 2, 80);

        // 3. Draw Teams
        teams.forEach((teamId, index) => {
            const col = index % maxCols;
            const row = Math.floor(index / maxCols);

            const x = padding + (col * (cardWidth + columnGap));
            const y = headerHeight + (row * (effectiveCardHeight + rowGap));

            // Card Background
            ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.lineWidth = 1;

            const r = 16;
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.lineTo(x + cardWidth - r, y);
            ctx.quadraticCurveTo(x + cardWidth, y, x + cardWidth, y + r);
            ctx.lineTo(x + cardWidth, y + effectiveCardHeight - r);
            ctx.quadraticCurveTo(x + cardWidth, y + effectiveCardHeight, x + cardWidth - r, y + effectiveCardHeight);
            ctx.lineTo(x + r, y + effectiveCardHeight);
            ctx.quadraticCurveTo(x, y + effectiveCardHeight, x, y + effectiveCardHeight - r);
            ctx.lineTo(x, y + r);
            ctx.quadraticCurveTo(x, y, x + r, y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Team Header
            ctx.fillStyle = '#6366f1';
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(x, y, cardWidth, 50, [16, 16, 0, 0]) : ctx.fillRect(x, y, cardWidth, 50);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 20px Pretendard, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`TEAM ${index + 1}`, x + (cardWidth / 2), y + 32);

            // Members
            const members = students.filter(s => s.teamId === teamId);
            ctx.textAlign = 'left';
            members.forEach((m, mIdx) => {
                const itemY = y + 80 + (mIdx * itemHeight);
                const isLeader = mIdx === 0;
                const emoji = isLeader ? '👑' : '👤';

                ctx.fillStyle = isLeader ? '#fbbf24' : '#94a3b8';
                ctx.font = '20px Pretendard, sans-serif';
                ctx.fillText(emoji, x + 25, itemY);

                ctx.fillStyle = isLeader ? '#ffffff' : '#e2e8f0';
                ctx.font = isLeader ? 'bold 18px Pretendard, sans-serif' : '500 18px Pretendard, sans-serif';
                ctx.fillText(m.name, x + 60, itemY);

                if (mIdx < members.length - 1) {
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
                    ctx.beginPath();
                    ctx.moveTo(x + 20, itemY + 15);
                    ctx.lineTo(x + cardWidth - 20, itemY + 15);
                    ctx.stroke();
                }
            });
        });

        // 4. Footer
        const now = new Date();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.font = '14px Pretendard, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Matching Date: ${now.toLocaleString()} | Team Matcher Intelligence`, canvas.width / 2, canvas.height - 30);

        // 5. Download
        const imageData = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = imageData;
        link.download = `TeamMatching_Result_${now.toISOString().split('T')[0]}.png`;
        link.click();

    } catch (err) {
        console.error(err);
        alert('이미지 생성 중 오류가 발생했습니다.');
    } finally {
        screenshotBtn.innerHTML = '📷 이미지로 저장';
        screenshotBtn.disabled = false;
    }
}
