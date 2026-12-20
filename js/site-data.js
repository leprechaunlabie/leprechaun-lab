/**
 * Leprechaun Lab - Dynamic Site Content Loader
 * Loads data from localStorage (admin preview) or data/content.json
 */
(function() {
  const STORAGE_KEY = 'leprechaun_lab_content';

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  const MAX_ANNOUNCEMENTS = 4;

  function shortDateLabel(dateStr, badgeStr) {
    if (!dateStr || !dateStr.trim()) return badgeStr || 'Upcoming Event';
    const firstPart = dateStr.split('·')[0].trim();
    return firstPart || dateStr.trim();
  }

  function renderAnnouncementCard(item, idx) {
    const article = document.createElement('article');
    article.className = 'announcement-card';
    if (item.id) article.id = item.id;
    const titleId = 'event-title-' + idx;
    article.setAttribute('aria-labelledby', titleId);

    const hasPoster = !!(item.posterUrl && item.posterUrl.trim());
    const pillText = shortDateLabel(item.date, item.badge);
    const posterHtml = hasPoster
      ? `<div class="announcement-poster-wrap">
          <img class="announcement-poster" src="${escapeHtml(item.posterUrl)}" width="800" height="1000" alt="${escapeHtml(item.title || 'Event Poster')}" loading="lazy">
          ${pillText ? `<span class="announcement-date-pill">${escapeHtml(pillText)}</span>` : ''}
        </div>`
      : `<div class="announcement-poster-wrap">
          ${pillText ? `<span class="announcement-date-pill">${escapeHtml(pillText)}</span>` : ''}
        </div>`;

    const hasText = !!(item.text && item.text.trim());
    const paragraphsHtml = hasText
      ? item.text.split(/\n\n+/).filter(p => p.trim()).map(p => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('')
      : '';

    const links = Array.isArray(item.links) ? item.links.filter(l => l && (l.label || l.url)) : [];
    const linksHtml = links.length > 0
      ? links.slice(0, 2).map(link => {
          const cls = link.primary ? 'btn btn-shine' : 'btn btn-outline';
          const target = link.url && link.url.startsWith('http') ? ' target="_blank" rel="noopener"' : '';
          return `<a class="${cls}" href="${escapeHtml(link.url || '#')}"${target}>${escapeHtml(link.label || 'Details')}</a>`;
        }).join('')
      : '';

    const primaryLink = links.find(l => l.primary) || links[0];
    const primaryBtnHtml = primaryLink
      ? `<a class="btn btn-shine" href="${escapeHtml(primaryLink.url || '#')}"${primaryLink.url && primaryLink.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${escapeHtml(primaryLink.label || 'Details')}</a>`
      : '';

    const detailsBtnHtml = (hasText || (item.date && item.date.length > 28) || (item.title && item.title.length > 26))
      ? `<button type="button" class="announcement-curtain-btn" data-curtain-open aria-expanded="false">Details ▲</button>`
      : '';

    article.innerHTML = `
      ${posterHtml}
      <div class="announcement-info">
        <div class="announcement-foot-head">
          <h3 class="announcement-title" id="${titleId}">${escapeHtml(item.title || 'Upcoming Event')}</h3>
          ${detailsBtnHtml}
        </div>
        <div class="announcement-links">${linksHtml}</div>
      </div>
      <div class="announcement-curtain" aria-hidden="true">
        <div class="announcement-curtain__header">
          <span class="announcement-curtain__badge">${escapeHtml(item.badge || 'Upcoming Event')}</span>
          <button type="button" class="announcement-curtain__close" data-curtain-close aria-label="Close details">&times;</button>
        </div>
        <div class="announcement-curtain__body">
          <h4 class="announcement-curtain__title">${escapeHtml(item.title || 'Upcoming Event')}</h4>
          ${item.date ? `<p class="announcement-curtain__date">${escapeHtml(item.date)}</p>` : ''}
          <div class="announcement-curtain__text">${paragraphsHtml}</div>
        </div>
        <div class="announcement-curtain__footer">
          ${primaryBtnHtml}
          <button type="button" class="announcement-curtain__back" data-curtain-close>Poster</button>
        </div>
      </div>
    `;

    return article;
  }

  function applyAnnouncements(data) {
    const eventsSection = document.getElementById('upcoming-events');
    const grid = document.getElementById('eventsGrid');

    // New multi-announcement array format (max 4 events)
    if (data && Array.isArray(data.announcements) && grid) {
      const activeItems = data.announcements
        .filter(item => item && item.enabled !== false)
        .slice(0, MAX_ANNOUNCEMENTS);

      if (activeItems.length === 0) {
        if (eventsSection) eventsSection.classList.add('is-hidden');
        grid.innerHTML = '';
        return;
      }

      if (eventsSection) eventsSection.classList.remove('is-hidden');
      grid.innerHTML = '';
      activeItems.forEach((item, idx) => {
        grid.appendChild(renderAnnouncementCard(item, idx));
      });
      grid.classList.toggle('events-grid--single', activeItems.length === 1);
      return;
    }

    // Legacy singular announcement format (updates #announcements alongside static #dj-camp)
    const announcement = data ? data.announcement : null;
    const section = document.getElementById('announcements');
    if (!section) return;

    if (!announcement || announcement.enabled === false) {
      section.classList.add('is-hidden');
      if (grid) grid.classList.add('events-grid--single');
      return;
    }

    section.classList.remove('is-hidden');
    if (grid) grid.classList.remove('events-grid--single');

    const badge = document.getElementById('announcementBadge');
    if (badge && announcement.badge) badge.textContent = announcement.badge;

    const date = document.getElementById('announcementDate');
    if (date && announcement.date) date.textContent = announcement.date;

    const datePill = document.getElementById('announcementDatePill');
    if (datePill) {
      datePill.textContent = shortDateLabel(announcement.date, announcement.badge);
    }

    const title = document.getElementById('announcementTitle');
    if (title && announcement.title) title.textContent = announcement.title;

    const curtainTitle = document.getElementById('announcementCurtainTitle');
    if (curtainTitle && announcement.title) curtainTitle.textContent = announcement.title;

    const textContainer = document.getElementById('announcementText');
    const detailsBtn = document.getElementById('announcementDetailsBtn');
    if (textContainer) {
      if (announcement.text && announcement.text.trim()) {
        const paragraphs = announcement.text.split(/\n\n+/).filter(p => p.trim());
        textContainer.innerHTML = paragraphs.map(p => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('');
        if (detailsBtn) detailsBtn.style.display = '';
      } else {
        textContainer.innerHTML = '';
      }
    }

    const poster = document.getElementById('announcementPoster');
    if (poster && announcement.posterUrl) {
      poster.src = announcement.posterUrl;
      poster.alt = announcement.title || 'Event Poster';
    }

    const linksContainer = document.getElementById('announcementLinks');
    const curtainFooter = document.getElementById('announcementCurtainFooter');
    if (Array.isArray(announcement.links) && announcement.links.length > 0) {
      if (linksContainer) {
        linksContainer.innerHTML = announcement.links.slice(0, 2).map(link => {
          const cls = link.primary ? 'btn btn-shine' : 'btn btn-outline';
          const target = link.url && link.url.startsWith('http') ? ' target="_blank" rel="noopener"' : '';
          return `<a class="${cls}" href="${escapeHtml(link.url)}"${target}>${escapeHtml(link.label)}</a>`;
        }).join('');
      }
      if (curtainFooter) {
        const primary = announcement.links.find(l => l.primary) || announcement.links[0];
        const target = primary.url && primary.url.startsWith('http') ? ' target="_blank" rel="noopener"' : '';
        curtainFooter.innerHTML = `<a class="btn btn-shine" href="${escapeHtml(primary.url)}"${target}>${escapeHtml(primary.label)}</a><button type="button" class="announcement-curtain__back" data-curtain-close>Poster</button>`;
      }
    }
  }

  function applySectionTexts(sections) {
    if (!sections) return;

    // Hero
    if (sections.hero) {
      const pos = document.querySelector('.positioning');
      if (pos && sections.hero.positioning) pos.textContent = sections.hero.positioning;
      const sub = document.querySelector('.hero-sub');
      if (sub && sections.hero.subtext) sub.textContent = sections.hero.subtext;
    }

    // DJ Rabbit
    if (sections.dj) {
      const role = document.querySelector('.role-line');
      if (role && sections.dj.role) role.textContent = sections.dj.role;
      const insta = document.querySelector('.founder-social');
      if (insta && sections.dj.instagram) insta.href = sections.dj.instagram;

      if (sections.dj.bio && Array.isArray(sections.dj.bio)) {
        const bioContent = document.querySelector('#djPanelBio, #dj-bio .accordion-content');
        if (bioContent) {
          bioContent.innerHTML = sections.dj.bio.map(p => `<p>${escapeHtml(p)}</p>`).join('');
        }
      }
    }

    // Contact
    if (sections.contact) {
      const phoneLink = document.querySelector('.contacts a[href^="tel:"]');
      if (phoneLink && sections.contact.phone) {
        phoneLink.innerHTML = `<svg class="ico" aria-hidden="true"><use href="#i-phone"/></svg>${escapeHtml(sections.contact.phone)}`;
        if (sections.contact.phoneUrl) phoneLink.href = sections.contact.phoneUrl;
      }

      const emailLink = document.querySelector('.contacts a[href^="mailto:"]');
      if (emailLink && sections.contact.email) {
        emailLink.innerHTML = `<svg class="ico" aria-hidden="true"><use href="#i-mail"/></svg>${escapeHtml(sections.contact.email)}`;
        emailLink.href = `mailto:${sections.contact.email}?subject=${encodeURIComponent(sections.contact.emailSubject || 'Event enquiry')}`;
      }

      const locItem = document.querySelector('.contacts span:has(use[href="#i-pin"]), .contacts li span');
      if (locItem && sections.contact.location) {
        locItem.innerHTML = `<svg class="ico" aria-hidden="true"><use href="#i-pin"/></svg>${escapeHtml(sections.contact.location)}`;
      }

      const instaLink = document.querySelector('.contacts a[href*="instagram"]');
      if (instaLink && (sections.contact.instagramUrl || sections.dj?.instagram)) {
        instaLink.href = sections.contact.instagramUrl || sections.dj.instagram;
      }
    }
  }

  function applyProjects(projects) {
    if (!Array.isArray(projects) || projects.length === 0) return;
    const slider = document.getElementById('projectsSlider');
    if (!slider) return;

    // Build project card elements
    const newCards = projects.map(proj => {
      const article = document.createElement('article');
      article.className = 'project-card';
      article.setAttribute('data-id', proj.id || '');
      article.innerHTML = `
        <h4>${escapeHtml(proj.title)}</h4>
        <p class="project-card__tag"><em>${escapeHtml(proj.tag || '')}</em></p>
        <details class="project-card__details">
          <summary class="link-more"><span class="btn-more__text">More</span> <span class="arrow" aria-hidden="true">▾</span></summary>
          <div class="project-card__body">
            <p>${escapeHtml(proj.description || '')}</p>
            ${proj.role ? `<p class="role">${escapeHtml(proj.role)}</p>` : ''}
          </div>
        </details>
      `;
      const details = article.querySelector('.project-card__details');
      const textSpan = article.querySelector('.btn-more__text');
      if (details && textSpan) {
        details.addEventListener('toggle', () => {
          textSpan.textContent = details.open ? 'Less' : 'More';
        });
      }
      return article;
    });

    if (window._updateProjectsCards) {
      window._updateProjectsCards(newCards);
    }
  }

  function applyArtists(artists) {
    if (!Array.isArray(artists) || artists.length === 0) return;
    const slider = document.getElementById('communitySlider');
    if (!slider) return;

    const newCards = artists.map(artist => {
      const article = document.createElement('article');
      article.className = 'artist-card' + (artist.isTba ? ' artist-card--tba' : '');
      article.setAttribute('data-id', artist.id || '');

      if (artist.isTba) {
        article.innerHTML = `
          <div class="artist-card__media">
            <div class="artist-card__avatar-placeholder" aria-hidden="true">
              <svg class="ico" aria-hidden="true"><use href="#i-notes"/></svg>
            </div>
          </div>
          <div class="artist-card__overlay">
            <div class="artist-card__info">
              <span class="artist-card__label">${escapeHtml(artist.status || 'Spot open')}</span>
              <h3 class="artist-card__name">${escapeHtml(artist.name || 'TBA')}</h3>
            </div>
          </div>
        `;
      } else {
        const avatarSrc = artist.avatar || 'images/artist-sandroo.svg';
        const isSvg = /\.svg(\?|$)/i.test(avatarSrc) || avatarSrc.startsWith('data:image/svg');
        const hasInsta = artist.instagram && artist.instagram !== '#';
        article.innerHTML = `
          <div class="artist-card__media">
            <img class="artist-card__portrait${isSvg ? ' artist-card__portrait--svg' : ''}" src="${escapeHtml(avatarSrc)}" width="480" height="600" alt="${escapeHtml(artist.name)} portrait" loading="lazy">
          </div>
          <div class="artist-card__overlay">
            <div class="artist-card__info">
              <span class="artist-card__label">${escapeHtml(artist.role || 'Artist')}</span>
              <h3 class="artist-card__name">${escapeHtml(artist.name)}</h3>
            </div>
            <div class="artist-card__socials">
              ${hasInsta ? `<a class="social" href="${escapeHtml(artist.instagram)}" target="_blank" rel="noopener" aria-label="${escapeHtml(artist.name)} on Instagram">
                <svg class="ico" aria-hidden="true"><use href="#i-instagram"/></svg>
              </a>` : `<span class="social social--muted" aria-hidden="true"><svg class="ico" aria-hidden="true"><use href="#i-instagram"/></svg></span>`}
            </div>
          </div>
        `;
      }
      return article;
    });

    if (window._updateCommunityCards) {
      window._updateCommunityCards(newCards);
    }
  }

  function applySponsors(sponsors) {
    if (!Array.isArray(sponsors) || sponsors.length === 0) return;
    const slider = document.getElementById('sponsorsSlider');
    if (!slider) return;

    const newCards = sponsors.map(s => {
      const article = document.createElement('article');
      article.className = 'sponsor-card' + (s.isPlaceholder ? ' sponsor-card--placeholder' : '');
      article.setAttribute('data-id', s.id || '');

      if (s.isPlaceholder) {
        article.innerHTML = `
          <div class="sponsor-card__stage">
            <div class="sponsor-card__stage-badges">
              <span class="sponsor-badge sponsor-badge--slot">${escapeHtml(s.badge || 'Available Spot')}</span>
            </div>
            <div class="sponsor-card__placeholder-icon" aria-hidden="true">
              <svg class="ico" aria-hidden="true"><use href="#i-crown"/></svg>
              <span class="sponsor-card__placeholder-caption">Your Brand Here</span>
            </div>
          </div>
          <div class="sponsor-card__footer">
            <div class="sponsor-card__meta">
              <h3 class="sponsor-card__name">${escapeHtml(s.name || 'Become Our Sponsor')}</h3>
              <p class="sponsor-card__tag">${escapeHtml(s.tag || 'Support a cultural project')}</p>
              ${s.role ? `<p class="sponsor-card__role">${escapeHtml(s.role)}</p>` : ''}
            </div>
            <a class="sponsor-card__action" href="${escapeHtml(s.ctaUrl || '#contact')}" aria-label="${escapeHtml(s.ctaText || 'Partner With Us')}">+</a>
          </div>
        `;
      } else {
        const logoScale = (typeof s.logoScale === 'number' && s.logoScale >= 40 && s.logoScale <= 200)
          ? (s.logoScale / 100).toFixed(2)
          : '1';
        const logoX = typeof s.logoOffsetX === 'number' ? Math.max(-80, Math.min(80, s.logoOffsetX)) : 0;
        const logoY = typeof s.logoOffsetY === 'number' ? Math.max(-60, Math.min(60, s.logoOffsetY)) : 0;
        const logoHtml = s.logo
          ? `<img class="sponsor-card__logo" style="--logo-x:${logoX}px;--logo-y:${logoY}px;--logo-scale:${logoScale};" src="${escapeHtml(s.logo)}" width="240" height="240" alt="${escapeHtml(s.name)} Logo" loading="lazy">`
          : `<div class="sponsor-card__placeholder-icon" aria-hidden="true"><svg class="ico" aria-hidden="true"><use href="#i-crown"/></svg></div>`;
        const hasWebsite = s.website && s.website !== '#';
        const stageLightness = typeof s.stageBgLightness === 'number' ? s.stageBgLightness : 6;
        const isLightStage = stageLightness >= 58;
        const stageStyle = s.stageBg ? ` style="background:${escapeHtml(s.stageBg)};"` : '';
        article.innerHTML = `
          <div class="sponsor-card__stage${isLightStage ? ' sponsor-card__stage--light' : ''}"${stageStyle}>
            <div class="sponsor-card__stage-badges">
              <span class="sponsor-badge">${escapeHtml(s.badge || 'Official Partner')}</span>
              ${s.stars ? `<span class="sponsor-stars">${escapeHtml(s.stars)}</span>` : ''}
            </div>
            ${logoHtml}
          </div>
          <div class="sponsor-card__footer">
            <div class="sponsor-card__meta">
              <h3 class="sponsor-card__name">${escapeHtml(s.name)}</h3>
              ${s.tag ? `<p class="sponsor-card__tag">${escapeHtml(s.tag)}</p>` : ''}
              ${s.role ? `<p class="sponsor-card__role">${escapeHtml(s.role)}</p>` : ''}
            </div>
            ${hasWebsite
              ? `<a class="sponsor-card__action" href="${escapeHtml(s.website)}" target="_blank" rel="noopener" aria-label="Visit ${escapeHtml(s.name)} website">↗</a>`
              : `<a class="sponsor-card__action" href="#contact" aria-label="Contact about ${escapeHtml(s.name)}">→</a>`}
          </div>
        `;
      }
      return article;
    });

    if (window._updateSponsorsCards) {
      window._updateSponsorsCards(newCards);
    }
  }

  function showAdminPreviewBanner() {
    if (document.getElementById('adminPreviewBanner')) return;
    const banner = document.createElement('div');
    banner.id = 'adminPreviewBanner';
    banner.style.cssText = 'position:fixed;bottom:1rem;right:1rem;z-index:99999;background:rgba(20,18,14,0.95);border:1.5px solid #f3c34c;color:#fff;padding:.65rem 1rem;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,0.7);display:flex;align-items:center;gap:.85rem;font-size:.85rem;font-family:sans-serif;max-width:calc(100vw - 2rem);box-sizing:border-box;flex-wrap:wrap;';
    banner.innerHTML = `
      <span style="color:#f3c34c;font-weight:700;">★ Admin Preview Active</span>
      <a href="admin.html" style="color:#f3c34c;text-decoration:underline;font-weight:600;">Edit in Admin</a>
      <button type="button" id="btnDiscardPreview" style="background:#332918;border:1px solid rgba(243,195,76,0.5);color:#fff;padding:.25rem .55rem;border-radius:6px;cursor:pointer;font-size:.8rem;">Reset</button>
    `;
    document.body.appendChild(banner);
    document.getElementById('btnDiscardPreview').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    });
  }

  // Load content
  function init() {
    const localContent = localStorage.getItem(STORAGE_KEY);
    if (localContent) {
      try {
        const data = JSON.parse(localContent);
        applyAnnouncements(data);
        applySectionTexts(data.sections);
        applyProjects(data.projects);
        applyArtists(data.artists);
        applySponsors(data.sponsors);
        showAdminPreviewBanner();
        return;
      } catch (e) {
        console.warn('Error reading local content:', e);
      }
    }

    // Fetch from data/content.json
    fetch('data/content.json?v=' + Date.now())
      .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(data => {
        applyAnnouncements(data);
        applySectionTexts(data.sections);
        applyProjects(data.projects);
        applyArtists(data.artists);
        applySponsors(data.sponsors);
      })
      .catch(err => {
        console.warn('Using embedded HTML content (content.json fetch error):', err);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
