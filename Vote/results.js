let resultsChart = null;

// Init
init();

async function init() {
    await loadAndRenderResults();
}

async function loadAndRenderResults() {
    try {
        const res = await fetch('/api/results');
        const data = await res.json();

        // Hide Top 3 if no one voted
        const topThreeSection = document.getElementById('topThreeSection');
        if (data.voters.length === 0) {
            topThreeSection.style.display = 'none';
        } else {
            topThreeSection.style.display = 'block';
        }

        renderChart(data.results);
        renderRanking(data.results);
        renderVoters(data.voters);
    } catch (err) {
        console.error(err);
    }
}

function renderChart(data) {
    const ctx = document.getElementById('resultsChart').getContext('2d');

    if (resultsChart) resultsChart.destroy();

    resultsChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.map(d => d.name),
            datasets: [{
                label: '평균 점수',
                data: data.map(d => d.average),
                backgroundColor: data.map(d => {
                    if (d.average >= 8) return 'rgba(99, 102, 241, 0.8)'; // High: Indigo
                    if (d.average >= 5) return 'rgba(148, 163, 184, 0.6)'; // Mid: Slate/Gray
                    return 'rgba(244, 63, 94, 0.6)'; // Low: Rose/Red
                }),
                borderColor: data.map(d => {
                    if (d.average >= 8) return '#6366f1';
                    if (d.average >= 5) return '#94a3b8';
                    return '#f43f5e';
                }),
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    min: 0,
                    max: 10,
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    ticks: { color: '#94a3b8' }
                },
                x: {
                    ticks: {
                        color: '#94a3b8',
                        autoSkip: false // Don't skip names
                    },
                    grid: { display: false }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    enabled: true,
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    titleColor: '#fff',
                    bodyColor: '#38bdf8'
                }
            }
        }
    });
}

function renderRanking(data) {
    // Top 3
    const topThreeEl = document.getElementById('topThree');
    topThreeEl.innerHTML = '';

    const top3 = data.slice(0, 3);
    const podiumOrder = [top3[1], top3[0], top3[2]].filter(d => d);

    podiumOrder.forEach((d) => {
        const rank = data.findIndex(item => item.name === d.name) + 1;

        const pod = document.createElement('div');
        pod.className = `podium-card rank-${rank}`;
        pod.innerHTML = `
            <div class="podium-rank">${rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}</div>
            <div class="podium-name">${d.name}</div>
            <div class="podium-score">${d.average}점</div>
        `;
        topThreeEl.appendChild(pod);
    });

    // Table
    const tbody = document.querySelector('#resultsTable tbody');
    tbody.innerHTML = '';
    data.forEach((d, i) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${i + 1}</td>
            <td><strong>${d.name}</strong></td>
            <td>${d.average}</td>
        `;
        tbody.appendChild(tr);
    });
}

function renderVoters(voters) {
    const voterCountEl = document.getElementById('voterCount');
    const voterListEl = document.getElementById('voterList');

    if (!voterCountEl || !voterListEl) return;

    voterCountEl.textContent = voters.length;
    voterListEl.innerHTML = '';

    voters.forEach(voter => {
        const tag = document.createElement('span');
        tag.className = 'voter-tag';
        tag.textContent = voter;
        voterListEl.appendChild(tag);
    });
}
// Event Listeners
document.getElementById('screenshotBtn')?.addEventListener('click', saveResultsAsImage);

document.getElementById('resetVotesBtn')?.addEventListener('click', async () => {
    if (!confirm('🛑 모든 투표 기록을 초기화하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) return;

    try {
        const res = await fetch('/api/reset_votes', { method: 'POST' });
        if (res.ok) {
            alert('✨ 투표가 성공적으로 초기화되었습니다.');
            window.location.reload();
        } else {
            throw new Error('Reset failed');
        }
    } catch (err) {
        alert('초기화 중 오류 발생: ' + err.message);
    }
});

async function saveResultsAsImage() {
    const element = document.querySelector('.full-list.card');
    if (!element) return;

    const btn = document.getElementById('screenshotBtn');
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ EXPORTING...';

    try {
        const canvas = await html2canvas(element, {
            backgroundColor: '#0f172a', // Match var(--bg)
            scale: 2,
            useCORS: true,
            logging: false,
            onclone: (clonedDoc) => {
                // Ensure the captured element is clean
                const target = clonedDoc.querySelector('.full-list.card');
                if (target) {
                    target.style.background = '#0f172a';
                    target.style.padding = '40px';
                    target.style.borderRadius = '20px';
                    target.style.width = '1000px'; // Set a fixed width for consistent image aspect

                    // Add a title inside the captured area
                    const title = clonedDoc.createElement('h2');
                    title.textContent = 'VOTE RESULTS';
                    title.style.color = '#38bdf8';
                    title.style.textAlign = 'center';
                    title.style.marginBottom = '30px';
                    title.style.fontSize = '2.5rem';
                    target.prepend(title);
                }

                // Finalize other card styles in clone if needed
                const cards = clonedDoc.querySelectorAll('.card');
                cards.forEach(card => {
                    card.style.background = 'rgba(30, 41, 59, 0.9)';
                    card.style.backdropFilter = 'none';
                });
            }
        });

        const link = document.createElement('a');
        link.download = `Vote_Results_${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    } catch (err) {
        console.error('Final result capture failed:', err);
        alert('결과 이미지 저장에 실패했습니다.');
    } finally {
        btn.disabled = false;
        btn.textContent = originalText;
    }
}
