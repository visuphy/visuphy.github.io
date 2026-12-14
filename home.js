document.addEventListener('DOMContentLoaded', () => {
    const heroLogo = document.querySelector('.hero-logo');
    const startLogoAnimation = () => heroLogo?.classList.add('logo-ready');

    if (document.readyState === 'complete') {
        startLogoAnimation();
    } else {
        window.addEventListener('load', startLogoAnimation, { once: true });
    }

    const buttons = [...document.querySelectorAll('.filter-button')];
    const cards = [...document.querySelectorAll('.tool-card')];
    const emptyState = document.querySelector('.filter-empty');
    const searchInput = document.querySelector('#simulation-search');
    let activeFilter = 'all';

    const updateCards = () => {
        const query = searchInput?.value.trim().toLowerCase() || '';
        let visibleCount = 0;

        cards.forEach((card) => {
            const categories = card.dataset.category.split(' ');
            const matchesFilter = activeFilter === 'all' || categories.includes(activeFilter);
            const matchesSearch = !query || card.textContent.toLowerCase().includes(query);
            const show = matchesFilter && matchesSearch;
            card.hidden = !show;
            if (show) visibleCount += 1;
        });

        if (emptyState) {
            emptyState.hidden = visibleCount !== 0;
            emptyState.textContent = query
                ? `No simulations match “${searchInput.value.trim()}”.`
                : 'No simulations match this category.';
        }
    };

    buttons.forEach((button) => {
        button.addEventListener('click', () => {
            activeFilter = button.dataset.filter;

            buttons.forEach((item) => {
                const isActive = item === button;
                item.classList.toggle('active', isActive);
                item.setAttribute('aria-pressed', String(isActive));
            });
            updateCards();
        });
    });

    searchInput?.addEventListener('input', updateCards);
    searchInput?.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && searchInput.value) {
            searchInput.value = '';
            updateCards();
        }
    });

    document.addEventListener('keydown', (event) => {
        const target = event.target;
        const isTyping = target instanceof Element && target.matches('input, textarea, [contenteditable="true"]');
        if (event.key === '/' && !isTyping) {
            event.preventDefault();
            searchInput?.focus();
        }
    });

    const dateFormatter = new Intl.DateTimeFormat('en', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });

    // Dates come from our own server, so visitors' browsers never contact GitHub.
    // scripts/update_last_updated.py refreshes the file once a day.
    const showUpdateDates = async () => {
        let dates = {};
        try {
            const response = await fetch('/last-updated.json', { cache: 'no-cache' });
            if (!response.ok) throw new Error(`Server returned ${response.status}`);
            dates = await response.json();
        } catch (error) {
            console.warn('Could not load update dates', error);
        }

        document.querySelectorAll('.tool-meta[data-repo]').forEach((meta) => {
            const updated = meta.querySelector('.last-updated');
            if (!updated) return;

            const isoDate = dates[meta.dataset.repo];
            if (!isoDate) {
                updated.textContent = 'Last updated: unavailable';
                return;
            }
            updated.dateTime = isoDate;
            updated.textContent = `Last updated: ${dateFormatter.format(new Date(isoDate))}`;
        });
    };
    showUpdateDates();
});
