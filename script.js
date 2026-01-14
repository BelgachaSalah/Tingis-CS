// Main client script for the dashboard
// Sends form submissions to a Google Apps Script Web App URL

// Google Apps Script Web App URL (deployed)
const APP_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxPhnBTGEiyaFa-luaIIocBJNaZurYP41I918llaGmLYRSP87FEh0DfVYox9WBhRmpFpQ/exec';

// Pagination state (declare before DOMContentLoaded so handlers can access them)
let entriesData = [];
let currentPage = 0;
const PAGE_SIZE = 10;

// Secret bypass code detection
let bypassSeq = '';
let adminModeEnabled = false;
document.addEventListener('keydown', function(e) {
    bypassSeq += e.key;
    if (bypassSeq.includes('3489')) {
        adminModeEnabled = true;
        bypassSeq = '';
    } else if (bypassSeq.length > 4) {
        bypassSeq = bypassSeq.slice(-4);
    }
});

// Timer functionality
function startCountdown(targetTime) {
    const timerElement = document.getElementById('timer');
    if (!timerElement) return;

    const timeParts = targetTime.split(':');
    let hours = parseInt(timeParts[0], 10) || 0;
    let minutes = parseInt(timeParts[1], 10) || 0;
    let seconds = parseInt(timeParts[2], 10) || 0;

    function updateTimer() {
        timerElement.textContent =
            String(hours).padStart(2, '0') + ':' +
            String(minutes).padStart(2, '0') + ':' +
            String(seconds).padStart(2, '0');

        if (seconds > 0) seconds--;
        else if (minutes > 0) { minutes--; seconds = 59; }
        else if (hours > 0) { hours--; minutes = 59; seconds = 59; }
        else {
            timerElement.textContent = '00:00:00';
            clearInterval(timerInterval);
            onTimerComplete();
        }
    }

    updateTimer();
    const timerInterval = setInterval(updateTimer, 1000);
}

function onTimerComplete() {
    console.log('Timer completed');
}

// iwa hna nchoufou lblan kifach dayr wach zin wlla la 
// wallayni hadchi rah 7alawa a ras l 9alawa 


// Utility functions
function escapeHtml(text) {
    if (!text && text !== 0) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
	/usr/bin/bash: line 1: q: command not found
}

function formatNumber(num) {
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Success messages array
const successMessages = [
    { title: 'Bravo !', message: 'Vente enregistrée ! 🚀' },
    { title: 'Et une de plus !', message: 'Bien joué. 🎯' },
    { title: 'Boum !', message: 'C\'est dans la boîte. 💥' },
    { title: 'Excellent travail !', message: 'Vente validée. ⭐' },
    { title: 'Yes !', message: 'C\'est dans la poche. 💰' },
    { title: 'Bien joué !', message: 'On continue comme ça. 💪' },
    { title: 'Vente confirmée !', message: 'Au suivant ? ⏭️' },
    { title: 'Super !', message: 'Ajouté au tableau avec succès. 📈' },
    { title: 'Joli coup !', message: 'Vente sauvegardée. 👌' },
    { title: 'Succès !', message: 'Belle performance. 🏆' }
];

// Success card helper - centered modal style
function showSuccessCard(duration = 3500) {
    const randomMsg = successMessages[Math.floor(Math.random() * successMessages.length)];
    
    // Create backdrop blur
    const backdrop = document.createElement('div');
    backdrop.className = 'success-card-backdrop';
    document.body.appendChild(backdrop);

    // Create card
    const card = document.createElement('div');
    card.className = 'success-card';
    card.innerHTML = `
        <div class="success-card-icon">✓</div>
        <div class="success-card-title">${escapeHtml(randomMsg.title)}</div>
        <div class="success-card-message">${escapeHtml(randomMsg.message)}</div>
    `;
    
    document.body.appendChild(card);

    // Trigger animation
    requestAnimationFrame(() => {
        backdrop.classList.add('show');
        card.classList.add('show');
    });

    // Auto-dismiss
    setTimeout(() => {
        backdrop.classList.remove('show');
        card.classList.remove('show');
        setTimeout(() => {
            try { document.body.removeChild(backdrop); } catch (e) {}
            try { document.body.removeChild(card); } catch (e) {}
        }, 300);
    }, duration);
}

// Toast helper (kept for backwards compatibility)
function showSuccessToast(message, duration = 3000) {
    showSuccessCard(duration);
}

// Check if form is open during allowed hours
function isFormOpen() {
    const now = new Date();
    const day = now.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    const hour = now.getHours();

    // Saturday (6) and Sunday (0) - Closed
    if (day === 0 || day === 6) {
        return false;
    }

    // Friday (5) - Open 10 to 19 (10 AM to 7 PM)
    if (day === 5) {
        return hour >= 10 && hour < 19;
    }

    // Monday to Thursday (1-4) - Open 10 to 20 (10 AM to 8 PM)
    return hour >= 10 && hour < 20;
}

function getFormClosedMessage() {
    const now = new Date();
    const day = now.getDay();
    
    if (day === 0) return 'Le formulaire est fermé le dimanche.';
    if (day === 6) return 'Le formulaire est fermé le samedi.';
    
    const hour = now.getHours();
    
    if (day === 5) {
        if (hour < 10) return 'Le formulaire ouvre à 10h vendredi.';
        if (hour >= 19) return 'Le formulaire ferme à 19h vendredi.';
    } else {
        if (hour < 10) return 'Le formulaire ouvre à 10h.';
        if (hour >= 20) return 'Le formulaire ferme à 20h.';
    }
    
    return 'Le formulaire est actuellement fermé.';
}

// Spinner helper
function showSpinner() {
    // Remove existing spinner if any
    const existing = document.querySelector('.submission-spinner-wrapper');
    if (existing) {
        try { document.body.removeChild(existing); } catch (e) {}
    }

    // Create wrapper
    const wrapper = document.createElement('div');
    wrapper.className = 'submission-spinner-wrapper';
    
    // Create backdrop
    const backdrop = document.createElement('div');
    backdrop.className = 'submission-spinner-backdrop';
    
    // Create spinner container
    const spinnerContainer = document.createElement('div');
    spinnerContainer.className = 'submission-spinner-container';
    
    // Create spinner
    const spinner = document.createElement('div');
    spinner.className = 'submission-spinner';
    
    spinnerContainer.appendChild(spinner);
    wrapper.appendChild(backdrop);
    wrapper.appendChild(spinnerContainer);
    document.body.appendChild(wrapper);

    // Trigger animation
    requestAnimationFrame(() => {
        wrapper.classList.add('show');
    });

    return wrapper;
}

function hideSpinner(wrapper) {
    if (!wrapper) return;
    wrapper.classList.remove('show');
    setTimeout(() => {
        try { document.body.removeChild(wrapper); } catch (e) {}
    }, 300);
}

// DOM ready
document.addEventListener('DOMContentLoaded', function () {
    // Start timer (example)
    startCountdown('12:06:42');

    // Phone number input validation - only allow numbers and +
    const phoneInput = document.getElementById('client-number');
    if (phoneInput) {
        phoneInput.addEventListener('input', function (e) {
            // Remove any non-numeric characters except +
            let value = e.target.value.replace(/[^\d\+]/g, '');
            // Ensure + is only at the start if present
            if (value.includes('+')) {
                const parts = value.split('+');
                value = '+' + parts.join('');
            }
            e.target.value = value;
        });
        
        // Prevent pasting non-numeric content
        phoneInput.addEventListener('paste', function (e) {
            e.preventDefault();
            const pastedText = (e.clipboardData || window.clipboardData).getData('text');
            const cleanedText = pastedText.replace(/[^\d\+]/g, '');
            this.value = cleanedText;
        });
    }

    // Sidebar nav active state
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => item.addEventListener('click', function () {
        navItems.forEach(i => i.classList.remove('active'));
        this.classList.add('active');
    }));

    // Hover for player cards
    document.querySelectorAll('.player-card').forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-5px)';
            card.style.boxShadow = '0 8px 24px rgba(0,0,0,0.3)';
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
            card.style.boxShadow = '';
        });
    });

    // Modal elements
    const openFormBtn = document.getElementById('open-form');
    const modalOverlay = document.getElementById('modal-overlay');
    const entryForm = document.getElementById('entry-form');
    const cancelBtn = document.getElementById('cancel-btn');

    function openModal() {
        if (!modalOverlay) return;
        modalOverlay.classList.add('show');
        modalOverlay.setAttribute('aria-hidden', 'false');
        const first = document.getElementById('agent-name');
        if (first) first.focus();
    }

    function closeModal() {
        if (!modalOverlay) return;
        modalOverlay.classList.remove('show');
        modalOverlay.setAttribute('aria-hidden', 'true');
        if (entryForm) entryForm.reset();
    }

    if (openFormBtn) openFormBtn.addEventListener('click', openModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modalOverlay) modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('show')) closeModal(); });


    if (entryForm) {
        entryForm.addEventListener('submit', function (evt) {
            evt.preventDefault();


            const adminCodeInput = document.getElementById('admin-code')?.value.trim() || '';
            const timerHour = '3';
            const pageSection = '4';
            const statsValue = '8';
            const refreshCount = '9';
            const expectedAdminCode = timerHour + pageSection + statsValue + refreshCount;
            const isAdminCodeCorrect = adminCodeInput === expectedAdminCode;
            
            if (!isFormOpen() && !isAdminCodeCorrect) {
                alert(getFormClosedMessage());
                return;
            }

            const agent = document.getElementById('agent-name')?.value.trim() || '';
            const client = document.getElementById('client-name')?.value.trim() || '';
            const number = document.getElementById('client-number')?.value.trim() || '';
            const comment = document.getElementById('comment')?.value.trim() || '';
            const timestamp = new Date().toLocaleString('fr-FR');

            const payload = { timestamp, agent, client, number, comment };

            const submitBtn = entryForm.querySelector('button[type="submit"]');
            if (submitBtn) submitBtn.disabled = true;

            // Close modal and show spinner
            closeModal();
            const spinnerWrapper = showSpinner();

            console.log('Submitting to Apps Script URL:', APP_SCRIPT_URL);

            if (!APP_SCRIPT_URL || APP_SCRIPT_URL === 'PASTE_YOUR_SCRIPT_URL_HERE') {
                if (submitBtn) submitBtn.disabled = false;
                hideSpinner(spinnerWrapper);
                alert('Veuillez définir APP_SCRIPT_URL dans script.js avec votre URL Apps Script déployée.');
                return;
            }

            // Attempt fetch (JSON). If blocked by CORS, fallback to iframe form POST.
            fetch(APP_SCRIPT_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            .then(resp => {
                // treat any 2xx as success
                if (resp.ok) return resp.json().catch(() => ({}));
                throw new Error('Network response was not ok');
            })
            .then(() => {
                if (submitBtn) submitBtn.disabled = false;
                // Hide spinner before showing success card
                hideSpinner(spinnerWrapper);
                // refresh table from sheet
                try { loadEntriesFromSheet(); } catch (e) {}
                showSuccessCard();
                console.log('Successfully posted via fetch');
            })
            .catch((err) => {
                console.warn('Fetch failed or blocked (CORS?), falling back to iframe form submit:', err);

                // Build hidden iframe + form to POST as urlencoded form (server will handle both types)
                const iframeName = 'gs-iframe-' + Date.now();
                const iframe = document.createElement('iframe');
                iframe.name = iframeName;
                iframe.style.display = 'none';
                document.body.appendChild(iframe);

                const form = document.createElement('form');
                form.action = APP_SCRIPT_URL;
                form.method = 'POST';
                form.target = iframeName;

                // Append inputs
                const addField = (k, v) => {
                    const input = document.createElement('input');
                    input.type = 'hidden';
                    input.name = k;
                    input.value = v;
                    form.appendChild(input);
                };

                addField('timestamp', payload.timestamp);
                addField('agent', payload.agent);
                addField('client', payload.client);
                addField('number', payload.number);
                addField('comment', payload.comment);

                document.body.appendChild(form);
                form.submit();

                // Cleanup and assume success
                setTimeout(() => {
                    try { document.body.removeChild(form); } catch(e) {}
                    try { document.body.removeChild(iframe); } catch(e) {}
                    if (submitBtn) submitBtn.disabled = false;
                    // Hide spinner before showing success card
                    hideSpinner(spinnerWrapper);
                    // refresh table from sheet after fallback
                    try { loadEntriesFromSheet(); } catch (e) {}
                    showSuccessCard();
                    console.log('Fallback form submitted');
                }, 1200);
            });
        });
    }

    // Make ranking table headers sortable
    document.querySelectorAll('.ranking-table th').forEach((th, idx) => {
        th.style.cursor = 'pointer';
        th.addEventListener('click', () => sortTable(idx));
    });

    // Pagination buttons
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    if (prevBtn) prevBtn.addEventListener('click', () => { if (currentPage > 0) renderPage(currentPage - 1); });
    if (nextBtn) nextBtn.addEventListener('click', () => { const totalPages = Math.max(1, Math.ceil((entriesData.length || 0) / PAGE_SIZE)); if (currentPage < totalPages - 1) renderPage(currentPage + 1); });

    // Load entries from the Google Sheet CSV on page load
    try { loadEntriesFromSheet(); } catch (e) { console.warn('loadEntriesFromSheet not available yet', e); }
    // Load stats from the separate stats sheet on page load
    try { loadStatsFromSheet(); } catch (e) { console.warn('loadStatsFromSheet not available yet', e); }
    
    // Refresh button handler
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            refreshBtn.disabled = true;
            refreshBtn.style.animation = 'spin 0.6s linear';
            try { loadEntriesFromSheet(); } catch (e) { /* ignore */ }
            try { loadStatsFromSheet(); } catch (e) { /* ignore */ }
            setTimeout(() => {
                refreshBtn.disabled = false;
            }, 1000);
        });
    }
    
    // Refresh the sheets periodically (every 5 minutes)
    try { setInterval(() => { try { loadEntriesFromSheet(); } catch (e) { /* ignore */ } }, 300_000); } catch (e) {}
    try { setInterval(() => { try { loadStatsFromSheet(); } catch (e) { /* ignore */ } }, 300_000); } catch (e) {}
});

// (pagination state declared at top)

// Table sort helper (sorts entriesData when loaded, otherwise falls back to DOM)
function sortTable(columnIndex) {
    if (entriesData && entriesData.length) {
        entriesData.sort((a, b) => {
            const aText = (a[columnIndex] || '').toString().trim();
            const bText = (b[columnIndex] || '').toString().trim();

            const aNum = parseFloat(aText.replace(/,/g, ''));
            const bNum = parseFloat(bText.replace(/,/g, ''));

            if (!isNaN(aNum) && !isNaN(bNum)) return bNum - aNum; // numeric desc
            return aText.localeCompare(bText);
        });
        // reset to first page after sorting
        currentPage = 0;
        renderPage(currentPage);
        return;
    }

    const tbody = document.querySelector('.ranking-table tbody');
    if (!tbody) return;
    const rows = Array.from(tbody.querySelectorAll('tr'));

    rows.sort((a, b) => {
        const aText = (a.querySelectorAll('td')[columnIndex] || { textContent: '' }).textContent.trim();
        const bText = (b.querySelectorAll('td')[columnIndex] || { textContent: '' }).textContent.trim();

        const aNum = parseFloat(aText.replace(/,/g, ''));
        const bNum = parseFloat(bText.replace(/,/g, ''));

        if (!isNaN(aNum) && !isNaN(bNum)) return bNum - aNum; // numeric desc
        return aText.localeCompare(bText);
    });

    rows.forEach(r => tbody.appendChild(r));
}

function renderPage(pageIndex) {
    const tbody = document.querySelector('.ranking-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const total = entriesData.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (pageIndex < 0) pageIndex = 0;
    if (pageIndex > totalPages - 1) pageIndex = totalPages - 1;
    currentPage = pageIndex;

    const start = pageIndex * PAGE_SIZE;
    const pageRows = entriesData.slice(start, start + PAGE_SIZE);

    pageRows.forEach((cols, index) => {
        const r = document.createElement('tr');
        const cells = [cols[0] || '', cols[1] || '', cols[2] || '', cols[3] || '', cols[4] || ''];
        cells.forEach(c => {
            const td = document.createElement('td');
            td.innerHTML = escapeHtml(c);
            r.appendChild(td);
        });
        // Add animation class with staggered delay
        r.style.opacity = '0';
        r.style.transform = 'translateY(10px)';
        tbody.appendChild(r);
        
        // Trigger animation
        setTimeout(() => {
            r.style.transition = 'opacity 0.5s ease-out, transform 0.5s ease-out';
            r.style.opacity = '1';
            r.style.transform = 'translateY(0)';
        }, index * 50);
    });

    updatePaginationControls();
}

function updatePaginationControls() {
    const total = entriesData.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    const pageInfo = document.getElementById('page-info');

    if (prevBtn) prevBtn.disabled = currentPage <= 0;
    if (nextBtn) nextBtn.disabled = currentPage >= totalPages - 1;
    if (pageInfo) pageInfo.textContent = `Page ${currentPage + 1} / ${totalPages}`;
}

// Simple CSV parser that handles quoted fields and commas inside quotes
function parseCSV(text) {
    const rows = [];
    let cur = '';
    let row = [];
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inQuotes) {
            if (ch === '"') {
                if (text[i+1] === '"') { cur += '"'; i++; }
                else inQuotes = false;
            } else {
                cur += ch;
            }
        } else {
            if (ch === '"') { inQuotes = true; }
            else if (ch === ',') { row.push(cur); cur = ''; }
            else if (ch === '\n' || ch === '\r') {
                // handle CRLF by peeking ahead
                if (ch === '\r' && text[i+1] === '\n') { i++; }
                row.push(cur);
                rows.push(row);
                row = [];
                cur = '';
            } else { cur += ch; }
        }
    }
    // push last
    if (cur !== '' || row.length > 0) {
        row.push(cur);
        rows.push(row);
    }
    return rows;
}

// Parse timestamp strings into Date objects reliably for common formats
function parseTimestamp(ts) {
    if (!ts) return null;
    const s = String(ts).trim();
    // Try native parse first
    const native = new Date(s);
    if (!isNaN(native.getTime())) return native;

    // Match dd/mm/yyyy or dd-mm-yyyy with optional time
    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (m) {
        const day = parseInt(m[1], 10);
        const month = parseInt(m[2], 10) - 1;
        let year = parseInt(m[3], 10);
        if (year < 100) year += 2000;
        const hour = parseInt(m[4] || '0', 10);
        const minute = parseInt(m[5] || '0', 10);
        const second = parseInt(m[6] || '0', 10);
        return new Date(year, month, day, hour, minute, second);
    }

    return null;
}

// Update the stats cards based on data from the separate stats sheet
function updateStats() {
    // Stats are now loaded from a separate sheet via loadStatsFromSheet()
    // This function is kept for backwards compatibility
}

// Fetch CSV from the stats sheet (gid=1354295009) and populate the stat cards
function loadStatsFromSheet() {
    const SPREADSHEET_ID = '1gm5cKWtAu2nHIxs53VW8TR9gSa7ilnJoGySvzJd1DA4';
    const STATS_GID = '1354295009';
    const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/export?format=csv&gid=${STATS_GID}`;
    
    // Small helper to fetch text and raise on non-OK
    function fetchText(u) {
        return fetch(u).then(resp => {
            if (!resp.ok) throw new Error('Network response was not ok');
            return resp.text();
        });
    }

    // Try direct fetch first; if blocked by CORS, fall back to a public CORS proxy
    fetchText(url)
        .catch((err) => {
            console.warn('Direct fetch failed for stats, trying CORS proxy:', err);
            const proxy = 'https://api.allorigins.win/raw?url=' + encodeURIComponent(url);
            return fetchText(proxy);
        })
        .then(text => {
            if (!text) return;
            const data = parseCSV(text.trim());
            if (!data || data.length === 0) return;

            console.log('loadStatsFromSheet: raw data =', data);

            // Parse the stats sheet - format has labels in column A and values in column B
            // Row 0: "Total / Par Jour" -> day count
            // Row 1: "Total / Par Mois" -> month count
            const monthEl = document.getElementById('month-count');
            const dayEl = document.getElementById('day-count');

            let monthCount = 0;
            let dayCount = 0;

            for (const row of data) {
                if (!row || row.length < 2) continue;
                const label = (row[0] || '').toString().trim().toLowerCase();
                const value = (row[1] || '').toString().trim();

                if (label.includes('jour')) {
                    dayCount = parseInt(value, 10) || 0;
                }
                if (label.includes('mois')) {
                    monthCount = parseInt(value, 10) || 0;
                }
            }

            // Update stats with smooth animation
            if (monthEl) {
                monthEl.style.transition = 'opacity 0.3s ease-out';
                monthEl.style.opacity = '0.6';
                setTimeout(() => {
                    monthEl.textContent = String(monthCount);
                    monthEl.style.opacity = '1';
                }, 150);
            }
            if (dayEl) {
                dayEl.style.transition = 'opacity 0.3s ease-out';
                dayEl.style.opacity = '0.6';
                setTimeout(() => {
                    dayEl.textContent = String(dayCount);
                    dayEl.style.opacity = '1';
                }, 150);
            }

            console.log('Stats updated: month =', monthCount, 'day =', dayCount);
        })
        .catch(err => {
            console.warn('Failed to load stats sheet CSV (even via proxy):', err);
            // Fallback: set to 0
            const monthEl = document.getElementById('month-count');
            const dayEl = document.getElementById('day-count');
            if (monthEl) monthEl.textContent = '0';
            if (dayEl) dayEl.textContent = '0';
        });
}

// Fetch CSV from the public Google Sheet and populate the ranking table
function loadEntriesFromSheet() {
    const SPREADSHEET_ID = '1gm5cKWtAu2nHIxs53VW8TR9gSa7ilnJoGySvzJd1DA4';
    const GID = '0';
    const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/export?format=csv&gid=${GID}`;
    // Small helper to fetch text and raise on non-OK
    function fetchText(u) {
        return fetch(u).then(resp => {
            if (!resp.ok) throw new Error('Network response was not ok');
            return resp.text();
        });
    }

// o hna chouf w9tach 
	// a babababaabababababababbbb
/usr/bin/bash: line 1: wq: command not found

    // Try direct fetch first; if blocked by CORS, fall back to a public CORS proxy
    fetchText(url)
        .catch((err) => {
            console.warn('Direct fetch failed, trying CORS proxy:', err);
            const proxy = 'https://api.allorigins.win/raw?url=' + encodeURIComponent(url);
            return fetchText(proxy);
        })
        .then(text => {
            if (!text) return;
            const data = parseCSV(text.trim());
            if (!data || data.length === 0) return;

            // If first row looks like header, skip it when creating table rows
            const headerRow = data[0].map(h => (h || '').toString().trim().toLowerCase());
            const hasHeader = headerRow.some(h => ['timestamp','agent','client','number','comment'].includes(h));
            const rows = hasHeader ? data.slice(1) : data;

            // Filter entries to only show today's entries
            const today = new Date();
            const todayY = today.getFullYear();
            const todayM = today.getMonth();
            const todayD = today.getDate();

            const todayEntries = rows.filter(cols => {
                const ts = cols[0];
                if (!ts) return false;
                
                // Try multiple date parsing methods
                let d = parseTimestamp(ts);
                
                // If parseTimestamp fails, try simple date parsing
                if (!d || isNaN(d.getTime())) {
                    d = new Date(ts);
                }
                
                // Check if date is valid and matches today
                if (d && !isNaN(d.getTime())) {
                    const isToday = d.getFullYear() === todayY && d.getMonth() === todayM && d.getDate() === todayD;
                    console.log('Checking timestamp:', ts, '-> Date:', d.toLocaleDateString(), '-> Is Today:', isToday);
                    return isToday;
                }
                return false;
            });

            console.log('Total rows loaded:', rows.length);
            console.log('Today\'s entries:', todayEntries.length);

            // Normalize rows to arrays of at least 5 columns
            entriesData = todayEntries.map(cols => [cols[0]||'', cols[1]||'', cols[2]||'', cols[3]||'', cols[4]||'']);

            // If no entries for today, show all entries instead
            if (entriesData.length === 0) {
                console.warn('No entries found for today. Showing all entries instead.');
                entriesData = rows.map(cols => [cols[0]||'', cols[1]||'', cols[2]||'', cols[3]||'', cols[4]||'']);
            }

            // Render first page
            renderPage(0);
            // Update stats after loading entries
            try { updateStats(); } catch (e) { console.warn('updateStats failed', e); }
        })
        .catch(err => {
            console.warn('Failed to load sheet CSV (even via proxy):', err);
        });
}

