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

    document.querySelectorAll('.tool-meta[data-repo]').forEach(async (meta) => {
        const repo = meta.dataset.repo;
        const updated = meta.querySelector('.last-updated');
        if (!repo || !updated) return;

        try {
            const response = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=30`);
            if (!response.ok) throw new Error(`GitHub returned ${response.status}`);

            const commits = await response.json();
            if (!Array.isArray(commits) || commits.length === 0) {
                throw new Error('No commits found');
            }

            const realCommit = commits.find((commit) =>
                !commit.commit.message.includes('[skip-update]')
            ) || commits[0];
            const isoDate = realCommit.commit?.committer?.date || realCommit.commit?.author?.date;
            if (!isoDate) throw new Error('No commit date found');

            const date = new Date(isoDate);
            updated.dateTime = isoDate;
            updated.textContent = `Last updated: ${dateFormatter.format(date)}`;
        } catch (error) {
            updated.textContent = 'Last updated: unavailable';
            console.warn(`Could not load update date for ${repo}`, error);
        }
    });
});
