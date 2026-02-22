/* ============================================
   EVENT CREW – EVENTS JAVASCRIPT
   Event loading, filtering, detail rendering
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
    const isDetailPage = window.location.pathname.includes('event-detail');

    if (isDetailPage) {
        loadEventDetail();
    } else {
        loadEvents();
    }
});

/* --- Load & Render Events (events.html) --- */
async function loadEvents() {
    const grid = document.getElementById('events-grid');
    const tabs = document.querySelectorAll('.filter-tab');
    const noResults = document.getElementById('no-results');

    if (!grid) return;

    try {
        const response = await fetch('data/events.json');
        const events = await response.json();

        let activeFilter = 'all';

        function renderEvents(filter) {
            const filtered = filter === 'all'
                ? events
                : events.filter(e => e.status === filter);

            if (filtered.length === 0) {
                grid.innerHTML = '';
                if (noResults) noResults.style.display = 'block';
                return;
            }

            if (noResults) noResults.style.display = 'none';

            grid.innerHTML = filtered.map(event => createEventCard(event)).join('');

            // Add click handlers
            grid.querySelectorAll('.event-card').forEach(card => {
                card.addEventListener('click', () => {
                    const id = card.getAttribute('data-id');
                    window.location.href = `event-detail.html?id=${id}`;
                });
            });

            // Re-init scroll reveal for new cards
            const reveals = grid.querySelectorAll('.reveal');
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('revealed');
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1 });

            reveals.forEach(el => observer.observe(el));
        }

        // Tab click handlers
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                activeFilter = tab.getAttribute('data-filter');
                renderEvents(activeFilter);
            });
        });

        // Initial render
        renderEvents('all');

    } catch (error) {
        console.error('Failed to load events:', error);
        if (grid) {
            grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
          <p style="color: var(--grey-text);">Unable to load events. Please try again later.</p>
        </div>
      `;
        }
    }
}

/* --- Create Event Card HTML --- */
function createEventCard(event) {
    const date = formatDate(event.date);
    const badgeClass = `badge--${event.status}`;
    const badgeText = event.status === 'ongoing' ? 'Live Now' : event.status === 'upcoming' ? 'Upcoming' : 'Completed';
    const badgeDot = event.status === 'ongoing' ? '<span class="badge__dot"></span>' : '';

    return `
    <article class="event-card reveal" data-id="${event.id}">
      <div class="event-card__image">
        <img src="${event.posterImage}" alt="${event.name}" loading="lazy">
        <div class="event-card__badge">
          <span class="badge ${badgeClass}">${badgeDot}${badgeText}</span>
        </div>
      </div>
      <div class="event-card__body">
        <div class="event-card__date">${date}${event.time ? ' • ' + event.time : ''}</div>
        <h3 class="event-card__title">${event.name}</h3>
        <p class="event-card__desc">${event.shortDescription}</p>
        <div class="event-card__footer">
          <span class="event-card__venue">📍 ${event.venue || 'CU Campus'}</span>
          <span class="event-card__arrow">→</span>
        </div>
      </div>
    </article>
  `;
}

/* --- Load Event Detail (event-detail.html) --- */
async function loadEventDetail() {
    const container = document.getElementById('event-detail');
    if (!container) return;

    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get('id');

    if (!eventId) {
        container.innerHTML = '<p style="text-align:center; color: var(--grey-text);">No event specified.</p>';
        return;
    }

    try {
        const response = await fetch('data/events.json');
        const events = await response.json();
        const event = events.find(e => e.id === eventId);

        if (!event) {
            container.innerHTML = '<p style="text-align:center; color: var(--grey-text);">Event not found.</p>';
            return;
        }

        // Update page title
        document.title = `${event.name} – Event Crew`;

        const date = formatDate(event.date);
        const badgeClass = `badge--${event.status}`;
        const badgeText = event.status === 'ongoing' ? 'Live Now' : event.status === 'upcoming' ? 'Upcoming' : 'Completed';
        const badgeDot = event.status === 'ongoing' ? '<span class="badge__dot"></span>' : '';

        const highlightsHTML = event.highlights
            ? event.highlights.map(h => `<li class="event-detail__highlight-item">${h}</li>`).join('')
            : '';

        const galleryHTML = event.galleryImages
            ? event.galleryImages.map(img => `
          <div class="gallery-item" onclick="openLightbox('${img}')">
            <img src="${img}" alt="${event.name} gallery" loading="lazy">
            <div class="gallery-item__overlay">
              <span class="gallery-item__name">${event.name}</span>
            </div>
          </div>
        `).join('')
            : '';

        container.innerHTML = `
      <a href="events.html" class="back-btn">
        <span class="back-btn__icon">←</span> Back to Events
      </a>

      <div class="event-detail__banner reveal">
        <img src="${event.posterImage}" alt="${event.name}">
      </div>

      <div class="flex--between" style="flex-wrap: wrap; gap: 1rem; margin-bottom: 1.5rem;">
        <h1 style="font-size: clamp(1.8rem, 4vw, 2.5rem);">${event.name}</h1>
        <span class="badge ${badgeClass}">${badgeDot}${badgeText}</span>
      </div>

      <div class="event-detail__meta reveal">
        <div class="event-detail__meta-item">
          <span class="event-detail__meta-icon">📅</span>
          <span>${date}</span>
        </div>
        ${event.time ? `
        <div class="event-detail__meta-item">
          <span class="event-detail__meta-icon">🕐</span>
          <span>${event.time}</span>
        </div>` : ''}
        ${event.venue ? `
        <div class="event-detail__meta-item">
          <span class="event-detail__meta-icon">📍</span>
          <span>${event.venue}</span>
        </div>` : ''}
      </div>

      <p class="event-detail__description reveal">${event.fullDescription}</p>

      ${highlightsHTML ? `
      <div class="event-detail__highlights reveal">
        <h3>Event Highlights</h3>
        <ul class="event-detail__highlight-list">
          ${highlightsHTML}
        </ul>
      </div>` : ''}

      ${galleryHTML ? `
      <div class="event-detail__gallery reveal">
        <h3>Event Gallery</h3>
        <div class="gallery-grid">
          ${galleryHTML}
        </div>
      </div>` : ''}
    `;

        // Re-init scroll reveals
        const reveals = container.querySelectorAll('.reveal');
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        reveals.forEach(el => observer.observe(el));

    } catch (error) {
        console.error('Failed to load event detail:', error);
        container.innerHTML = '<p style="text-align:center; color: var(--grey-text);">Failed to load event details.</p>';
    }
}

/* --- Lightbox --- */
function openLightbox(src) {
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');

    if (lightbox && lightboxImg) {
        lightboxImg.src = src;
        lightbox.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
}

function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (lightbox) {
        lightbox.classList.remove('open');
        document.body.style.overflow = '';
    }
}

// Close lightbox on escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
});

/* --- Utility: Format Date --- */
function formatDate(dateStr) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString('en-IN', options);
}
