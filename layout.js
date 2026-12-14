/**
 * Initializes the mobile navigation menu toggle functionality.
 * This function finds the necessary elements and adds the click listener.
 */
function initializeMobileMenu() {
    const navToggle = document.querySelector('.mobile-nav-toggle');
    const primaryNav = document.querySelector('.header-nav');

    // Check if the menu elements exist on the page
    if (navToggle && primaryNav) {
        navToggle.addEventListener('click', () => {
            // Toggle the visibility state on each click
            const isVisible = primaryNav.getAttribute('data-visible') === 'true';

            if (isVisible) {
                primaryNav.setAttribute('data-visible', false);
                navToggle.setAttribute('aria-expanded', false);
            } else {
                primaryNav.setAttribute('data-visible', true);
                navToggle.setAttribute('aria-expanded', true);
            }
        });
    }
}

/**
 * Fetches HTML content from a file and injects it into a specified element.
 * @param {string} elementId - The ID of the element to inject the HTML into.
 * @param {string} filePath - The path to the HTML file to load.
 * @param {function} [callback] - An optional function to run after the HTML is successfully loaded.
 */
function includeHTML(elementId, filePath, callback) {
    fetch(filePath)
        .then(response => {
            if (!response.ok) {
                throw new Error(`Failed to load ${filePath}: ${response.statusText}`);
            }
            return response.text();
        })
        .then(data => {
            const element = document.getElementById(elementId);
            if (element) {
                element.innerHTML = data;
                // If a callback function was provided, execute it now.
                if (callback) {
                    callback();
                }
            }
        })
        .catch(error => console.error('Error loading HTML:', error));
}


/**
 * Puts a "Show comments" button in place of each comment section.
 * The giscus script waits inside <template class="comments-embed">, so nothing
 * is requested from giscus.app or GitHub before the visitor clicks.
 */
function initializeComments() {
    document.querySelectorAll('template.comments-embed').forEach((template) => {
        const consent = document.createElement('div');
        consent.className = 'comments-consent';
        consent.innerHTML = `
            <p>Comments are provided by giscus and stored on GitHub. If you show them, your browser connects to
            giscus.app and GitHub, which receive your IP address and browser details.
            See the <a href="/datenschutz.html#english">privacy policy</a>.</p>
            <button type="button">Show comments</button>
            <p class="comments-error" role="alert"></p>`;
        template.after(consent);

        const button = consent.querySelector('button');
        const error = consent.querySelector('.comments-error');

        const showComments = () => {
            button.disabled = true;
            button.textContent = 'Loading comments…';
            error.textContent = '';

            const script = document.importNode(template.content, true).querySelector('script');
            script.addEventListener('load', () => consent.remove());
            script.addEventListener('error', () => {
                script.remove();
                button.disabled = false;
                button.textContent = 'Show comments';
                error.textContent = 'The comments could not be loaded. Please try again.';
            });
            template.after(script);
        };
        button.addEventListener('click', showComments);

        // Signing in to comment leads back here with ?giscus=…, so finish what the visitor started.
        if (new URLSearchParams(location.search).has('giscus')) showComments();
    });
}


// Main execution block that runs after the initial page is loaded
const sharedMarkupVersion = '20260826-3';

document.addEventListener('DOMContentLoaded', () => {
    initializeComments();

    // Load the header, and THEN initialize the mobile menu using the callback
    includeHTML('header-placeholder', `/header.html?v=${sharedMarkupVersion}`, () => {
        initializeMobileMenu();
    });

    // Load the footer and update the copyright year.
    includeHTML('footer-placeholder', `/footer.html?v=${sharedMarkupVersion}`, () => {
        // Dynamically update copyright year to "2025–currentYear"
        const currentYear = new Date().getFullYear();
        const el = document.getElementById('copyright-year');
        if (el && currentYear > 2025) {
            el.textContent = '2025\u2013' + currentYear;
        }
    });

    // Re-initialize share button functionality for the index page
    // Check if we are on a page that has share buttons
    if (document.querySelector('.share-button')) {
        document.addEventListener('click', (e) => {
            const shareButton = e.target.closest('.share-button');
            if (shareButton) {
                const card = shareButton.closest('.simulation-card');
                const title = card.querySelector('.card-title').textContent;
                const url = card.querySelector('.card-link').href;

                if (navigator.share) {
                    navigator.share({ title, text: `Explore this VisuPhy optics simulation: ${title}`, url });
                } else {
                    navigator.clipboard.writeText(url).then(() => alert('Link copied to clipboard!'));
                }
            }
        }, { capture: true }); // Use capture to ensure listener is ready for dynamically added elements
    }
});
