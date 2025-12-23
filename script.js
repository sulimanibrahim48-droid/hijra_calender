document.addEventListener('DOMContentLoaded', () => {
    updateDate();
});

function updateDate() {
    const today = new Date();

    // Format Gregorian Date
    const gregorianOptions = { year: 'numeric', month: 'numeric', day: 'numeric' };
    const gregorianFormatter = new Intl.DateTimeFormat('ar-SA', gregorianOptions); // Ensure Arabic numerals
    const gregorianString = gregorianFormatter.format(today); // e.g. "٢٠٢٣/٧/١٩" or similar depending on browser

    // Clean up Gregorian if needed (sometimes it uses slashes)
    // Let's use custom formatting to match requested dash format
    const gDate = today.getDate();
    const gMonth = today.getMonth() + 1;
    const gYear = today.getFullYear();


    // Format Hijri Date
    // Using Intl.DateTimeFormat for 'ar-SA-u-ca-islamic-umalqura'
    const hijriFormatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric'
    });

    const hijriParts = hijriFormatter.formatToParts(today);
    let hDay, hMonth, hYear;

    hijriParts.forEach(part => {
        if (part.type === 'day') hDay = part.value;
        if (part.type === 'month') hMonth = part.value;
        if (part.type === 'year') hYear = part.value;
    });

    // We need the month index (0-11) to get data from months.js
    // The hMonth from Intl is usually in Arabic numerals if locale is 'ar'
    // Let's parse it to integer to use as index. 
    // Wait, Intl 'ar-SA-u-nu-latn' can force latin digits for easier parsing, then convert back for display?
    // Or just Map Arabic numerals.

    const hijriFormatterLatn = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
        month: 'numeric'
    });
    const hMonthIndex = parseInt(hijriFormatterLatn.format(today)) - 1; // 0-based index

    // Get current month info
    const currentMonthData = hijriMonthsData[hMonthIndex];

    // Update DOM
    const hijriDisplay = document.getElementById('hijri-date');
    const gregorianDisplay = document.getElementById('gregorian-date');
    const monthName = document.getElementById('month-name');
    const monthDesc = document.getElementById('month-description');

    // Requested Format: DD-MM-YYYY
    // Using Arabic numerals for Hijri is standard for "ar-SA" locale.

    // Construct Hijri String: Day - Month - Year
    // Note: RTL layout might visually swap them, but logically we put them in order.
    // Use HTML entity &ndash; or similar for separator

    hijriDisplay.textContent = `${hDay} - ${hMonth} - ${hYear}`;
    gregorianDisplay.textContent = `${gDate}-${gMonth}-${gYear} م`;

    if (currentMonthData) {
        monthName.textContent = currentMonthData.name;
        monthDesc.textContent = currentMonthData.description;
    }

    // Initialize Modal Events
    setupModal(hDay, hMonthIndex, hYear);
}

function setupModal(currentDay, currentMonthIndex, currentYear) {
    const modal = document.getElementById('month-modal');
    const btn = document.getElementById('show-month-btn');
    const closeBtn = document.querySelector('.close-modal');

    // Remove old listeners to prevent duplicates if updateDate is called multiple times
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);

    const newCloseBtn = closeBtn.cloneNode(true);
    closeBtn.parentNode.replaceChild(newCloseBtn, closeBtn);

    newBtn.addEventListener('click', () => {
        renderCalendarGrid(currentDay, currentMonthIndex, currentYear);
        modal.classList.remove('hidden');
    });

    newCloseBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
    });

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.add('hidden');
        }
    });
}

function renderCalendarGrid(currentDayStr, currentMonthIndex, currentYearStr) {
    const grid = document.getElementById('calendar-grid');
    const modalTitle = document.getElementById('modal-month-title');
    grid.innerHTML = '';

    // Convert current Hijri year string to integer if possible, usually it's in Arabic numerals.
    // For calculation we rely on the gregorian date iteration to find the days.

    // We need to find the start of this Hijri month.
    // Since we don't have a direct "Hijri Date" object constructor, we iterate.

    // 1. Find the 1st day of this Hijri month.
    // Strategy: Go back from today day by day until Hijri day is 1.
    // Note: currentDayStr is in Arabic or Local digits. Let's get the numeric value.

    const today = new Date();
    // Helper to get raw Hijri parts
    const getHijriParts = (date) => {
        const f = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
            day: 'numeric', month: 'numeric', year: 'numeric'
        });
        const parts = f.formatToParts(date);
        return {
            day: parseInt(parts.find(p => p.type === 'day').value),
            month: parseInt(parts.find(p => p.type === 'month').value),
            year: parseInt(parts.find(p => p.type === 'year').value)
        };
    };

    const currentHijri = getHijriParts(today);
    // Adjust currentMonthIndex (0-based) to 1-based for comparison
    const targetMonth = currentHijri.month;

    // Find Date object for 1st of this month
    let searchDate = new Date(today);
    // Approximate move back: (currentDay - 1) days
    searchDate.setDate(searchDate.getDate() - (currentHijri.day - 1));

    // Verify and adjust if needed (in case of length differences, though usually stable enough locally)
    let searchHijri = getHijriParts(searchDate);
    while (searchHijri.day !== 1) {
        searchDate.setDate(searchDate.getDate() - 1);
        searchHijri = getHijriParts(searchDate);
    }

    // Now searchDate is the 1st of the Hijri month.
    // What day of week is it? 0=Sun, 1=Mon...
    const startDayOfWeek = searchDate.getDay();

    // Update Title
    modalTitle.textContent = `شهر ${hijriMonthsData[currentMonthIndex].name} ${currentYearStr}`;

    // Render Empty Slots
    for (let i = 0; i < startDayOfWeek; i++) {
        const div = document.createElement('div');
        div.className = 'calendar-day empty';
        grid.appendChild(div);
    }

    // Render Days
    // We need to know length of month (29 or 30).
    // Loop forward until month changes.
    let dIterator = new Date(searchDate);
    let dayCount = 1;
    let currentProcessingHijri = getHijriParts(dIterator);

    while (currentProcessingHijri.month === targetMonth) {
        const div = document.createElement('div');
        div.className = 'calendar-day';

        // Use Arabic numerals for display
        div.textContent = currentProcessingHijri.day.toLocaleString('ar-SA');

        // Highlight today
        if (currentProcessingHijri.day === currentHijri.day) {
            div.classList.add('today-marker');
        }

        grid.appendChild(div);

        // Next Day
        dIterator.setDate(dIterator.getDate() + 1);
        currentProcessingHijri = getHijriParts(dIterator);
        dayCount++;

        // Safety break
        if (dayCount > 35) break;
    }
}
