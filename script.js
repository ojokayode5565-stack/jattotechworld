/**
 * JATTO TECH WORLD - OFFICIAL SCRIPT
 * Hero Picture Slider + Image Accordion Testimonials + Conversational Enquiry Wizard + Supabase Integration
 * Official Contacts: Call: 08073638878 | WhatsApp: 09020960415
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Menu Drawer
  initMobileDrawer();

  // 2. 4-Second Hero Carousel Slider
  initHeroCarousel();

  // 3. Professional Image Accordion Testimonials (Static + Supabase Live Sync)
  initTestimonialAccordion();

  // 4. FAQ Accordion
  initFaqAccordion();

  // 5. Conversational Enquiry Wizard (Persists to Supabase + WhatsApp/Email/Ticket)
  initConversationalWizard();

  // 6. Dynamic Promo Highlight (Optional Supabase override)
  loadDynamicPromoContent();

  // 7. Dynamic Year
  const currentYearSpan = document.getElementById('currentYear');
  if (currentYearSpan) {
    currentYearSpan.textContent = new Date().getFullYear();
  }
});

/* ==========================================================================
   1. MOBILE DRAWER NAVIGATION
   ========================================================================== */
function initMobileDrawer() {
  const mobileToggle = document.getElementById('mobileToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const mobileDrawerOverlay = document.getElementById('mobileDrawerOverlay');
  const drawerClose = document.getElementById('drawerClose');
  const drawerLinks = document.querySelectorAll('.drawer-link');

  function openDrawer() {
    if (mobileDrawer) mobileDrawer.classList.add('open');
    if (mobileDrawerOverlay) mobileDrawerOverlay.classList.add('open');
    if (mobileToggle) mobileToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    if (mobileDrawer) mobileDrawer.classList.remove('open');
    if (mobileDrawerOverlay) mobileDrawerOverlay.classList.remove('open');
    if (mobileToggle) mobileToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  if (mobileToggle) {
    mobileToggle.addEventListener('click', openDrawer);
  }

  if (drawerClose) {
    drawerClose.addEventListener('click', closeDrawer);
  }

  if (mobileDrawerOverlay) {
    mobileDrawerOverlay.addEventListener('click', closeDrawer);
  }

  drawerLinks.forEach(link => {
    link.addEventListener('click', closeDrawer);
  });
}

/* ==========================================================================
   2. 4-SECOND HERO CAROUSEL SLIDER (TOUCH SWIPE + AUTO PROGRESS)
   ========================================================================== */
function initHeroCarousel() {
  const slides = document.querySelectorAll('.carousel-slide');
  const dots = document.querySelectorAll('.carousel-dot');
  const prevBtn = document.getElementById('carouselPrevBtn');
  const nextBtn = document.getElementById('carouselNextBtn');
  const progressBar = document.getElementById('carouselProgressBar');
  const carouselContainer = document.getElementById('heroCarousel');

  if (!slides.length) return;

  let currentSlide = 0;
  const totalSlides = slides.length;
  const SLIDE_DURATION = 4000;
  let slideTimer = null;
  let isPaused = false;

  function updateSlide(index) {
    if (index >= totalSlides) {
      currentSlide = 0;
    } else if (index < 0) {
      currentSlide = totalSlides - 1;
    } else {
      currentSlide = index;
    }

    slides.forEach((slide, i) => {
      slide.classList.toggle('active', i === currentSlide);
    });

    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === currentSlide);
    });

    if (progressBar) {
      progressBar.classList.remove('animate');
      void progressBar.offsetWidth;
      progressBar.classList.add('animate');
    }
  }

  function startTimer() {
    stopTimer();
    slideTimer = setInterval(() => {
      if (!isPaused) {
        updateSlide(currentSlide + 1);
      }
    }, SLIDE_DURATION);
  }

  function stopTimer() {
    if (slideTimer) {
      clearInterval(slideTimer);
      slideTimer = null;
    }
  }

  function nextSlide() {
    updateSlide(currentSlide + 1);
    startTimer();
  }

  function prevSlide() {
    updateSlide(currentSlide - 1);
    startTimer();
  }

  if (nextBtn) nextBtn.addEventListener('click', nextSlide);
  if (prevBtn) prevBtn.addEventListener('click', prevSlide);

  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      const targetIndex = parseInt(dot.getAttribute('data-index'), 10);
      updateSlide(targetIndex);
      startTimer();
    });
  });

  if (carouselContainer) {
    carouselContainer.addEventListener('mouseenter', () => { isPaused = true; });
    carouselContainer.addEventListener('mouseleave', () => { isPaused = false; });

    let touchStartX = 0;
    let touchEndX = 0;

    carouselContainer.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    carouselContainer.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      const diffX = touchEndX - touchStartX;
      if (Math.abs(diffX) > 40) {
        if (diffX < 0) {
          nextSlide();
        } else {
          prevSlide();
        }
      }
    }, { passive: true });
  }

  updateSlide(0);
  startTimer();
}

/* ==========================================================================
   3. PROFESSIONAL IMAGE ACCORDION TESTIMONIALS (CLICK TO EXPAND + SUPABASE)
   ========================================================================== */
function bindAccordionEvents(container) {
  const panels = container.querySelectorAll('.accordion-panel');
  if (!panels.length) return;

  panels.forEach(panel => {
    const trigger = panel.querySelector('.accordion-trigger');
    if (!trigger) return;

    trigger.addEventListener('click', () => {
      const isAlreadyOpen = panel.classList.contains('is-open');

      panels.forEach(p => {
        p.classList.remove('is-open');
        const btn = p.querySelector('.accordion-trigger');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });

      if (!isAlreadyOpen || window.innerWidth > 900) {
        panel.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

function renderStarsHtml(rating) {
  const count = Math.max(1, Math.min(5, Number(rating) || 5));
  let html = '';
  for (let i = 0; i < count; i++) {
    html += '<i class="fa-solid fa-star" aria-hidden="true"></i>';
  }
  return html;
}

async function initTestimonialAccordion() {
  const container = document.getElementById('testimonialAccordion');
  if (!container) return;

  bindAccordionEvents(container);

  if (!window.JTW || !window.JTW.getClient) return;
  const sb = window.JTW.getClient();
  if (!sb) return;

  try {
    const { data, error } = await sb
      .from('testimonials')
      .select('*')
      .eq('is_published', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error || !data || !data.length) return;

    const esc = window.JTW.escapeHtml;
    container.innerHTML = data.map((item, idx) => {
      const isOpen = idx === 0;
      const rawImg = item.image_url || 'assets/proofs/proof 1.webp';
      const imgUrl = (window.JTW && window.JTW.assetUrl) ? window.JTW.assetUrl(rawImg) : rawImg;
      const imgAlt = item.image_alt || `${item.customer_name} - ${item.title}`;
      const metaLine = [item.location, item.service_tag].filter(Boolean).join(' - ');

      return `
        <article class="accordion-panel${isOpen ? ' is-open' : ''}">
          <button type="button" class="accordion-trigger" aria-expanded="${isOpen ? 'true' : 'false'}">
            <span class="accordion-plus-badge" aria-hidden="true"><i class="fa-solid fa-plus"></i></span>
            <div class="accordion-media">
              <img src="${esc(imgUrl)}" alt="${esc(imgAlt)}" loading="${idx === 0 ? 'eager' : 'lazy'}" />
              <div class="accordion-collapsed-bar">
                <span class="accordion-collapsed-name">${esc(item.customer_name)}</span>
                <span class="accordion-collapsed-tag">${esc(item.service_tag || item.title)}</span>
              </div>
            </div>
            <div class="accordion-content-panel">
              <div class="proof-stars">
                ${renderStarsHtml(item.rating)}
                <span class="verified-tag"><i class="fa-solid fa-circle-check"></i> Verified Client</span>
              </div>
              <h3>${esc(item.title)}</h3>
              <p class="proof-review-quote">"${esc(item.quote)}"</p>
              <div class="proof-client-meta">
                <div>
                  <strong>${esc(item.customer_name)}</strong>
                  <span>${esc(metaLine)}</span>
                </div>
              </div>
            </div>
          </button>
        </article>
      `;
    }).join('');

    bindAccordionEvents(container);
  } catch (_) {
    // Keep default HTML accordion panels if Supabase fetch fails
  }
}

/* ==========================================================================
   4. FAQ ACCORDION
   ========================================================================== */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const questionBtn = item.querySelector('.faq-question');
    if (questionBtn) {
      questionBtn.addEventListener('click', () => {
        const isActive = item.classList.contains('active');
        faqItems.forEach(other => other.classList.remove('active'));
        if (!isActive) {
          item.classList.add('active');
        }
      });
    }
  });
}

/* ==========================================================================
   5. CONVERSATIONAL ENQUIRY WIZARD (SUPABASE + WHATSAPP + EMAIL + TICKET)
   ========================================================================== */
function initConversationalWizard() {
  const slides = document.querySelectorAll('.sap-q');
  if (!slides.length) return;

  const progressBar = document.getElementById('progress-bar');
  const btnBack = document.getElementById('btn-back');
  const btnNext = document.getElementById('btn-next');

  const qName = document.getElementById('q-name');
  const echoName = document.getElementById('echo-name');
  const qLocationOptions = document.querySelectorAll('#q-location .sap-option');
  const qLocationOther = document.getElementById('q-location-other');
  const qServicesOptions = document.querySelectorAll('#q-services .sap-option');
  const qCategoryOptions = document.querySelectorAll('#q-category .sap-option');
  const qPhone = document.getElementById('q-phone');
  const qEmail = document.getElementById('q-email');
  const qNotes = document.getElementById('q-notes');

  const btnWizardWhatsApp = document.getElementById('btn-wizard-whatsapp');
  const btnWizardTicket = document.getElementById('btn-wizard-ticket');
  const btnWizardEmail = document.getElementById('btn-wizard-email');

  const submissionModal = document.getElementById('submissionModal');
  const modalClose = document.getElementById('modalClose');
  const modalTicketNum = document.getElementById('modalTicketNum');
  const modalDetailsSummary = document.getElementById('modalDetailsSummary');
  const modalWhatsAppBtn = document.getElementById('modalWhatsAppBtn');
  const modalCopyBtn = document.getElementById('modalCopyBtn');

  let currentStep = 0;
  const totalQuestionSteps = 6;

  function setupSingleSelect(optionsList, otherInput) {
    optionsList.forEach(opt => {
      opt.addEventListener('click', () => {
        optionsList.forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');

        if (otherInput) {
          const val = opt.getAttribute('data-value') || '';
          if (val.includes('Other') || val.includes('Others')) {
            otherInput.style.display = 'block';
            otherInput.focus();
          } else {
            otherInput.style.display = 'none';
          }
        }
      });
    });
  }

  setupSingleSelect(qLocationOptions, qLocationOther);
  setupSingleSelect(qCategoryOptions);

  qServicesOptions.forEach(opt => {
    opt.addEventListener('click', () => {
      opt.classList.toggle('selected');
      const selectedCount = document.querySelectorAll('#q-services .sap-option.selected').length;
      if (selectedCount === 0) {
        opt.classList.add('selected');
      }
    });
  });

  function getSelectedServices() {
    const actives = document.querySelectorAll('#q-services .sap-option.selected');
    return Array.from(actives).map(c => c.getAttribute('data-value'));
  }

  function getSelectedSingle(optionsList, otherInput) {
    const active = Array.from(optionsList).find(o => o.classList.contains('selected'));
    if (!active) return '';
    const val = active.getAttribute('data-value');
    if (otherInput && otherInput.style.display !== 'none' && otherInput.value.trim()) {
      return `${val} (${otherInput.value.trim()})`;
    }
    return val;
  }

  function updateProgress() {
    const progressPercent = Math.min(100, Math.round(((currentStep + 1) / (totalQuestionSteps + 1)) * 100));
    if (progressBar) {
      progressBar.style.width = `${progressPercent}%`;
    }
  }

  function showStep(stepIndex, shouldFocus = false) {
    slides.forEach((slide, idx) => {
      if (idx === stepIndex) {
        slide.classList.add('active');
        if (shouldFocus) {
          const textInput = slide.querySelector('input[type="text"], input[type="tel"], textarea');
          if (textInput && textInput.style.display !== 'none') {
            setTimeout(() => textInput.focus(), 150);
          }
        }
      } else {
        slide.classList.remove('active');
      }
    });

    if (btnBack) {
      btnBack.disabled = (stepIndex === 0);
    }

    if (btnNext) {
      if (stepIndex >= totalQuestionSteps) {
        btnNext.style.display = 'none';
      } else {
        btnNext.style.display = 'inline-flex';
        btnNext.innerHTML = (stepIndex === totalQuestionSteps - 1)
          ? `View Send Options <i class="fa-solid fa-arrow-right"></i>`
          : `Continue <i class="fa-solid fa-arrow-right"></i>`;
      }
    }

    updateProgress();
  }

  function validateCurrentStep() {
    if (currentStep === 0 && qName) {
      const nameVal = qName.value.trim();
      if (!nameVal) {
        qName.focus();
        qName.style.borderColor = '#ef4444';
        setTimeout(() => { qName.style.borderColor = ''; }, 1500);
        return false;
      }
      if (echoName) {
        const firstName = nameVal.split(' ')[0] || nameVal;
        echoName.textContent = firstName;
      }
    }

    if (currentStep === 2) {
      const services = getSelectedServices();
      if (services.length === 0) {
        alert('Please select at least one identity or business service.');
        return false;
      }
    }

    if (currentStep === 4 && qPhone) {
      const phoneVal = qPhone.value.trim();
      if (!phoneVal || phoneVal.length < 6) {
        qPhone.focus();
        qPhone.style.borderColor = '#ef4444';
        setTimeout(() => { qPhone.style.borderColor = ''; }, 1500);
        return false;
      }
    }

    return true;
  }

  if (btnNext) {
    btnNext.addEventListener('click', () => {
      if (!validateCurrentStep()) return;
      if (currentStep < slides.length - 1) {
        currentStep++;
        showStep(currentStep, true);
      }
    });
  }

  if (btnBack) {
    btnBack.addEventListener('click', () => {
      if (currentStep > 0) {
        currentStep--;
        showStep(currentStep, false);
      }
    });
  }

  [qName, qLocationOther, qPhone, qEmail].forEach(inp => {
    if (inp) {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (btnNext && btnNext.style.display !== 'none') {
            btnNext.click();
          }
        }
      });
    }
  });

  function collectEnquiryData(sourceChannel) {
    const randomTicketNum = Math.floor(10000 + Math.random() * 90000);
    return {
      ticket_code: `JTW-${randomTicketNum}`,
      full_name: (qName ? qName.value.trim() : '') || 'Prospective Client',
      phone: (qPhone ? qPhone.value.trim() : '') || 'Not specified',
      email: qEmail ? qEmail.value.trim() : '',
      location_desk: getSelectedSingle(qLocationOptions, qLocationOther) || 'Nigeria (Home)',
      applicant_category: getSelectedSingle(qCategoryOptions) || 'Adult (16+ yrs)',
      services: getSelectedServices(),
      notes: qNotes ? qNotes.value.trim() : '',
      source_channel: sourceChannel,
    };
  }

  function buildWhatsAppUrl() {
    const data = collectEnquiryData('whatsapp');
    const servicesText = data.services.join(', ') || 'NIN Service';
    const message =
      `*NEW ENQUIRY BRIEF - JATTO TECH WORLD*\n\n` +
      `*Full Name:* ${data.full_name}\n` +
      `*Phone / WhatsApp:* ${data.phone}\n` +
      `*Email:* ${data.email || 'Not specified'}\n` +
      `*Location Desk:* ${data.location_desk}\n` +
      `*Category:* ${data.applicant_category}\n\n` +
      `*Requested Services:*\n${servicesText}\n\n` +
      `*Notes / Specific Goals:*\n${data.notes || 'None'}\n\n` +
      `_Official Enquiry sent via Jatto Tech World Portal_`;

    return `https://wa.me/2349020960415?text=${encodeURIComponent(message)}`;
  }

  if (btnWizardWhatsApp) {
    btnWizardWhatsApp.addEventListener('click', () => {
      const data = collectEnquiryData('whatsapp');
      if (window.JTW && window.JTW.saveEnquiry && data.phone !== 'Not specified') {
        window.JTW.saveEnquiry(data);
      }
      const waUrl = buildWhatsAppUrl();
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    });
  }

  if (btnWizardTicket) {
    btnWizardTicket.addEventListener('click', async () => {
      const data = collectEnquiryData('web_wizard');
      const esc = (window.JTW && window.JTW.escapeHtml) ? window.JTW.escapeHtml : (s => String(s));

      btnWizardTicket.disabled = true;
      let savedNote = 'Queued & Assigned to Desk Officer';
      if (window.JTW && window.JTW.saveEnquiry) {
        const res = await window.JTW.saveEnquiry(data);
        if (res.ok) {
          savedNote = 'Saved in Desk Portal & Assigned to Officer';
        }
      }
      btnWizardTicket.disabled = false;

      const servicesStr = data.services.join(', ') || 'NIN Service';

      if (modalTicketNum) modalTicketNum.textContent = data.ticket_code;
      if (modalDetailsSummary) {
        modalDetailsSummary.innerHTML = `
          <strong>Applicant:</strong> ${esc(data.full_name)}<br/>
          <strong>Services:</strong> ${esc(servicesStr)}<br/>
          <strong>Location Desk:</strong> ${esc(data.location_desk)}<br/>
          <strong>Helpline (WhatsApp):</strong> 09020960415<br/>
          <strong>Helpline (Call):</strong> 08073638878<br/>
          <strong>Status:</strong> ${esc(savedNote)}
        `;
      }

      if (modalWhatsAppBtn) {
        modalWhatsAppBtn.onclick = () => {
          const waUrl = buildWhatsAppUrl();
          window.open(waUrl, '_blank', 'noopener,noreferrer');
        };
      }

      if (modalCopyBtn) {
        modalCopyBtn.onclick = () => {
          const summaryText = `JATTO TECH WORLD Ticket: ${data.ticket_code} | Applicant: ${data.full_name} | Services: ${servicesStr} | Location: ${data.location_desk}`;
          navigator.clipboard.writeText(summaryText).then(() => {
            alert('Reference ' + data.ticket_code + ' copied to clipboard!');
          });
        };
      }

      if (submissionModal) {
        submissionModal.classList.add('active');
      }
    });
  }

  if (btnWizardEmail) {
    btnWizardEmail.addEventListener('click', () => {
      const data = collectEnquiryData('email');
      if (window.JTW && window.JTW.saveEnquiry && data.phone !== 'Not specified') {
        window.JTW.saveEnquiry(data);
      }

      const servicesStr = data.services.join(', ');
      const subject = encodeURIComponent(`NIN / CAC Verification Brief - ${data.full_name}`);
      const body = encodeURIComponent(
        `Hello Jatto Tech World Support Desk,\n\n` +
        `I would like to initiate an identity / corporate verification brief:\n\n` +
        `Applicant Name: ${data.full_name}\n` +
        `Phone Number: ${data.phone}\n` +
        `Location Desk: ${data.location_desk}\n` +
        `Services: ${servicesStr}\n` +
        `Notes: ${data.notes}\n\n` +
        `Please advise on the next steps.`
      );

      window.location.href = `mailto:jattotechworld@gmail.com?subject=${subject}&body=${body}`;
    });
  }

  if (modalClose && submissionModal) {
    modalClose.addEventListener('click', () => {
      submissionModal.classList.remove('active');
    });

    submissionModal.addEventListener('click', (e) => {
      if (e.target === submissionModal) {
        submissionModal.classList.remove('active');
      }
    });
  }

  window.selectServiceInForm = function (serviceKeyword) {
    qServicesOptions.forEach(opt => {
      const val = opt.getAttribute('data-value') || '';
      if (val.includes(serviceKeyword) || serviceKeyword.includes(val)) {
        opt.classList.add('selected');
      } else {
        opt.classList.remove('selected');
      }
    });

    const contactSection = document.getElementById('contact');
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  window.selectLocationInForm = function (locationKeyword) {
    qLocationOptions.forEach(opt => {
      const val = opt.getAttribute('data-value') || '';
      if (val.includes(locationKeyword)) {
        opt.classList.add('selected');
      } else {
        opt.classList.remove('selected');
      }
    });

    const contactSection = document.getElementById('contact');
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  showStep(0, false);
}

/* ==========================================================================
   6. OPTIONAL DYNAMIC PROMOTIONAL CONTENT FROM SUPABASE
   ========================================================================== */
async function loadDynamicPromoContent() {
  const promoBox = document.getElementById('dynamicPromoHighlight');
  if (!promoBox || !window.JTW || !window.JTW.getClient) return;
  const sb = window.JTW.getClient();
  if (!sb) return;

  try {
    const { data, error } = await sb
      .from('site_content')
      .select('title, body, is_published')
      .eq('content_key', 'promo_banner')
      .eq('is_published', true)
      .maybeSingle();

    if (error || !data) return;
    const titleEl = promoBox.querySelector('[data-promo-title]');
    const bodyEl = promoBox.querySelector('[data-promo-body]');
    if (titleEl && data.title) titleEl.textContent = data.title;
    if (bodyEl && data.body) bodyEl.textContent = data.body;
  } catch (_) {
    // Keep existing static text
  }
}
