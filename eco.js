const SESSION_KEY = 'ecotrack_active_user_v1';
const VALID_EMAIL = 'ecotrack@gmail.com';
const VALID_PASSWORD = 'ecotrack';
const CATEGORIES = ['Organik', 'Plastik', 'Kertas', 'Kaca', 'Logam', 'Residu'];

const CATEGORY_TIPS = {
    Organik: 'Pisahkan sisa makanan/daun ke wadah kompos atau eco-enzyme agar tidak menimbulkan bau dan metana di TPA.',
    Plastik: 'Bilas kemasan plastik bersih & keringkan sebelum disetor ke bank sampah atau dropbox daur ulang.',
    Kertas: 'Lipat atau ratakan kardus dan kertas agar tidak memakan tempat dan tetap kering saat didaur ulang.',
    Kaca: 'Simpan botol/pecahan kaca di wadah terpisah yang aman agar tidak melukai petugas kebersihan.',
    Logam: 'Kumpulkan kaleng minuman/makanan bersih karena nilai daur ulang logam relatif tinggi.',
    Residu: 'Kurangi sampah residu dengan beralih ke barang guna ulang (reusable) dan kemasan isi ulang.'
};

// Elemen Auth & Views
const loginView = document.getElementById('loginView');
const appView = document.getElementById('appView');
const loginForm = document.getElementById('loginForm');
const loginEmailInput = document.getElementById('loginEmail');
const loginPasswordInput = document.getElementById('loginPassword');
const loginErrorEl = document.getElementById('loginError');
const userEmailDisplay = document.getElementById('userEmailDisplay');
const logoutBtn = document.getElementById('logoutBtn');

// Elemen Dashboard
const wasteForm = document.getElementById('wasteForm');
const wasteNoteInput = document.getElementById('wasteNote');
const wasteCategoryInput = document.getElementById('wasteCategory');
const wasteWeightInput = document.getElementById('wasteWeight');
const wasteDateInput = document.getElementById('wasteDate');

const totalAllWeightEl = document.getElementById('totalAllWeight');
const totalEntriesLabelEl = document.getElementById('totalEntriesLabel');
const todayWeightDisplayEl = document.getElementById('todayWeightDisplay');
const todayDateDisplayEl = document.getElementById('todayDateDisplay');
const topCategoryDisplayEl = document.getElementById('topCategoryDisplay');
const topCategoryWeightEl = document.getElementById('topCategoryWeight');

const categoryBreakdownEl = document.getElementById('categoryBreakdown');
const historyListEl = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

const periodBtns = document.querySelectorAll('.period-btn');
const periodTotalDisplayEl = document.getElementById('periodTotalDisplay');
const canvas = document.getElementById('wasteChart');
const ctx = canvas.getContext('2d');
const ecoTipsBoxEl = document.getElementById('ecoTipsBox');

const challengeForm = document.getElementById('challengeForm');
const targetInput = document.getElementById('targetInput');
const challengeStatusTextEl = document.getElementById('challengeStatusText');
const challengePercentTextEl = document.getElementById('challengePercentText');
const challengeProgressBarEl = document.getElementById('challengeProgressBar');
const challengeFeedbackEl = document.getElementById('challengeFeedback');

let currentUser = null;
let entries = [];
let dailyTarget = 500;
let activePeriod = 'daily';

function getTodayStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getUserDataKey(email) {
    return `ecotrack_data_${email.toLowerCase().trim()}`;
}

function formatWeight(grams) {
    if (grams >= 1000) return `${(grams / 1000).toFixed(2)} kg`;
    return `${grams} g`;
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function showLoginError(message) {
    loginErrorEl.textContent = message;
    loginErrorEl.classList.remove('hidden');
}

function hideLoginError() {
    loginErrorEl.textContent = '';
    loginErrorEl.classList.add('hidden');
}

// Alur 1: Sign In
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    hideLoginError();

    const email = loginEmailInput.value.trim().toLowerCase();
    const password = loginPasswordInput.value;

    if (email !== VALID_EMAIL || password !== VALID_PASSWORD) {
        showLoginError('Email atau password salah.');
        return;
    }

    localStorage.setItem(SESSION_KEY, JSON.stringify({ email, loggedInAt: Date.now() }));
    initAuthenticatedSession(email);
});

logoutBtn.addEventListener('click', () => {
    localStorage.removeItem(SESSION_KEY);
    currentUser = null;
    hideLoginError();
    appView.classList.add('hidden');
    loginView.classList.remove('hidden');
    loginForm.reset();
});

function initAuthenticatedSession(email) {
    currentUser = email;
    userEmailDisplay.textContent = email;
    wasteDateInput.value = getTodayStr();
    todayDateDisplayEl.textContent = `Tanggal: ${getTodayStr()}`;

    loadUserData(email);
    loginView.classList.add('hidden');
    appView.classList.remove('hidden');
    renderDashboard();
}

function loadUserData(email) {
    const raw = localStorage.getItem(getUserDataKey(email));
    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            entries = Array.isArray(parsed.entries) ? parsed.entries : [];
            dailyTarget = Number(parsed.dailyTarget) > 0 ? Number(parsed.dailyTarget) : 500;
            targetInput.value = dailyTarget;
            return;
        } catch {
            // fallback ke default
        }
    }

    const today = getTodayStr();
    entries = [
        { id: 1, note: 'Sisa kulit buah & sayur', category: 'Organik', weight: 220, date: today },
        { id: 2, note: 'Botol plastik air mineral', category: 'Plastik', weight: 110, date: today },
        { id: 3, note: 'Kardus paket', category: 'Kertas', weight: 150, date: today }
    ];
    dailyTarget = 500;
    targetInput.value = dailyTarget;
    saveUserData();
}

// Alur 3: Sistem menyimpan data
function saveUserData() {
    if (!currentUser) return;
    localStorage.setItem(
        getUserDataKey(currentUser),
        JSON.stringify({ entries, dailyTarget })
    );
}

// Alur 2: Memasukkan jenis sampah dan beratnya
wasteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const note = wasteNoteInput.value.trim();
    const category = wasteCategoryInput.value;
    const weight = parseInt(wasteWeightInput.value, 10);
    const date = wasteDateInput.value || getTodayStr();

    if (!note || isNaN(weight) || weight <= 0) return;

    entries.unshift({
        id: Date.now(),
        note,
        category,
        weight,
        date
    });

    saveUserData();
    renderDashboard();

    wasteNoteInput.value = '';
    wasteWeightInput.value = '';
    wasteNoteInput.focus();
});

historyListEl.addEventListener('click', (e) => {
    if (e.target.classList.contains('del-btn')) {
        const id = Number(e.target.dataset.id);
        entries = entries.filter((item) => item.id !== id);
        saveUserData();
        renderDashboard();
    }
});

clearHistoryBtn.addEventListener('click', () => {
    entries = [];
    saveUserData();
    renderDashboard();
});

// Switch Periode Grafik (Harian / Mingguan / Bulanan)
periodBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
        periodBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activePeriod = btn.dataset.period;
        renderDashboard();
    });
});

// Simpan Target Eco Challenge
challengeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = parseInt(targetInput.value, 10);
    if (isNaN(val) || val < 50) return;
    dailyTarget = val;
    saveUserData();
    renderDashboard();
});

// Alur 4 & 5: Dashboard, Grafik, Evaluasi & Eco Tips
function renderDashboard() {
    const today = getTodayStr();
    const totalAll = entries.reduce((sum, item) => sum + item.weight, 0);
    const todayTotal = entries
        .filter((item) => item.date === today)
        .reduce((sum, item) => sum + item.weight, 0);

    totalAllWeightEl.textContent = formatWeight(totalAll);
    totalEntriesLabelEl.textContent = `${entries.length} catatan tersimpan`;
    todayWeightDisplayEl.textContent = formatWeight(todayTotal);

    const byCategory = {};
    CATEGORIES.forEach((cat) => { byCategory[cat] = 0; });
    entries.forEach((item) => {
        byCategory[item.category] = (byCategory[item.category] || 0) + item.weight;
    });

    let topCat = '-';
    let topVal = 0;
    for (const [cat, val] of Object.entries(byCategory)) {
        if (val > topVal) {
            topVal = val;
            topCat = cat;
        }
    }

    if (topVal > 0) {
        topCategoryDisplayEl.textContent = topCat;
        topCategoryWeightEl.textContent = `Total ${formatWeight(topVal)}`;
    } else {
        topCategoryDisplayEl.textContent = '-';
        topCategoryWeightEl.textContent = 'Belum ada data';
    }

    renderClassification(byCategory);
    renderHistory();
    renderAnalyticsAndTips(byCategory);
    renderChallenge(todayTotal);
}

function renderClassification(byCategory) {
    categoryBreakdownEl.innerHTML = '';
    CATEGORIES.forEach((cat) => {
        const div = document.createElement('div');
        div.className = 'cat-chip';
        div.innerHTML = `<span>${cat}</span><strong>${formatWeight(byCategory[cat] || 0)}</strong>`;
        categoryBreakdownEl.appendChild(div);
    });
}

function renderHistory() {
    historyListEl.innerHTML = '';
    if (entries.length === 0) {
        historyListEl.innerHTML = '<li class="history-item"><span>Belum ada data sampah.</span></li>';
        return;
    }

    entries.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'history-item';
        li.innerHTML = `
      <div>
        <strong>${escapeHtml(item.note)}</strong>
        <span class="history-meta">${escapeHtml(item.category)} • ${escapeHtml(item.date)}</span>
      </div>
      <div class="history-right">
        <strong>${formatWeight(item.weight)}</strong>
        <button type="button" class="del-btn" data-id="${item.id}" title="Hapus">×</button>
      </div>
    `;
        historyListEl.appendChild(li);
    });
}

function getPeriodSeries(period) {
    const now = new Date();
    const labels = [];
    const values = [];

    if (period === 'daily') {
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(now.getDate() - i);
            const iso = d.toISOString().slice(0, 10);
            const shortLabel = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' });
            const sum = entries.filter((e) => e.date === iso).reduce((a, b) => a + b.weight, 0);
            labels.push(shortLabel);
            values.push(sum);
        }
    } else if (period === 'weekly') {
        for (let w = 3; w >= 0; w--) {
            const end = new Date(now);
            end.setDate(now.getDate() - w * 7);
            const start = new Date(end);
            start.setDate(end.getDate() - 6);
            const startIso = start.toISOString().slice(0, 10);
            const endIso = end.toISOString().slice(0, 10);

            const sum = entries
                .filter((e) => e.date >= startIso && e.date <= endIso)
                .reduce((a, b) => a + b.weight, 0);

            labels.push(`M-${4 - w}`);
            values.push(sum);
        }
    } else {
        for (let m = 5; m >= 0; m--) {
            const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
            const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const label = d.toLocaleDateString('id-ID', { month: 'short' });
            const sum = entries
                .filter((e) => e.date.startsWith(ym))
                .reduce((a, b) => a + b.weight, 0);

            labels.push(label);
            values.push(sum);
        }
    }

    return { labels, values };
}

function renderAnalyticsAndTips(byCategory = {}) {
    const { labels, values } = getPeriodSeries(activePeriod);
    const periodSum = values.reduce((a, b) => a + b, 0);
    periodTotalDisplayEl.textContent = formatWeight(periodSum);

    drawBarChart(labels, values);
    renderEcoTips(byCategory);
}

function drawBarChart(labels, values) {
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const padLeft = 44;
    const padRight = 16;
    const padTop = 20;
    const padBottom = 34;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    const maxVal = Math.max(...values, 100);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padLeft, padTop);
    ctx.lineTo(padLeft, padTop + chartH);
    ctx.lineTo(padLeft + chartW, padTop + chartH);
    ctx.stroke();

    const barSlot = chartW / labels.length;
    const barWidth = Math.min(42, barSlot * 0.55);

    ctx.font = '11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';

    labels.forEach((label, idx) => {
        const val = values[idx];
        const barH = (val / maxVal) * (chartH - 12);
        const x = padLeft + idx * barSlot + (barSlot - barWidth) / 2;
        const y = padTop + chartH - barH;

        ctx.fillStyle = val > 0 ? '#1b7a43' : '#d8e4dd';
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, Math.max(barH, 2), [6, 6, 0, 0]);
        ctx.fill();

        if (val > 0) {
            ctx.fillStyle = '#16211b';
            ctx.fillText(`${val}g`, x + barWidth / 2, y - 5);
        }

        ctx.fillStyle = '#54665d';
        ctx.fillText(label, x + barWidth / 2, padTop + chartH + 18);
    });
}

function renderEcoTips(byCategory) {
    const activeCategories = CATEGORIES.filter((cat) => (byCategory[cat] || 0) > 0);
    const totalAll = Object.values(byCategory).reduce((a, b) => a + b, 0);
    const nonOrganic = totalAll - (byCategory['Organik'] || 0);
    const nonOrganicPct = totalAll > 0 ? Math.round((nonOrganic / totalAll) * 100) : 0;

    if (totalAll === 0) {
        ecoTipsBoxEl.className = 'eco-tip-card';
        ecoTipsBoxEl.innerHTML = '<strong>Belum ada data untuk dievaluasi.</strong> Tambahkan catatan sampah agar EcoTrack dapat memberikan rekomendasi pengelolaan.';
        return;
    }

    const isHighNonOrg = nonOrganicPct >= 65;
    ecoTipsBoxEl.className = isHighNonOrg ? 'eco-tip-card alert' : 'eco-tip-card';

    const statusText = isHighNonOrg
        ? `Evaluasi: Sampah non-organik mencapai ${nonOrganicPct}% — prioritaskan pengurangan kemasan sekali pakai.`
        : `Evaluasi: Komposisi sampah terpantau (${100 - nonOrganicPct}% organik, ${nonOrganicPct}% non-organik).`;

    const tipsItems = activeCategories
        .map((cat) => `<li><strong>${cat}:</strong> ${CATEGORY_TIPS[cat]}</li>`)
        .join('');

    ecoTipsBoxEl.innerHTML = `
    <strong>${statusText}</strong>
    <ul>${tipsItems}</ul>
  `;
}

function renderChallenge(todayTotal = 0) {
    const pct = dailyTarget > 0 ? Math.round((todayTotal / dailyTarget) * 100) : 0;
    const clampedWidth = Math.min(100, pct);

    challengeStatusTextEl.textContent = `Hari ini: ${formatWeight(todayTotal)} dari target maks. ${formatWeight(dailyTarget)}`;
    challengePercentTextEl.textContent = `${pct}%`;
    challengeProgressBarEl.style.width = `${clampedWidth}%`;

    if (pct <= 100) {
        challengeProgressBarEl.classList.remove('over');
        challengeFeedbackEl.textContent = `Masih aman dalam batas target. Sisa kuota hari ini: ${formatWeight(Math.max(0, dailyTarget - todayTotal))}.`;
    } else {
        challengeProgressBarEl.classList.add('over');
        challengeFeedbackEl.textContent = `Melewati target harian sebesar ${formatWeight(todayTotal - dailyTarget)}. Coba kurangi sampah anorganik/residu besok.`;
    }
}

// Cek sesi login saat halaman dibuka
(function boot() {
    const savedSession = localStorage.getItem(SESSION_KEY);
    if (savedSession) {
        try {
            const { email } = JSON.parse(savedSession);
            if (email === VALID_EMAIL) {
                initAuthenticatedSession(email);
                return;
            }
        } catch {
            // abaikan
        }
    }
    loginView.classList.remove('hidden');
    appView.classList.add('hidden');
})();