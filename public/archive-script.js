
  function isIndianPhoneValid(val) {
    if (!val) return false;
    let d = String(val).replace(/[^0-9]/g, '');
    if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
    return d.length === 10 && /^[6-9]\d{9}$/.test(d);
  }

  const APPS_SCRIPT_ENDPOINT = "https://script.google.com/macros/s/AKfycbyfh1S7g1oJ9ej06z-OUZnn9BJhVSbSFuCmBESJ53bPTQsPPDL-s5P3HOaZ4RzfWna1/exec";

  function sendAbandonedDraftLead(formType, name, email, phone, step) {
    if (!email || !email.includes('@')) return;
    try {
      fetch(APPS_SCRIPT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          action: 'SAVE_DRAFT_LEAD',
          fullName: name || 'Prospect',
          email: email,
          phone: phone || '',
          formType: formType || 'Individual Delegate',
          step: step || 'Step 1: Personal Details'
        })
      }).catch(() => {});
    } catch(e) {}
  }
(function () {
  if (typeof window !== 'undefined' && window.__archiveScriptInitialized) return;
  if (typeof window !== 'undefined') window.__archiveScriptInitialized = true;


  window.isLive = false;
  window.RECAPTCHA_SITE_KEY = "6LesB7gtAAAAAPTHA-4HMMhWytZLAV0yE4Jd7OcJ";

  // ==========================================
  // UTILITY FUNCTIONS (QR & VALIDATION)
  // ==========================================

  const DELEGATE_BASE_FEE = 2670;
  const REFERRAL_CODE_PRICING = {
    SBXS2026: 2400,
    AETHERXR2026: 2399,
    DIYA: 2399,
    ICFAI: 2000,
    NYA200: 2400,
    SOLARIS: 2400,
    PROMOTION: 2300,
    UNT100: 2300,
    HET100: 2350,
    YCE200: 2350,
    AN69: 2350,
    ATHENAXR2026: 2400,
    STYLE100: 2400,
    TTG300: 2200,
    PARNIKA200: 2350,
    RAYON67: 2250,
    IRISXRESOLVE: 2399,
    ABHINAYA200: 2399,
    SKA200: 1999,
    // Secretariat & OC Official Ambassadors
    AVETE99: 2350,
    BHAFN01: 2350,
    POOCF02: 2350,
    RAYFM03: 2350,
    JAYFM04: 2350,
    NIKSH05: 2350,
    AARCL06: 2350,
    SNVPU99: 2350,
    SWASG07: 2350,
    KANDG08: 2350,
    ROHDD09: 2350,
    DHACS10: 2350,
    JOTDC11: 2350,
    RAACA12: 2350,
    RISCO13: 2350,
    ABHCA14: 2350,
    ADYSA15: 2350,
    GAYFH16: 2350,
    AARDM17: 2350,
    ABHCC18: 2350,
    HIMCI19: 2350,
    DEVOC20: 2350,
    DHASP21: 2350,
    HAVST22: 2350,
    NIPLG23: 2350,
    MEGDA24: 2350,
    RYAMK25: 2350,
    SHRPL26: 2350,
    TANHP27: 2350,
    HEMOR28: 2350,
    AKAUF29: 2350,
    ANAUO30: 2350,
    CHAUO31: 2350,
    LIKUM32: 2350,
    VAIUM33: 2350,
    ISHUD34: 2350,
    MOKUD35: 2350,
    PARUD36: 2350,
    NIYUH37: 2350,
    SAAUH38: 2350,
    DEEUC39: 2350,
    PRAUC40: 2350,
    VIGUP41: 2350,
    YUVUT42: 2350,
  };

  const REFERRAL_AMBASSADORS = {
    AVETE99: "Abhilash Vijayakumar",
    BHAFN01: "Bhavesh",
    POOCF02: "Poorvika",
    RAYFM03: "Rayon",
    JAYFM04: "Jayakrishna",
    NIKSH05: "Nikhilesh",
    AARCL06: "Aarav",
    SNVPU99: "Saanvi",
    SWASG07: "Swayam",
    KANDG08: "Kanishka",
    ROHDD09: "Rohan",
    DHACS10: "Dhanvi",
    JOTDC11: "Jotshna",
    RAACA12: "Raahil",
    RISCO13: "Risheeth",
    ABHCA14: "Abhik",
    ADYSA15: "Advith",
    GAYFH16: "Gayathri",
    AARDM17: "Aarushi",
    ABHCC18: "Abhinaya",
    HIMCI19: "Hima Varshith",
    DEVOC20: "Devansh",
    DHASP21: "Dhairya",
    HAVST22: "Havish",
    NIPLG23: "Nipun",
    MEGDA24: "Meghana",
    RYAMK25: "Ryan",
    SHRPL26: "Shresth",
    TANHP27: "Tanishka",
    HEMOR28: "Hemanth",
    AKAUF29: "Akanksha",
    ANAUO30: "Anaitha",
    CHAUO31: "Chaitanya",
    LIKUM32: "Likhith",
    VAIUM33: "Vaishnavi",
    ISHUD34: "Ishika",
    MOKUD35: "Moksha",
    PARUD36: "Parinithi",
    NIYUH37: "Niyati",
    SAAUH38: "Saanvi",
    DEEUC39: "Deeksha",
    PRAUC40: "Pragnhavi",
    VIGUP41: "Vignesh",
    YUVUT42: "Yuvraj",
  };

  function normalizeReferralCode(code) {
    return (code || '').trim().toUpperCase();
  }

  function getDelegateFeeFromReferral() {
    if (typeof window !== 'undefined' && typeof window.__resolveGetDelegateFee === 'function') {
      return window.__resolveGetDelegateFee();
    }
    const referralInput = document.getElementById('regReferral');
    const normalizedCode = normalizeReferralCode(referralInput ? referralInput.value : '');
    const legacyFee = REFERRAL_CODE_PRICING[normalizedCode];
    const minFloor = Math.max(0, DELEGATE_BASE_FEE - 300);
    return legacyFee ? Math.max(minFloor, legacyFee) : DELEGATE_BASE_FEE;
  }

  function updateDelegatePaymentUI() {
    if (typeof window !== 'undefined' && typeof window.__resolveUpdateDelegatePaymentUI === 'function') {
      return window.__resolveUpdateDelegatePaymentUI();
    }
    const fee = getDelegateFeeFromReferral();
    const feeDisplay = document.getElementById('regFeeDisplay');
    if (feeDisplay) {
      feeDisplay.innerText = `Registration Fee: ₹${Number(fee).toLocaleString("en-IN")}`;
    }
    generateDynamicQR(String(fee), 'paymentQRImage', 'upiID');
  }

  function refreshDelegatePaymentQR() {
    updateDelegatePaymentUI();
  }

  // 1. Dynamic UPI QR Generator (Ad-Blocker Safe QuickChart API with Local Fallback)
  async function generateDynamicQR(amountStr, imgElementId, upiTextElementId) {
    let cleanAmount = "2670";
    if (amountStr) {
      cleanAmount = String(amountStr).replace(/[^0-9.]/g, '') || "2670";
    }

    const currentPayee = {
      pa: (typeof window !== 'undefined' && window.__siteSettings?.upiId) || "9618768589@nyes",
      pn: (typeof window !== 'undefined' && window.__siteSettings?.upiPayee) || "Nukala Sai Teja"
    };

    const upiText = document.getElementById(upiTextElementId);
    if (upiText) {
      upiText.innerText = currentPayee.pa;
    }

    let categoryNote = "Resolve MUN 2026 Delegate Fee";
    let mobileLinkId = "payUpiMobileLink";
    let scanLabelId = "paymentQRScanLabel";

    if (imgElementId === "ocPaymentQRImage") {
      categoryNote = "Resolve MUN 2026 OC Fee";
      mobileLinkId = "ocPayUpiMobileLink";
      scanLabelId = "ocQRScanLabel";
    } else if (imgElementId === "delPaymentQRImage") {
      categoryNote = "Resolve MUN 2026 Delegation Fee";
      mobileLinkId = "delPayUpiMobileLink";
      scanLabelId = "delQRScanLabel";
    } else if (imgElementId === "socialsPaymentQRImage") {
      categoryNote = "Resolve MUN 2026 Socials Pass";
      mobileLinkId = "socialsPayUpiMobileLink";
      scanLabelId = "socialsQRScanLabel";
    }

    const upiUri = `upi://pay?pa=${currentPayee.pa}&pn=${encodeURIComponent(currentPayee.pn)}&am=${cleanAmount}&cu=INR&tn=${encodeURIComponent(categoryNote)}`;

    const mobileLink = document.getElementById(mobileLinkId);
    if (mobileLink) {
      mobileLink.href = upiUri;
    }

    const scanLabel = document.getElementById(scanLabelId);
    if (scanLabel) {
      scanLabel.innerText = `SCAN & PAY ₹${Number(cleanAmount).toLocaleString("en-IN")}`;
    }

    const qrImage = document.getElementById(imgElementId);
    if (qrImage) {
      const dynamicUrl = `https://quickchart.io/qr?size=300&text=${encodeURIComponent(upiUri)}`;
      qrImage.crossOrigin = "anonymous";
      qrImage.onerror = () => {
        qrImage.onerror = null;
        qrImage.src = "/images/QR_Delegate_2599.svg";
      };
      qrImage.src = dynamicUrl;
    }
  }

  // 2. Form Validation Error Handling
  function showError(input, message) {
    if (!input) return;

    input.style.borderColor = '#ff3b30';

    let errorSpan = input.nextElementSibling;
    if (!errorSpan || !errorSpan.classList || !errorSpan.classList.contains('error-message')) {
      errorSpan = document.createElement('span');
      errorSpan.className = 'error-message';
      errorSpan.style.color = '#ff3b30';
      errorSpan.style.fontSize = '12px';
      errorSpan.style.display = 'block';
      errorSpan.style.marginTop = '5px';
      if (input.parentNode) {
        input.parentNode.insertBefore(errorSpan, input.nextSibling);
      }
    }
    errorSpan.innerText = message;
  }

  function clearError(input) {
    if (!input) return;

    input.style.borderColor = '';
    const errorSpan = input.nextElementSibling;
    if (errorSpan && errorSpan.classList && errorSpan.classList.contains('error-message')) {
      errorSpan.remove();
    }
  }


  /**
   * CUSTOM ALERT SYSTEM - Powered by Dynamic Island & alertVariants
   */
  function showCustomAlert(message, type = 'default', duration = 4000) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('resolve-alert', {
          detail: { message, type, duration }
        })
      );
    }
  }

  // Override window.alert
  var originalAlert = window.alert;
  window.alert = function (message) {
    showCustomAlert(message);
  };

  // Submission spinner and simple client-side validation helpers
  function showSpinner(title, sub) {
    const s = document.getElementById('submitSpinner');
    const t = document.getElementById('submitSpinnerText');
    const subEl = document.getElementById('submitSpinnerSub');
    if (t && title) t.textContent = title;
    if (subEl && sub) subEl.textContent = sub;
    if (s) s.style.display = 'flex';
  }

  function hideSpinner() {
    const s = document.getElementById('submitSpinner');
    if (s) s.style.display = 'none';
  }

  function normalizeTenDigitPhone(raw) {
    let d = String(raw || '').replace(/\D/g, '');
    if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    return d;
  }

  function compressImageFileToDataUrl(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const raw = String(reader.result || '');
        if (!file || !file.type || !file.type.startsWith('image/') || raw.length < 450000) {
          resolve(raw);
          return;
        }
        const img = new Image();
        img.onload = () => {
          try {
            const maxDim = 1280;
            const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.72));
          } catch (_) {
            resolve(raw);
          }
        };
        img.onerror = () => resolve(raw);
        img.src = raw;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  }

  function validateForm(formEl) {
    if (!formEl) return true;
    let valid = true;
    let firstError = null;
    const inputs = formEl.querySelectorAll('input[required], select[required], textarea[required]');
    inputs.forEach(input => {
      clearError(input);
      // Skip conditionally hidden inputs inside an ACTIVE step (e.g., IP role vs portfolio inputs)
      const parentStep = input.closest('.form-step');
      const isInHiddenStep = parentStep && !parentStep.classList.contains('active');
      const isHiddenInsideActiveStep = !isInHiddenStep && input.offsetParent === null && input.type !== 'hidden' && input.id !== 'regDob' && input.id !== 'socialsDob';
      if (isHiddenInsideActiveStep) return;
      // Skip conditionally hidden portfolio/role containers even inside hidden steps
      const hiddenContainer = input.closest('[style*="display: none"], [style*="display:none"]');
      if (hiddenContainer && !hiddenContainer.classList.contains('form-step')) return;

      const labelEl = input.id ? formEl.querySelector(`label[for="${input.id}"]`) : null;
      const fieldLabel = (labelEl?.textContent || input.placeholder || input.id || 'Required field').replace(/\*/g, '').trim();

      if (input.type === 'file') {
        const hasUploaded = Boolean(input.dataset?.uploadedUrl);
        const hasFiles = Boolean(input.files && input.files.length > 0);
        if (!hasFiles && !hasUploaded) {
          showError(input, 'Please upload your payment screenshot.');
          valid = false;
          if (!firstError) firstError = { input, step: parentStep, code: 'ERR-VAL-03', msg: `Please upload ${fieldLabel}.` };
          return;
        }
        if (hasFiles) {
          const f = input.files[0];
          const maxSize = 15 * 1024 * 1024; // 15MB (auto-compressed if needed)
          if (f.size > maxSize) {
            showError(input, 'File too large (max 15MB).');
            valid = false;
            if (!firstError) firstError = { input, step: parentStep, code: 'ERR-VAL-04', msg: `${fieldLabel} is over 15MB. Please upload a smaller image.` };
            return;
          }
          const mime = (f.type || '').toLowerCase();
          const nameLower = (f.name || '').toLowerCase();
          const isAllowed =
            !mime ||
            mime.startsWith('image/') ||
            mime === 'application/pdf' ||
            /\.(png|jpe?g|webp|heic|heif|gif|bmp|pdf)$/i.test(nameLower);
          if (!isAllowed) {
            showError(input, 'Please upload an image (JPG, PNG, WEBP, HEIC) or PDF.');
            valid = false;
            if (!firstError) firstError = { input, step: parentStep, code: 'ERR-VAL-05', msg: `Unsupported file format for ${fieldLabel}.` };
            return;
          }
        }
        return;
      }

      const val = input.value ? String(input.value).trim() : '';
      if (!val) {
        showError(input, 'This field is required.');
        valid = false;
        if (!firstError) firstError = { input, step: parentStep, code: 'ERR-VAL-01', msg: `Missing required field: ${fieldLabel}.` };
        return;
      }

      if (input.type === 'email' || /email/i.test(input.id) || /email/i.test(input.name)) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(val)) {
          showError(input, 'Enter a valid email address.');
          valid = false;
          if (!firstError) firstError = { input, step: parentStep, code: 'ERR-VAL-01', msg: `Invalid email in ${fieldLabel}.` };
          return;
        }
      }

      if (input.type === 'tel') {
        const phoneVal = normalizeTenDigitPhone(val);
        if (!/^[6-9][0-9]{9}$/.test(phoneVal)) {
          showError(input, 'Enter a valid 10-digit Indian mobile number.');
          valid = false;
          if (!firstError) firstError = { input, step: parentStep, code: 'ERR-VAL-01', msg: `Invalid 10-digit phone in ${fieldLabel}.` };
          return;
        }
      }

      if (/dob$/i.test(input.id) && Number(val.split('-')[0]) > 2016) {
        showError(input, 'Please select your actual birth year in Date of Birth.');
        valid = false;
        if (!firstError) firstError = { input, step: parentStep, code: 'ERR-VAL-01', msg: 'Please select your actual birth year in Date of Birth.' };
        return;
      }

      if (/utr/i.test(input.id) || /utr/i.test(input.name) || (/txn|transaction/i.test(input.id) && /utr/i.test(input.placeholder || ''))) {
        const cleaned = val.replace(/[^a-zA-Z0-9]/g, '');
        const isJunk = /^(na|none|nil|null|test|pending|paid|done|upi|utr|0+)$/i.test(cleaned);
        if (cleaned.length < 6 || isJunk) {
          showError(input, 'Enter a valid UPI UTR or Transaction ID (at least 6 characters).');
          valid = false;
          if (!firstError) firstError = { input, step: parentStep, code: 'ERR-VAL-02', msg: `Enter a valid UPI UTR or Transaction ID in ${fieldLabel}.` };
          return;
        }
      }
    });

    if (!valid && firstError) {
      // Auto-navigate to the step containing the failing field so errors are NEVER hidden!
      if (firstError.step && !firstError.step.classList.contains('active')) {
        const stepId = firstError.step.id || '';
        const stepNum = parseInt(stepId.replace(/\D/g, ''), 10);
        if (formEl.id === 'regForm' && stepNum && typeof nextStep === 'function') {
          nextStep(stepNum);
        } else if (formEl.id === 'delRegForm' && stepNum && typeof nextDelStep === 'function') {
          nextDelStep(stepNum);
        }
      }
      try {
        firstError.input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstError.input.focus();
      } catch (_) {}
      showCustomAlert(`[${firstError.code}] ${firstError.msg}`, 'error', 6500);
    }
    return valid;
  }

  // Lightweight haptic + smooth interaction handler
  (function initHaptics() {
    try {
      const selector = '.btn-primary, .btn-secondary, .copy-btn, .nav-cta, .committee-card, .refresh-qr-btn';
      document.addEventListener('pointerdown', (e) => {
        const el = e.target.closest ? e.target.closest(selector) : null;
        if (!el) return;
        // brief vibration where supported
        if (navigator.vibrate) navigator.vibrate(8);
        // add visual press class
        el.classList && el.classList.add('interaction-press');
        setTimeout(() => el.classList && el.classList.remove('interaction-press'), 160);
      }, { passive: true });
    } catch (err) { /* noop */ }
  })();

  /**
   * RECAPTCHA v3 EXECUTION (On-demand lazy load — zero main-thread overhead on initial page load)
   */
  let recaptchaLoadPromise = null;
  function ensureRecaptchaLoaded() {
    if (typeof grecaptcha !== 'undefined' && grecaptcha.ready) {
      return Promise.resolve();
    }
    if (recaptchaLoadPromise) return recaptchaLoadPromise;
    recaptchaLoadPromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(window.RECAPTCHA_SITE_KEY);
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
    return recaptchaLoadPromise;
  }

  async function getRecaptchaToken(actionName) {
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(max-width: 767px)').matches) {
      return null;
    }
    try {
      await Promise.race([
        ensureRecaptchaLoaded(),
        new Promise((r) => setTimeout(r, 2000)),
      ]);
      return await Promise.race([
        new Promise((resolve) => {
          if (typeof grecaptcha === 'undefined' || !grecaptcha.ready) {
            resolve(null);
            return;
          }
          grecaptcha.ready(() => {
            grecaptcha.execute(window.RECAPTCHA_SITE_KEY, { action: actionName })
              .then(token => resolve(token))
              .catch(() => resolve(null));
          });
        }),
        new Promise((resolve) => setTimeout(() => resolve(null), 2500)),
      ]);
    } catch (_) {
      return null;
    }
  }

  // INITIAL LOADING SCREEN - Bulletproof dismissal
  let loaderDismissed = false;
  function dismissLoadingScreen() {
    if (loaderDismissed) return;
    loaderDismissed = true;
    const loader = document.getElementById('loading-screen');
    if (loader) {
      loader.classList.add('hidden');
      setTimeout(() => {
        if (loader) loader.style.display = 'none';
      }, 800);
    }
    if (document.body) {
      document.body.classList.add('loaded');
      document.body.style.overflow = '';
    }

    // URL ?open= handling is strictly managed by React auth-gated selectPathway() in app/page.jsx
  }
  // Submission spinner and simple client-side validation helpers
  // (Removed duplicate showSpinner/hideSpinner/validateForm that previously overwrote the fixed handlers above)

  // Lightweight haptic + smooth interaction handler
  (function initHaptics() {
    try {
      const selector = '.btn-primary, .btn-secondary, .copy-btn, .nav-cta, .committee-card, .refresh-qr-btn';
      document.addEventListener('pointerdown', (e) => {
        const el = e.target.closest ? e.target.closest(selector) : null;
        if (!el) return;
        // brief vibration where supported
        if (navigator.vibrate) navigator.vibrate(8);
        // add visual press class
        el.classList && el.classList.add('interaction-press');
        setTimeout(() => el.classList && el.classList.remove('interaction-press'), 160);
      }, { passive: true });
    } catch (err) { /* noop */ }
  })();

  /**
   * RECAPTCHA v3 EXECUTION
   * This function gets a token from Google and should be called before form submission.
   */
  async function getRecaptchaTokenLegacy(actionName) {
    return new Promise((resolve, reject) => {
      if (typeof grecaptcha === 'undefined') {
        console.error('reCAPTCHA not loaded');
        resolve(null);
        return;
      }
      grecaptcha.ready(() => {
        grecaptcha.execute(window.RECAPTCHA_SITE_KEY, { action: actionName })
          .then(token => resolve(token))
          .catch(err => {
            console.error('reCAPTCHA execution failed:', err);
            resolve(null);
          });
      });
    });
  }

  // INITIAL LOADING SCREEN - Bulletproof dismissal
  let legacyLoaderDismissed = false;
  function dismissLoadingScreenLegacy() {
    if (legacyLoaderDismissed) return;
    legacyLoaderDismissed = true;
    const loader = document.getElementById('loading-screen');
    if (loader) {
      loader.classList.add('hidden');
      setTimeout(() => {
        if (loader) loader.style.display = 'none';
      }, 800);
    }
    if (document.body) {
      document.body.classList.add('loaded');
      document.body.style.overflow = '';
    }

    // URL ?open= handling is strictly managed by React auth-gated selectPathway() in app/page.jsx
  }

  if (document.readyState === 'complete') {
    setTimeout(dismissLoadingScreen, 300);
  } else {
    window.addEventListener('load', () => setTimeout(dismissLoadingScreen, 300));
  }
  // Hard safety timeout
  setTimeout(dismissLoadingScreen, 600);

  // REGISTRATION MODAL LOGIC
  // =============================================
  // OC APPLICATION LINK — Update this URL to change where the OC Apply button links to
  const OC_APPLICATION_LINK = '#oc-applications'; // Replace with actual form URL
  // =============================================
  const ocApplyBtn = document.getElementById('ocApplyBtn');
  if (ocApplyBtn) {
    ocApplyBtn.setAttribute('href', OC_APPLICATION_LINK);
    ocApplyBtn.addEventListener('click', function (e) {
      if (OC_APPLICATION_LINK === '#oc-applications') {
        e.preventDefault();
        openOcRegistration();
      }
    });
  }

  const regModal = document.getElementById('regModal');
  const selectionModal = document.getElementById('selectionModal');

  function openCommModal(title, icon, bgPath) {
    // Reset modal content
    const mIcon = document.getElementById('commModalIcon');
    const mTitle = document.getElementById('commModalTitle');
    const mAgenda = document.getElementById('commModalAgenda');
    const mText = document.getElementById('commModalText');
    const waitlist = document.getElementById('waitlistContainer');

    mIcon.innerText = "COMMITTEE";
    mTitle.innerText = title;
    mTitle.style.textTransform = 'uppercase';
    mTitle.style.letterSpacing = '-0.01em';

    if (title === 'Background Guides') {
      mIcon.innerText = "OVERVIEW";
      mAgenda.innerText = "CRAFTING THE BLUEPRINT";
      mText.innerText = "The Secretariat is currently finalizing the comprehensive background guides and study material to ensure all delegates have the depth required for high-level diplomatic discourse. These resources will be released as per the official summit timeline.";
      waitlist.style.display = 'none';
    } else if (title === 'Delegate Guide') {
      mIcon.innerText = "HANDBOOK";
      mAgenda.innerText = "ESTABLISHING PROTOCOL";
      mText.innerText = "From diplomatic etiquette to the intricacies of the rules of procedure, the official Resolve 2026 handbook is being polished to provide you with a seamless conference experience. The complete briefing will be available shortly.";
      waitlist.style.display = 'none';
    } else if (title === 'LOK SABHA') {
      mIcon.innerText = "AGENDA";
      mAgenda.innerText = "Deliberation on Border Security & Trade";
      mText.innerText = "Deliberation on the recent developments in border security with special emphasis on India’s trade relations and foreign policy amidst the west Asian conflict with recent developments.";
      waitlist.style.display = 'none';
    } else if (title === 'CCC') {
      mIcon.innerText = "AGENDA";
      mAgenda.innerText = "Freeze Date";
      mText.innerText = "Freeze date: 12 July, 2026";
      waitlist.style.display = 'none';
    } else if (title === 'UNHRC') {
      mIcon.innerText = "AGENDA";
      mAgenda.innerText = "Human Rights of Seafarers";
      mText.innerText = "Promoting and protecting the enjoyment of human rights by seafarers.";
      waitlist.style.display = 'none';
    } else if (title.includes('DISEC') || title === 'DISEC') {
      mIcon.innerText = "AGENDA";
      mAgenda.innerText = "Regulating ASAT & Dual-Use Space Tech (PAROS)";
      mText.innerText = "Discussion on regulating Anti-Satellite Weapons, Offensive Counter-Space capabilities and Dual-Use Space Technologies within the Framework of Preventing an Arms Race in Outer Space (PAROS).";
      waitlist.style.display = 'none';
    } else if (title === 'UNCSW') {
      mIcon.innerText = "AGENDA";
      mAgenda.innerText = "Strengthening Access to Justice";
      mText.innerText = "Deliberation on strengthening access to justice, promoting inclusive legal systems, eliminating discriminatory laws and practices with special emphasis on structural barriers.";
      waitlist.style.display = 'none';
    } else if (title === 'ILLUMINATI') {
      mIcon.innerText = "AGENDA";
      mTitle.innerHTML = 'Illuminati<br>';
      mTitle.style.textTransform = 'none';
      mTitle.style.letterSpacing = '0.02em';
      mAgenda.innerText = "REVEALING THE MANDATE";
      mText.innerText = "Our academic team is meticulously defining the scope of debate for Illuminati. All technical documentation, including the agenda specifics and topic briefs, will be unveiled during the next phase of the summit lifecycle.";
      waitlist.style.display = 'none';
    } else {
      mIcon.innerText = "AGENDA";
      mAgenda.innerText = "REVEALING THE MANDATE";
      mText.innerText = "Our academic team is meticulously defining the scope of debate for " + title + ". All technical documentation, including the agenda specifics and topic briefs, will be unveiled during the next phase of the summit lifecycle.";
      waitlist.style.display = 'none';
    }

    /* Set current background (if any) and toggle BG button */
    window.currentCommBg = bgPath || null;
    var bgBtn = document.getElementById('commModalBgBtn');
    if (bgBtn) {
      if (window.currentCommBg) {
        bgBtn.style.display = 'inline-block';
        bgBtn.onclick = function () { window.open(window.currentCommBg, '_blank'); };
      } else {
        bgBtn.style.display = 'none';
        bgBtn.onclick = null;
      }
    }

    /* ILLUMINATI BYPASS - Now accessible via standard modal logic */
    const liveCommModal = document.getElementById('commModal');
    if (liveCommModal) {
      liveCommModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  function switchTermsTab(type, btn) {
    document.querySelectorAll('.terms-tab-pill').forEach(function(b) { b.classList.remove('active'); });
    if (btn) {
      btn.classList.add('active');
    } else {
      const activeBtn = document.querySelector('.terms-tab-pill[data-tab="' + type + '"]');
      if (activeBtn) activeBtn.classList.add('active');
    }
    const del = document.getElementById('termsDelegateContent');
    const oc = document.getElementById('termsOcContent');
    const pri = document.getElementById('termsPrivacyContent');
    if (del) del.style.display = type === 'delegate' ? 'block' : 'none';
    if (oc) oc.style.display = type === 'oc' ? 'block' : 'none';
    if (pri) pri.style.display = type === 'privacy' ? 'block' : 'none';
    const scrollBody = document.querySelector('.terms-scroll-body');
    if (scrollBody) scrollBody.scrollTop = 0;
  }
  window.switchTermsTab = switchTermsTab;

  function openTermsModal(initialTab) {
    const termsModal = document.getElementById('termsModal');
    if (termsModal) {
      if (initialTab && typeof initialTab === 'string') {
        if (typeof window.switchTermsTab === 'function') window.switchTermsTab(initialTab);
        else if (typeof switchTermsTab === 'function') switchTermsTab(initialTab);
      }
      termsModal.style.zIndex = '100000';
      termsModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    } else {
      window.location.href = initialTab === 'privacy' ? '/?open=privacy' : '/?open=terms';
    }
  }

  function closeTermsModal() {
    const termsModal = document.getElementById('termsModal');
    if (termsModal) {
      termsModal.classList.remove('active');
      const liveReg = document.getElementById('regModal');
      const liveSel = document.getElementById('selectionModal');
      const liveComm = document.getElementById('commModal');
      if (!liveReg?.classList.contains('active') && !liveSel?.classList.contains('active') && !liveComm?.classList.contains('active')) {
        document.body.style.overflow = '';
      }
    }
  }

  function openSelection() {
    const mIcon = document.getElementById('commModalIcon');
    const mTitle = document.getElementById('commModalTitle');
    const mAgenda = document.getElementById('commModalAgenda');
    const mText = document.getElementById('commModalText');
    const waitlist = document.getElementById('waitlistContainer');

    /*
    if (typeof window.isLive !== 'undefined' && !window.isLive) {
      mIcon.innerText = "SUMMIT STATUS";
      mTitle.innerText = "RESOLVE 2026";
      mAgenda.innerText = "REGISTRATIONS OPENING SOON";
      mText.innerText = "The premier diplomatic summit is meticulously preparing its corridors. Join the elite waitlist to receive priority access to delegate allocations, committee preferences, and exclusive early-bird benefits.";
      waitlist.style.display = 'block';
      
      document.getElementById('commModal').classList.add('active');
      document.body.style.overflow = 'hidden';
      return;
    }
    */
    const liveSel = document.getElementById('selectionModal');
    if (liveSel) liveSel.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function openCommitteeIntro() {
    const prompt = document.getElementById('committeePrompt');
    const committeeCard = document.querySelector('#committees .committee-card');
    if (!prompt || !committeeCard) return;

    // Ensure any previous timer is cleared and reset state
    window.clearTimeout(window.committeePromptTimer);
    prompt.classList.remove('active');
    prompt.setAttribute('aria-hidden', 'false');

    const navbar = document.getElementById('navbar');
    const navHeight = navbar ? navbar.offsetHeight : 0;

    // On small screens the prompt takes up vertical space — compensate for that so the
    // committee card scrolls into view below the prompt.
    const isMobile = window.innerWidth <= 768;
    const mobilePromptEstimate = isMobile ? Math.round(window.innerHeight * 0.42) : 0;
    const targetTop = Math.max(0, committeeCard.getBoundingClientRect().top + window.scrollY - navHeight - mobilePromptEstimate - 18);
    window.scrollTo({ top: targetTop, behavior: 'smooth' });

    // Add a slight delay before showing the prompt so the scroll completes
    window.setTimeout(() => {
      prompt.classList.add('active');
    }, 450);

    // Allow mobile users to tap the backdrop/text to dismiss quickly.
    if (!prompt.dataset.dismissAttached) {
      prompt.addEventListener('click', (ev) => {
        // only dismiss when tapping the backdrop or the prompt itself
        prompt.classList.remove('active');
        prompt.setAttribute('aria-hidden', 'true');
        window.clearTimeout(window.committeePromptTimer);
      });
      prompt.dataset.dismissAttached = '1';
    }

    window.committeePromptTimer = window.setTimeout(() => {
      prompt.classList.remove('active');
      prompt.setAttribute('aria-hidden', 'true');
    }, isMobile ? 4200 : 3200);
  }

  window.openCommitteeIntro = openCommitteeIntro;

  // Waitlist Logic
  const waitlistForm = document.getElementById('waitlistForm');
  const WAITLIST_STORAGE_KEY = 'resolveMunWaitlist';

  function restoreWaitlistData() {
    const saved = localStorage.getItem(WAITLIST_STORAGE_KEY);
    if (saved) {
      const el = document.getElementById('waitlistEmail');
      if (el) el.value = saved;
    }
  }

  function saveWaitlistData() {
    const el = document.getElementById('waitlistEmail');
    if (el) localStorage.setItem(WAITLIST_STORAGE_KEY, el.value);
  }

  document.addEventListener('DOMContentLoaded', restoreWaitlistData);
  const wEmailEl = document.getElementById('waitlistEmail');
  if (wEmailEl) wEmailEl.addEventListener('input', saveWaitlistData);

  document.addEventListener('submit', async function (e) {
      if (!e.target || e.target.id !== 'waitlistForm') return;
      e.preventDefault();
      const formEl = e.target;
      const btn = document.getElementById('waitlistSubmitBtn');
      const success = document.getElementById('waitlistSuccess');
      const emailInput = document.getElementById('waitlistEmail');
      const email = emailInput.value;

      if (!validateForm(formEl)) return;
      btn.innerText = "Adding...";
      btn.disabled = true;
      showSpinner();

      try {
        const token = await getRecaptchaToken('waitlist_submission');
        const data = {
          type: 'WAITLIST_ENTRY',
          email: email,
          recaptcha_token: token
        };

        if (typeof window.submitWaitlistToFirebase === 'function') {
          await window.submitWaitlistToFirebase(data);
        } else {
          await submitToGoogleSheetWithRetry(data, { retries: 2, timeoutMs: 45000 });
        }
        // Hide form and show success message smoothly
        formEl.style.display = 'none';
        if (success) success.style.display = 'block';
        localStorage.removeItem(WAITLIST_STORAGE_KEY);
      } catch (err) {
        showCustomAlert("Submission Error: " + (err && err.message ? err.message : String(err)), 'error', 7000);
        btn.innerText = "Notify Me";
        btn.disabled = false;
      } finally {
        hideSpinner();
      }
    });

  function closeCommModal() {
    const liveComm = document.getElementById('commModal');
    if (liveComm) liveComm.classList.remove('active');
    const liveReg = document.getElementById('regModal');
    const liveSel = document.getElementById('selectionModal');
    if (!liveReg?.classList.contains('active') && !liveSel?.classList.contains('active')) {
      document.body.style.overflow = '';
    }
  }

  function closeSelection() {
    const liveSel = document.getElementById('selectionModal');
    if (liveSel) liveSel.classList.remove('active');
    document.body.style.overflow = '';
  }

  const closeSelectionModalBtn = document.getElementById('closeSelectionModal');
  if (closeSelectionModalBtn) closeSelectionModalBtn.onclick = closeSelection;

  function selectPathway(type) {
    closeSelection();
    if (type === 'delegate') {
      openRegistration();
    } else if (type === 'delegation') {
      openDelRegistration();
    } else if (type === 'oc') {
      openOcRegistration();
    } else if (type === 'eb') {
      openEbRegistration();
    } else if (type === 'socials') {
      openSocialsRegistration();
    } else if (type === 'secretariat') {
      openSecRegistration();
    }
  }

  function requireAuthGate(pathway) {
    window.pendingPathway = pathway || 'delegate';
    if (typeof window.showCustomAlert === 'function') {
      window.showCustomAlert('Please sign in with Google or Email to open registration forms.', 'info');
    }
    if (typeof window.openAuthModal === 'function') {
      window.openAuthModal('signup');
    } else if (typeof window.selectPathway === 'function' && window.selectPathway !== selectPathway) {
      window.selectPathway(pathway || 'delegate');
    }
  }

  function openSocialsRegistration() {
    if (typeof window.__resolveIsAuthenticated !== 'function' || !window.__resolveIsAuthenticated()) {
      requireAuthGate('socials');
      return;
    }
    if (typeof restoreSocialsFormData === 'function') restoreSocialsFormData();
    const socialsModal = document.getElementById('socialsModal');
    if (socialsModal) {
      socialsModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeSocialsRegistration() {
    const socialsModal = document.getElementById('socialsModal');
    if (socialsModal) {
      socialsModal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  function openSecRegistration() {
    if (typeof window.__resolveIsAuthenticated !== 'function' || !window.__resolveIsAuthenticated()) {
      requireAuthGate('secretariat');
      return;
    }
    const secModal = document.getElementById('secModal');
    if (secModal) {
      secModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeSecRegistration() {
    const secModal = document.getElementById('secModal');
    if (secModal) {
      secModal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  function openDelRegistration() {
    if (typeof window.__resolveIsAuthenticated !== 'function' || !window.__resolveIsAuthenticated()) {
      requireAuthGate('delegation');
      return;
    }
    restoreDelFormData();
    /*
    if (typeof window.isLive !== 'undefined' && !window.isLive) {
      openSelection();
      return;
    }
    */
    const delModal = document.getElementById('delModal');
    if (delModal) {
      delModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  window.addEventListener('click', (event) => {
    const liveSel = document.getElementById('selectionModal');
    const liveReg = document.getElementById('regModal');
    const dModal = document.getElementById('delModal');
    const oModal = document.getElementById('ocModal');
    const eModal = document.getElementById('ebModal');
    const cModal = document.getElementById('commModal');
    const tModal = document.getElementById('termsModal');
    if (liveSel && event.target === liveSel) closeSelection();
    if (liveReg && event.target === liveReg) closeRegistration();
    if (dModal && event.target === dModal) closeDelRegistration();
    if (oModal && event.target === oModal) closeOcRegistration();
    if (eModal && event.target === eModal) closeEbRegistration();
    if (cModal && event.target === cModal) {
      cModal.classList.remove('active');
      document.body.style.overflow = '';
    }
    if (tModal && event.target === tModal) {
      closeTermsModal();
    }
  });

  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      if (!file) {
        resolve("");
        return;
      }

      // Automatically downscale and compress images to high-quality JPEG under 300KB
      if (file.type && file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            try {
              const canvas = document.createElement("canvas");
              let width = img.width;
              let height = img.height;
              const maxDim = 1280;

              if (width > maxDim || height > maxDim) {
                if (width > height) {
                  height = Math.round((height * maxDim) / width);
                  width = maxDim;
                } else {
                  width = Math.round((width * maxDim) / height);
                  height = maxDim;
                }
              }

              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext("2d");
              ctx.drawImage(img, 0, 0, width, height);

              const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.82);
              resolve(compressedDataUrl);
            } catch (cvsErr) {
              resolve(e.target.result);
            }
          };
          img.onerror = () => resolve(e.target.result);
          img.src = e.target.result;
        };
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
        return;
      }

      // Non-image files (e.g. PDF)
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  };

  const GOOGLE_APP_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyfh1S7g1oJ9ej06z-OUZnn9BJhVSbSFuCmBESJ53bPTQsPPDL-s5P3HOaZ4RzfWna1/exec";

  async function submitToGoogleSheet(data) {
    try {
      const response = await fetch(GOOGLE_APP_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(data)
      });

      const result = await response.json();
      if (!response.ok || !result || result.status !== 'success') {
        throw new Error((result && result.message) ? result.message : 'Submission failed on server.');
      }

      return result;
    } catch (error) {
      console.error('Error submitting to Google Sheets:', error);
      if (error instanceof Error) throw error;
      throw new Error('Failed to connect to the server.');
    }
  }

  // Robust submit with timeout and retries
  // NOTE: noTimeout:true disables AbortController — required for GAS cold starts (20-30s)
  async function submitToGoogleSheetWithRetry(data, options = {}) {
    const retries = options.retries ?? 2;
    const timeoutMs = options.timeoutMs ?? 45000;
    const noTimeout = options.noTimeout ?? false;

    for (let attempt = 0; attempt <= retries; attempt++) {
      let controller = null;
      let id = null;
      if (!noTimeout) {
        controller = new AbortController();
        id = setTimeout(() => controller.abort(), timeoutMs);
      }
      try {
        const fetchOptions = {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(data),
        };
        if (controller) fetchOptions.signal = controller.signal;

        const response = await fetch(GOOGLE_APP_SCRIPT_URL, fetchOptions);
        if (id) clearTimeout(id);

        const result = await response.json().catch(() => null);
        if (response.ok && result && result.status === 'success') {
          return result;
        }

        const msg = (result && result.message) ? result.message : 'Server rejected the submission';
        throw new Error(msg);
      } catch (err) {
        if (id) clearTimeout(id);
        const isLast = attempt === retries;
        if (err.name === 'AbortError') {
          if (isLast) throw new Error('Request timed out after ' + (timeoutMs / 1000) + 's. Please try again.');
        } else if (isLast) {
          throw err;
        }
        // backoff before retry
        await new Promise(r => setTimeout(r, 800 * Math.pow(2, attempt)));
      }
    }
  }

  // Modern File Upload Handler
  // Document-level file upload validation & preview fallback (works after client-side navigation)
  const PAGE_JSX_FILE_IDS = new Set(['regDriveLink', 'delDriveLink', 'ocDriveLink', 'socialsDriveLink', 'ebCv']);
  document.addEventListener('change', function (ev) {
    const input = ev && ev.target;
    if (!input || !input.classList || !input.classList.contains('file-upload-input')) return;
    const wrapper = input.closest('.file-upload-wrapper');
    if (!wrapper) return;
    const fileNameSpan = wrapper.querySelector('.file-name');

    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      const maxSize = 15 * 1024 * 1024; // 15MB (auto-compressed if needed)

      if (file.size > maxSize) {
        showCustomAlert(`⚠️ ERROR: "${file.name}" exceeds 15MB limit.`, "error");
        input.value = '';
        if (fileNameSpan) {
          fileNameSpan.textContent = "FILE TOO LARGE (MAX 15MB)";
          fileNameSpan.style.color = "#ef4444";
        }
        wrapper.style.borderColor = "#ef4444";
        return;
      }

      if (!PAGE_JSX_FILE_IDS.has(input.id) && fileNameSpan) {
        fileNameSpan.textContent = file.name;
        fileNameSpan.style.color = 'var(--gold-light)';
        wrapper.style.borderColor = 'var(--gold)';
      }
    } else if (fileNameSpan) {
      fileNameSpan.textContent = "No file chosen";
      fileNameSpan.style.color = 'var(--muted)';
      wrapper.style.borderColor = 'rgba(255, 255, 255, 0.1)';
    }
  });

  const closeModal = document.getElementById('closeModal');
  const regForm = document.getElementById('regForm');

  // AUTO-SAVE form fields to localStorage
  const STORAGE_KEY = 'resolveMunRegForm';
  const formFieldIds = [
    'regName', 'regGrade', 'regPhone', 'regEmail', 'regInstitute', 'regAddress',
    'regTransport', 'regDob', 'regReferral', 'regEmergencyName', 'regEmergencyPhone', 'regExp',
    'pref1_committee', 'pref1_port1', 'pref1_port2', 'pref1_role',
    'pref2_committee', 'pref2_port1', 'pref2_port2', 'pref2_role',
    'pref3_committee', 'pref3_port1', 'pref3_port2', 'pref3_role',
    'regTxnID', 'regAdditionalInfo', 'regUTR'
  ];

  function saveFormData() {
    const saved = {};
    formFieldIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) saved[id] = el.value;
    });
    const activeStep = document.querySelector('#regModal .form-step.active');
    if (activeStep && activeStep.id) {
      saved._activeStep = parseInt(activeStep.id.replace('step', ''), 10) || 1;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }

  function restoreFormData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw);
      formFieldIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && saved[id]) {
          let val = saved[id];
          if ((id.endsWith('_committee') || id.startsWith('ebPref')) && val === 'LOKSABHA') {
            val = 'LOK SABHA';
          }
          el.value = val;
          if (id === 'regDob') {
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
      // Re-trigger committee UI updates so containers/roles show correctly
      [1, 2, 3].forEach(n => {
        const commVal = saved['pref' + n + '_committee'];
        if (commVal) {
          updatePortfolioOptions(n);
          const port1 = document.getElementById('pref' + n + '_port1');
          const port2 = document.getElementById('pref' + n + '_port2');
          const role = document.getElementById('pref' + n + '_role');
          if (port1 && saved['pref' + n + '_port1']) port1.value = saved['pref' + n + '_port1'];
          if (port2 && saved['pref' + n + '_port2']) port2.value = saved['pref' + n + '_port2'];
          if (role && saved['pref' + n + '_role']) role.value = saved['pref' + n + '_role'];
        }
      });
      if (saved._activeStep && saved._activeStep >= 1 && saved._activeStep <= 3) {
        const modal = document.getElementById('regModal');
        if (modal) {
          modal.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
          const target = modal.querySelector('#step' + saved._activeStep);
          if (target) target.classList.add('active');
        }
      }
    } catch (_) { }
  }

  function clearFormData() {
    localStorage.removeItem(STORAGE_KEY);
  }

  // Restore on load
  document.addEventListener('DOMContentLoaded', restoreFormData);

  // Document-level draft persistence & referral listener (never lost across client-side navigation)
  const formFieldIdSet = new Set(formFieldIds);
  const handleRegFieldEvent = (ev) => {
    const id = ev?.target?.id;
    if (!id) return;
    if (formFieldIdSet.has(id)) saveFormData();
    if (id === 'regReferral') updateDelegatePaymentUI();
  };
  document.addEventListener('input', handleRegFieldEvent);
  document.addEventListener('change', handleRegFieldEvent);

  function openRegistration() {
    if (typeof window.__resolveIsAuthenticated !== 'function' || !window.__resolveIsAuthenticated()) {
      requireAuthGate('delegate');
      return;
    }
    restoreFormData();
    try {
      const urlRef = (new URLSearchParams(window.location.search).get('ref') || new URLSearchParams(window.location.search).get('referral') || '').trim().toUpperCase();
      const pendingRef = urlRef || (localStorage.getItem('resolve_pending_ref') || '').trim().toUpperCase();
      const refEl = document.getElementById('regReferral');
      if (refEl) {
        if (window.__siteSettings && window.__siteSettings.delegateReferralsDisabled) {
          refEl.value = '';
          refEl.disabled = true;
        } else if (pendingRef && (urlRef || !refEl.value)) {
          refEl.value = pendingRef;
        }
      }
      if (typeof window.__applyPendingReferral === 'function') window.__applyPendingReferral();
      updateDelegatePaymentUI();
    } catch (_) { }
    const liveRegModal = document.getElementById('regModal');
    if (liveRegModal) {
      const subtitle = liveRegModal.querySelector('.modal-subtitle');
      if (subtitle) subtitle.textContent = 'Step 1 of 3 · Personal Details';
      liveRegModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeRegistration() {
    saveFormData();
    const liveRegModal = document.getElementById('regModal');
    if (liveRegModal) liveRegModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  function copyUPI() {
    const upi = document.getElementById('upiID')?.innerText;
    if (!upi) return;
    navigator.clipboard.writeText(upi).then(() => {
      const btn = document.querySelector('#regModal .copy-btn');
      if (!btn) return;
      const original = btn.innerHTML;
      btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      setTimeout(() => btn.innerHTML = original, 2000);
    });
  }

  function nextStep(stepNum) {
    const modal = document.getElementById('regModal');
    if (!modal) return;
    const currentActiveStep = modal.querySelector('.form-step.active');
    const currentStepNum = currentActiveStep ? (parseInt(currentActiveStep.id.replace('step', ''), 10) || 1) : 1;

    if (stepNum > currentStepNum && currentActiveStep) {
      if (currentStepNum === 2) {
        updatePortfolioOptions(1);
        updatePortfolioOptions(2);
        updatePortfolioOptions(3);
      }
      const inputs = currentActiveStep.querySelectorAll('input[required], select[required], textarea[required]');
      let isValid = true;
      let firstInvalid = null;

      inputs.forEach(input => {
        const isDobField = input.id === 'regDob';
        if (input.offsetParent === null && !isDobField) return;

        let inputLineValid = true;
        let errMsg = isDobField ? "Please select your date of birth." : "This field is required.";

        if (!input.value.trim()) {
          inputLineValid = false;
        } else if (isDobField && Number(String(input.value).split('-')[0]) > 2016) {
          inputLineValid = false;
          errMsg = "Please select your actual birth year in Date of Birth.";
        } else if (input.id === 'regPhone' || input.id === 'regEmergencyPhone') {
          const digits = input.value.replace(/\D/g, '').slice(-10);
          const phoneRegex = /^[6-9][0-9]{9}$/;
          if (!phoneRegex.test(digits)) {
            inputLineValid = false;
            errMsg = "Enter a valid 10-digit mobile number.";
          } else if (input.id === 'regEmergencyPhone') {
            const delPhoneDigits = (document.getElementById('regPhone')?.value || '').replace(/\D/g, '').slice(-10);
            if (delPhoneDigits && digits === delPhoneDigits) {
              inputLineValid = false;
              errMsg = "Parent / Emergency number cannot be the same as the delegate's phone number.";
            }
          }
        }

        if (!inputLineValid) {
          showError(input, errMsg);
          isValid = false;
          if (!firstInvalid) firstInvalid = isDobField ? (document.getElementById('regDobMount') || input.parentElement) : input;
        } else {
          clearError(input);
        }
      });

      if (currentStepNum === 2) {
        for (let i = 1; i <= 3; i++) {
          const comm = document.getElementById(`pref${i}_committee`)?.value;
          if (comm && comm !== 'IP') {
            const p1 = document.getElementById(`pref${i}_port1`);
            const p2 = document.getElementById(`pref${i}_port2`);
            if (p1 && p2 && p1.value.trim().toLowerCase() === p2.value.trim().toLowerCase() && p1.value.trim() !== "") {
              showError(p1, "Portfolios must be unique.");
              showError(p2, "Portfolios must be unique.");
              isValid = false;
              if (!firstInvalid) firstInvalid = p1;
            }
          }
        }
      }

      if (!isValid) {
        if (firstInvalid && firstInvalid.scrollIntoView) {
          firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        showCustomAlert("Please complete the highlighted required fields before continuing.", "warning", 5000);
        return;
      }
    }

    if (stepNum === 3) {
      updateDelegatePaymentUI();
    }

    modal.querySelectorAll('.form-step').forEach(step => step.classList.remove('active'));
    const targetStep = modal.querySelector('#step' + stepNum);
    if (targetStep) targetStep.classList.add('active');

    const subtitle = modal.querySelector('.modal-subtitle');
    if (subtitle) {
      const stepLabels = {
        1: 'Step 1 of 3 · Personal Details',
        2: 'Step 2 of 3 · Committee Preferences',
        3: 'Step 3 of 3 · Payment & Submission'
      };
      subtitle.textContent = stepLabels[stepNum] || `Step ${stepNum} of 3`;
    }

    const modalContent = modal.querySelector('.modal-content');
    if (modalContent) modalContent.scrollTop = 0;

    const progressSteps = document.querySelectorAll('#regModal .progress-step');
    progressSteps.forEach((step, idx) => {
      if (idx < stepNum) {
        step.classList.add('active');
      } else {
        step.classList.remove('active');
      }
    });

    saveFormData();

    // Telemetry & Abandoned Lead Capture with accurate step
    try {
      const name = document.getElementById('regName')?.value || '';
      const email = document.getElementById('regEmail')?.value || '';
      const phone = document.getElementById('regPhone')?.value || '';
      const stepMap = {
        1: 'Step 1: Personal Details',
        2: 'Step 2: Committee Preferences',
        3: 'Step 3: Payment Screen'
      };
      sendAbandonedDraftLead('Individual Delegate', name, email, phone, stepMap[stepNum] || `Step ${stepNum}`);
    } catch(e) {}
  }

  function updatePortfolioOptions(prefNum) {
    const selectEl = document.getElementById(`pref${prefNum}_committee`);
    const container = document.getElementById(`pref${prefNum}_container`);
    const portfolioDiv = document.getElementById(`pref${prefNum}_portfolios`);
    const roleSelect = document.getElementById(`pref${prefNum}_role`);
    if (!selectEl) return;

    const committee = selectEl.value;
    if (container) container.style.display = committee ? 'block' : 'none';

    if (committee === 'IP') {
      if (portfolioDiv) {
        portfolioDiv.style.display = 'none';
        portfolioDiv.querySelectorAll('input').forEach(input => {
          input.required = false;
        });
      }
      if (roleSelect) {
        roleSelect.style.display = 'block';
        roleSelect.required = true;
      }
    } else if (committee) {
      if (portfolioDiv) {
        portfolioDiv.style.display = 'grid';
        portfolioDiv.querySelectorAll('input').forEach(input => {
          input.required = true;
          const isFirst = input.id.includes('port1');
          if (committee === 'IFI') input.placeholder = isFirst ? 'Film Personality / Role 1' : 'Film Personality / Role 2';
          else if (committee === 'Marvel') input.placeholder = isFirst ? 'Character Preference 1' : 'Character Preference 2';
          else if (committee === 'Lok Sabha') input.placeholder = isFirst ? 'MP / Portfolio Preference 1' : 'MP / Portfolio Preference 2';
          else input.placeholder = isFirst ? 'Country Preference 1' : 'Country Preference 2';
        });
      }
      if (roleSelect) {
        roleSelect.style.display = 'none';
        roleSelect.required = false;
      }
    }

    // Dynamic Filter: Prevent selecting the same committee across preferences
    const allSelects = [
      document.getElementById('pref1_committee'),
      document.getElementById('pref2_committee'),
      document.getElementById('pref3_committee')
    ].filter(Boolean);

    const selectedValues = allSelects.map(s => s.value).filter(v => v !== "");

    allSelects.forEach((select, index) => {
      const currentVal = select.value;
      Array.from(select.options).forEach(option => {
        if (option.value === "" || option.value === currentVal) {
          option.disabled = false;
          option.style.display = 'block';
        } else if (selectedValues.includes(option.value)) {
          option.disabled = true;
          option.style.display = 'none';
        } else {
          option.disabled = false;
          option.style.display = 'block';
        }
      });
    });
  }

  if (closeModal) closeModal.addEventListener('click', closeRegistration);

  // HERO SCROLL FADE
  const heroScroll = document.querySelector('.hero-scroll');
  window.addEventListener('scroll', () => {
    if (!heroScroll) return;
    // Fades and translates smoothly based on scroll distance
    const scrollPos = window.scrollY;
    const threshold = 150;

    if (scrollPos > 10) {
      heroScroll.classList.add('hidden');
    } else {
      heroScroll.classList.remove('hidden');
    }
  }, { passive: true });

  // Custom cursor completely disabled - native zero-lag system cursor enabled
  document.documentElement.classList.remove('custom-cursor-enabled');
  const oldDot = document.getElementById('cursorDot');
  const oldReticle = document.getElementById('cursorReticle');
  if (oldDot) oldDot.remove();
  if (oldReticle) oldReticle.remove();

  // Attach to registration triggers
  document.querySelectorAll('.nav-cta').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      // Only triggered by buttons without specific onclick handlers
      if (!btn.hasAttribute('onclick')) {
        openSelection();
      }
    });
  });

  // Handle form submission (document-level delegation so client-side navigation never loses the listener)
  document.addEventListener('submit', async function (e) {
    if (!e.target || e.target.id !== 'regForm') return;
    e.preventDefault();
    const formEl = e.target;
    if (!validateForm(formEl)) return;
    const btn = formEl.querySelector('button[type="submit"]');
    const closeBtn = document.getElementById('closeModal');
    const backBtns = formEl.querySelectorAll('.btn-back');

    // Submission Hardening + Live Stage Loader
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = 'Submitting...';
    }
    if (closeBtn) closeBtn.style.pointerEvents = 'none';
    backBtns.forEach(b => b.disabled = true);
    showSpinner('Verifying Details...', 'Checking your application & security token');

    try {
      // Get reCAPTCHA v3 token (hard 2.5s timeout so AdBlock/Wi-Fi never hangs)
      const token = await getRecaptchaToken('delegate_registration');

      // Upload payment screenshot directly to Supabase Storage (or compressed JPEG fallback < 400KB)
      showSpinner('Uploading Payment Proof...', 'Securing your UPI screenshot');
      const fileInput = document.getElementById("regDriveLink");
      let screenshotUrl = fileInput?.dataset?.uploadedUrl || "";
      let fileBase64 = "";
      let fileName = "";
      if (fileInput && fileInput.files && fileInput.files.length > 0) {
        const file = fileInput.files[0];
        fileName = file.name;
        if (!screenshotUrl && typeof window.uploadFileToSupabase === 'function') {
          try {
            screenshotUrl = await window.uploadFileToSupabase(file, 'payment-screenshots', 'DEL_PAY');
            if (screenshotUrl && fileInput) fileInput.dataset.uploadedUrl = screenshotUrl;
          } catch (_) {}
        }
        if (!screenshotUrl) {
          fileBase64 = await compressImageFileToDataUrl(file);
        }
      }

      const nameVal = (document.getElementById("regName")?.value || "").trim();
      const emailVal = (document.getElementById("regEmail")?.value || "").trim();
      const utrVal = (document.getElementById("regTxnID")?.value || document.getElementById("regUTR")?.value || "").trim();

      const data = {
        action: 'SUBMIT_DELEGATE',
        type: 'DELEGATE_REGISTRATION',
        isVerifiedUser: true,
        recaptcha_token: token || "PASS_AUTH_DELEGATE",
        recaptchaToken: token || "PASS_AUTH_DELEGATE",
        name: nameVal,
        fullName: nameVal,
        grade: document.getElementById("regGrade")?.value || "",
        dob: document.getElementById("regDob")?.value || "",
        phone: document.getElementById("regPhone")?.value || "",
        email: emailVal,
        institute: document.getElementById("regInstitute")?.value || "",
        institution: document.getElementById("regInstitute")?.value || "",
        address: document.getElementById("regAddress")?.value || "",
        transport: document.getElementById("regTransport")?.value || "No",
        experience: document.getElementById("regExp")?.value || "",
        payment_utr: utrVal,
        paymentUTR: utrVal,
        payment_screenshot_url: screenshotUrl || fileBase64,
        payment_screenshot_link: screenshotUrl || fileBase64,
        screenshotName: fileName,
        fileName: fileName,

        pref1_committee: document.getElementById("pref1_committee")?.value || "",
        pref1_country: (document.getElementById("pref1_committee")?.value === "IP")
          ? (document.getElementById("pref1_role")?.value || "")
          : (((document.getElementById("pref1_port1")?.value || "") + " / " + (document.getElementById("pref1_port2")?.value || "")).replace(/^\s*\/\s*$/, "")),

        pref2_committee: document.getElementById("pref2_committee")?.value || "",
        pref2_country: (document.getElementById("pref2_committee")?.value === "IP")
          ? (document.getElementById("pref2_role")?.value || "")
          : (((document.getElementById("pref2_port1")?.value || "") + " / " + (document.getElementById("pref2_port2")?.value || "")).replace(/^\s*\/\s*$/, "")),

        pref3_committee: document.getElementById("pref3_committee")?.value || "",
        pref3_country: (document.getElementById("pref3_committee")?.value === "IP")
          ? (document.getElementById("pref3_role")?.value || "")
          : (((document.getElementById("pref3_port1")?.value || "") + " / " + (document.getElementById("pref3_port2")?.value || "")).replace(/^\s*\/\s*$/, "")),

        registration_fee: getDelegateFeeFromReferral(),
        emergency_name: document.getElementById("regEmergencyName")?.value || "",
        emergency_phone: document.getElementById("regEmergencyPhone")?.value || "",
        referral: (window.__siteSettings && window.__siteSettings.delegateReferralsDisabled) ? "" : (document.getElementById("regReferral")?.value || "")
      };

      let submitRes = null;

      // 1. Primary & Authoritative: Server-side unified pipeline via /api/admin/ (with 35s timeout)
      showSpinner('Saving Registration...', 'Issuing Delegate ID & confirmation email');
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 35000);
      let apiRes;
      try {
        apiRes = await fetch('/api/admin/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (apiRes.status === 413) {
        throw new Error('[ERR-DEL-413] Payment screenshot is too large. Please upload a cropped/smaller image.');
      }
      const apiJson = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok || apiJson.status === 'error' || (!apiJson.regId && !apiJson.ticketId && !apiJson.delegateId && apiJson.status !== 'success')) {
        throw new Error(`[ERR-DEL-${apiRes.status || 500}] ${apiJson.message || 'Could not save your registration right now. Please tap Submit again — your details are preserved.'}`);
      }
      submitRes = apiJson;

      if (typeof window !== 'undefined') {
        localStorage.setItem('resolve_user_registered', 'true');
        localStorage.setItem('resolve_user_email', emailVal);
        localStorage.setItem('resolve_user_name', nameVal);
        if (submitRes && (submitRes.regId || submitRes.delegateId)) {
          localStorage.setItem('resolve_delegate_id', submitRes.regId || submitRes.delegateId);
        }
      }

      const ticketId = (submitRes && (submitRes.regId || submitRes.delegateId)) || `RM26-DEL-${Math.floor(1000 + Math.random() * 9000)}`;
      clearFormData();
      formEl.reset();
      nextStep(1);
      closeRegistration();
      if (typeof window.showPaymentReceiptModal === 'function') {
        window.showPaymentReceiptModal({
          ticketId,
          amount: data.registration_fee,
          date: new Date(),
          cardHolder: nameVal,
          utrNumber: utrVal,
          passCategory: "Delegate Pass",
          barcodeValue: ticketId,
          onContinue: () => { window.location.href = '/dashboard'; }
        });
      } else {
        showCustomAlert('Registration successful! Confirmation email sent. Redirecting to your dashboard...', 'success', 5000);
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1500);
      }
    } catch (err) {
      const isTimeout = err && err.name === 'AbortError';
      const errMsg = isTimeout
        ? '[ERR-DEL-TIMEOUT] Submission timed out after 35s. Please check your connection and tap Submit again.'
        : (err && err.message ? err.message : '[ERR-DEL-NET] Network error while submitting. Please try again.');
      showCustomAlert(errMsg, 'error', 9000);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = 'Submit Registration';
      }
      if (closeBtn) closeBtn.style.pointerEvents = 'all';
      backBtns.forEach(b => b.disabled = false);
      hideSpinner();
    }
  });
  // Hero section register button (Scroll only)
  const heroRegBtn = document.querySelector('.hero-reg-btn');
  if (heroRegBtn) {
    heroRegBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.getElementById('register');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  // DELEGATION MODAL LOGIC
  const delModal = document.getElementById('delModal');
  const openDelBtn = document.getElementById('openDelModal');
  const closeDelBtn = document.getElementById('closeDelModal');
  const delRegForm = document.getElementById('delRegForm');

  // AUTO-SAVE DELEGATION form fields
  const DEL_STORAGE_KEY = 'resolveMunDelRegForm';
  const delFormFieldIds = [
    'delInstName', 'delAdviserName', 'delAdviserPhone', 'delAdviserEmail', 'delSize',
    'delReferral', 'delTxnID', 'delUTR'
  ];

  function saveDelFormData() {
    const saved = {};
    // Save Step 1 & 3 static fields
    delFormFieldIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) saved[id] = el.value;
    });

    // Save dynamic delegate fields
    const container = document.getElementById('delegateInputsContainer');
    if (container) {
      container.querySelectorAll('input, select').forEach(input => {
        saved[input.name] = input.value;
      });
    }

    const activeStep = document.querySelector('#delModal .form-step.active');
    if (activeStep && activeStep.id) {
      saved._activeStep = parseInt(activeStep.id.replace('delStep', ''), 10) || 1;
    }

    localStorage.setItem(DEL_STORAGE_KEY, JSON.stringify(saved));
  }

  function restoreDelFormData() {
    const raw = localStorage.getItem(DEL_STORAGE_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw);
      // Restore static fields
      delFormFieldIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && saved[id]) {
          el.value = saved[id];
        }
      });

      // Update price display
      updateDelPrice();
      // Re-generate delegate fields which will use the saved values
      updateDelegateFields();

      if (saved._activeStep && saved._activeStep >= 1 && saved._activeStep <= 3) {
        document.querySelectorAll('#delModal .form-step').forEach(s => s.classList.remove('active'));
        const target = document.getElementById('delStep' + saved._activeStep);
        if (target) target.classList.add('active');
      }
    } catch (_) { }
  }

  function clearDelFormData() {
    localStorage.removeItem(DEL_STORAGE_KEY);
  }

  // Restore on load
  document.addEventListener('DOMContentLoaded', restoreDelFormData);

  // Attach listeners to static fields
  delFormFieldIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', saveDelFormData);
      el.addEventListener('change', saveDelFormData);
    }
  });

  function updateDelPrice() {
    const size = parseInt(document.getElementById('delSize')?.value) || 15;
    const display = document.getElementById('delTotalPriceDisplay');
    if (display) {
      display.innerText = `Custom Quote (${size} Delegates)`;
    }
    saveDelFormData();
  }

  function updateDelPortfolioOptions(index) {
    const committeeSelect = document.querySelector(`select[name="del_pref_${index}"]`);
    const container = document.getElementById(`del_portfolio_container_${index}`);
    if (!committeeSelect || !container) return;

    const committee = committeeSelect.value;
    const isIP = committee === 'IP';

    // Smoothly update the label and input type
    container.innerHTML = `
      <label id="del_label_${index}">${isIP ? 'Role Preference' : 'Country Preference'}</label>
      ${isIP ? `
        <select name="del_country_${index}" required>
          <option value="" disabled selected>Select Role</option>
          <option value="Reporter">Reporter</option>
          <option value="Photographer">Photographer</option>
        </select>
      ` : `
        <input type="text" name="del_country_${index}" placeholder="Preferred Country" required>
      `}
    `;

    // Re-attach save listeners
    container.querySelectorAll('input, select').forEach(input => {
      input.addEventListener('input', saveDelFormData);
      input.addEventListener('change', saveDelFormData);
    });
    saveDelFormData();
  }

  function updateDelegateFields() {
    const container = document.getElementById('delegateInputsContainer');
    if (!container) return;
    const size = parseInt(document.getElementById('delSize')?.value) || 0;
    if (size < 15) return;

    // Look for values in localStorage first, then in current DOM
    let savedValues = {};
    const raw = localStorage.getItem(DEL_STORAGE_KEY);
    if (raw) {
      try { savedValues = JSON.parse(raw); } catch (e) { }
    }

    // Also merge current UI values if they aren't in storage yet
    const currentInputs = container.querySelectorAll('input, select');
    currentInputs.forEach(input => {
      if (input.value) savedValues[input.name] = input.value;
    });

    container.innerHTML = '';

    for (let i = 1; i <= size; i++) {
      const fieldset = document.createElement('div');
      fieldset.className = 'delegate-entry';
      fieldset.style.padding = '20px';
      fieldset.style.marginBottom = '20px';
      fieldset.style.background = 'rgba(255,255,255,0.03)';
      fieldset.style.border = '1px solid rgba(255,255,255,0.1)';
      fieldset.style.borderRadius = '12px';

      fieldset.innerHTML = `
        <h4 style="color: var(--gold); margin-bottom: 15px; font-size: 0.9rem;">Delegate #${i} ${i === 1 ? '(Head Delegate)' : ''}</h4>
        <div class="form-group">
          <label>Full Name</label>
          <input type="text" name="del_name_${i}" placeholder="Enter name" required autocomplete="name" value="${savedValues[`del_name_${i}`] || (i === 1 ? (localStorage.getItem('resolve_user_name') || '') : '')}">
        </div>
        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
           <div>
            <label>Contact Number</label>
            <input type="tel" name="del_phone_${i}" placeholder="Phone number" required autocomplete="tel" value="${savedValues[`del_phone_${i}`] || ''}" pattern="[0-9]{10}" minlength="10" maxlength="10" title="Please enter a valid 10-digit phone number">
           </div>
           <div>
            <label>Email ID</label>
            <input type="email" name="del_email_${i}" placeholder="Email" required autocomplete="email" value="${savedValues[`del_email_${i}`] || ''}" pattern="[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}">
           </div>
        </div>
        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
           <div>
            <label>Committee Preference</label>
            <select name="del_pref_${i}" required onchange="updateDelPortfolioOptions(${i})">
              <option value="" disabled ${!savedValues[`del_pref_${i}`] ? 'selected' : ''}>Select Committee</option>
              <option value="DISEC" ${savedValues[`del_pref_${i}`] === 'DISEC' ? 'selected' : ''}>DISEC</option>
              <option value="UNHRC" ${savedValues[`del_pref_${i}`] === 'UNHRC' ? 'selected' : ''}>UNHRC</option>
              <option value="UNSC" ${savedValues[`del_pref_${i}`] === 'UNSC' ? 'selected' : ''}>UNSC</option>
              <option value="LOK SABHA" ${(savedValues[`del_pref_${i}`] === 'LOK SABHA' || savedValues[`del_pref_${i}`] === 'LOKSABHA') ? 'selected' : ''}>Lok Sabha</option>
              <option value="COMMITTEE X" ${savedValues[`del_pref_${i}`] === 'COMMITTEE X' ? 'selected' : ''}>Committee X</option>
              <option value="IP" ${savedValues[`del_pref_${i}`] === 'IP' ? 'selected' : ''}>International Press</option>
            </select>
           </div>
           <div id="del_portfolio_container_${i}">
            <label id="del_label_${i}">${savedValues[`del_pref_${i}`] === 'IP' ? 'Role Preference' : 'Country Preference'}</label>
            ${savedValues[`del_pref_${i}`] === 'IP' ? `
              <select name="del_country_${i}" required>
                <option value="" disabled ${!savedValues[`del_country_${i}`] ? 'selected' : ''}>Select Role</option>
                <option value="Reporter" ${savedValues[`del_country_${i}`] === 'Reporter' ? 'selected' : ''}>Reporter</option>
                <option value="Photographer" ${savedValues[`del_country_${i}`] === 'Photographer' ? 'selected' : ''}>Photographer</option>
                <option value="Caricaturist" ${savedValues[`del_country_${i}`] === 'Caricaturist' ? 'selected' : ''}>Caricaturist</option>
              </select>
            ` : `
              <input type="text" name="del_country_${i}" placeholder="Preferred Country" required value="${savedValues[`del_country_${i}`] || ''}">
            `}
           </div>
        </div>
      `;
      container.appendChild(fieldset);

      // Re-attach listeners for new inputs to persist to localStorage if needed
      fieldset.querySelectorAll('input, select').forEach(input => {
        input.addEventListener('input', saveDelFormData);
        input.addEventListener('change', saveDelFormData);
      });
    }
  }

  // Initial call
  document.addEventListener('DOMContentLoaded', () => {
    updateDelPrice();
    updateDelegateFields();
    restoreOcFormData();

    // LIVE TOGGLE LOGIC
    if (typeof window.isLive !== 'undefined' && !window.isLive) {
      // 1. All applications are made Coming Soon (Handled by JS alerts/modals in open functions)

      // 2. Iluminati is NO LONGER blurred (Bypassed)
      /*
      document.querySelectorAll('.committee-card').forEach(card => {
        const name = card.querySelector('.committee-name').innerText;
        if (name === 'ILLUMINATI') {
          card.classList.add('is-coming-soon', 'coming-soon-overlay');
        }
      });
      */

      // 3. The Secretariat is also blured and coming soon
      const secTrack = document.getElementById('secTrack');
      if (secTrack) {
        secTrack.classList.add('is-coming-soon');
        const container = document.querySelector('.sec-carousel-container');
        if (container && !container.querySelector('.secretariat-coming-soon')) {
          const banner = document.createElement('div');
          banner.className = 'secretariat-coming-soon coming-soon-overlay';
          container.appendChild(banner);
        }
      }

      // 4. The Cash Prize Card is Revealed (Bypassed)
      /*
      document.querySelectorAll('.about-stat').forEach(stat => {
        const descEl = stat.querySelector('.desc');
        const isCashReward = stat.classList.contains('cash-rewards-stat') || 
                            (descEl && descEl.textContent.trim().toLowerCase() === 'cash rewards');
        
        if (isCashReward) {
          stat.classList.add('coming-soon-overlay', 'cash-prize-coming-soon');
          // Blur the inner text specifically so the overlay stays sharp!
          stat.querySelectorAll('.num, .desc').forEach(el => el.classList.add('is-coming-soon'));
        }
      });
      */

      // 5. OC Applications Section (BYPASSED - Always Active)
      /* 
      const ocSection = document.getElementById('oc-applications');
      if (ocSection) {
        ocSection.style.position = 'relative'; 
        const ocInner = ocSection.querySelector('.oc-inner');
        if (ocInner) {
          ocInner.classList.add('is-coming-soon');
          const banner = document.createElement('div');
          banner.className = 'oc-coming-soon coming-soon-overlay';
          ocSection.appendChild(banner);
        }
      }
      */

      // 6. EB Applications Section (BYPASSED - Always Active)
      /* 
      const ebSection = document.getElementById('eb-applications');
      if (ebSection) {
        ebSection.style.position = 'relative';
        const ebInner = ebSection.querySelector('.eb-inner');
        if (ebInner) {
          ebInner.classList.add('is-coming-soon');
          const banner = document.createElement('div');
          banner.className = 'eb-coming-soon coming-soon-overlay';
          ebSection.appendChild(banner);
        }
      }
      */
    }
  });

  if (openDelBtn && delModal) {
    openDelBtn.addEventListener('click', (e) => {
      e.preventDefault();
      delModal.classList.add('active');
      document.body.style.overflow = 'hidden';
      restoreDelFormData();
      // Ensure fields are correct when opening
      updateDelPrice();
      updateDelegateFields();
    });
  }

  if (closeDelBtn) {
    closeDelBtn.addEventListener('click', closeDelRegistration);
  }

  function copyDelUPI() {
    const upiID = document.getElementById('delUpiID').innerText;
    navigator.clipboard.writeText(upiID).then(() => {
      const btn = document.querySelector('#delModal .copy-btn');
      const original = btn.innerHTML;
      btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      setTimeout(() => btn.innerHTML = original, 2000);
    });
  }

  function closeDelRegistration() {
    saveDelFormData();
    const delModal = document.getElementById('delModal');
    if (delModal) delModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  function nextDelStep(stepNum) {
    const currentStep = document.querySelector('#delModal .form-step.active');
    if (!currentStep) return;
    const currentStepNum = parseInt(currentStep.id.replace('delStep', ''));

    if (stepNum > currentStepNum) {
      // Validate current step
      const inputs = currentStep.querySelectorAll('input[required], select[required], textarea[required]');
      let isValid = true;

      inputs.forEach(input => {
        if (!input.value.trim()) {
          input.style.borderBottomColor = '#ff4444';
          isValid = false;
        } else {
          input.style.borderBottomColor = '';
        }

        // Phone specific validation (allows +91 / 0 autofill)
        if (input.type === 'tel') {
          const phoneVal = normalizeTenDigitPhone(input.value);
          const phoneRegex = /^[6-9][0-9]{9}$/;
          if (!phoneRegex.test(phoneVal)) {
            input.style.borderBottomColor = '#ff4444';
            isValid = false;
          }
        }
      });

      // Special check for Step 1: Minimum Size (8 delegates)
      if (currentStepNum === 1) {
        const size = parseInt(document.getElementById('delSize')?.value, 10);
        if (isNaN(size) || size < 8) {
          showCustomAlert('Minimum delegation size is 8 delegates.', 'warning');
          const sizeEl = document.getElementById('delSize');
          if (sizeEl) sizeEl.style.borderBottomColor = '#ff4444';
          isValid = false;
        }
      }

      if (!isValid) {
        showCustomAlert('Please complete all highlighted required fields before continuing.', 'warning', 5000);
        return;
      }
    }

    document.querySelectorAll('#delModal .form-step').forEach(step => step.classList.remove('active'));
    const targetStep = document.getElementById('delStep' + stepNum);
    if (targetStep) targetStep.classList.add('active');

    const delSub = document.querySelector('#delModal .modal-subtitle');
    if (delSub) {
      const stepMap = {
        1: 'Step 1 of 3 · Institutional Details',
        2: 'Step 2 of 3 · Delegation List',
        3: 'Step 3 of 3 · Delegation Payment'
      };
      delSub.textContent = stepMap[stepNum] || `Step ${stepNum} of 3`;
    }

    if (stepNum === 3) {
      const size = parseInt(document.getElementById('delSize')?.value, 10) || 8;
      const display = document.getElementById('delTotalPriceDisplay');
      if (display) display.innerText = `Custom Quote (${size} Delegates)`;
    }

    // Telemetry & Abandoned Lead Capture with accurate step
    try {
      const name = document.getElementById('delHeadName')?.value || document.getElementById('delAdviserName')?.value || '';
      const email = document.getElementById('delHeadEmail')?.value || document.getElementById('delEmail')?.value || document.getElementById('delAdviserEmail')?.value || '';
      const phone = document.getElementById('delHeadPhone')?.value || document.getElementById('delPhone')?.value || document.getElementById('delAdviserPhone')?.value || '';
      const stepMap = {
        1: 'Step 1: Institutional Details',
        2: 'Step 2: Delegation Roster',
        3: 'Step 3: Delegation Payment'
      };
      sendAbandonedDraftLead('Delegation Registration', name, email, phone, stepMap[stepNum] || `Step ${stepNum}`);
    } catch(e) {}
  }

  document.addEventListener('submit', async function (e) {
    if (!e.target || e.target.id !== 'delRegForm') return;
    e.preventDefault();
    const formEl = e.target;
    const btn = formEl.querySelector('button[type="submit"]');
    const closeBtn = document.getElementById('closeDelModal');
    const backBtns = formEl.querySelectorAll('.btn-back');

    if (!validateForm(formEl)) return;
    // Submission Hardening
    btn.disabled = true;
    btn.innerHTML = 'Submitting...';
    if (closeBtn) closeBtn.style.pointerEvents = 'none';
    backBtns.forEach(b => b.disabled = true);
    showSpinner();

    try {
      // Get reCAPTCHA v3 token
      const token = await getRecaptchaToken('delegation_application');

      const size = parseInt(document.getElementById("delSize").value);
      const delegates = [];
      for (let i = 1; i <= size; i++) {
        delegates.push({
          name: e.target[`del_name_${i}`].value,
          phone: e.target[`del_phone_${i}`].value,
          email: e.target[`del_email_${i}`].value,
          pref: e.target[`del_pref_${i}`].value,
          country: e.target[`del_country_${i}`].value
        });
      }

      // Get file data (direct Storage upload + compressed JPEG fallback so never 413)
      showSpinner('Uploading Delegation Proof...', 'Securing your institutional roster & payment proof');
      const fileInput = document.getElementById("delDriveLink");
      let screenshotUrl = fileInput?.dataset?.uploadedUrl || "";
      let fileBase64 = "";
      let fileName = "";
      if (fileInput && fileInput.files && fileInput.files.length > 0) {
        const file = fileInput.files[0];
        fileName = file.name;
        if (!screenshotUrl && typeof window.uploadFileToSupabase === 'function') {
          try {
            screenshotUrl = await window.uploadFileToSupabase(file, 'delegation-payments', 'INST_PAY');
            if (screenshotUrl && fileInput) fileInput.dataset.uploadedUrl = screenshotUrl;
          } catch (_) {}
        }
        if (!screenshotUrl) {
          fileBase64 = await compressImageFileToDataUrl(file);
        }
      }

      const data = {
        action: 'SUBMIT_DELEGATION',
        type: 'DELEGATION_APPLICATION',
        screenshotName: fileName,
        recaptcha_token: token,
        instName: document.getElementById("delInstName").value,
        adviserName: document.getElementById("delAdviserName").value,
        adviserPhone: document.getElementById("delAdviserPhone").value,
        adviserEmail: document.getElementById("delAdviserEmail").value,
        size: size,
        delegates: delegates,
        txnID: document.getElementById("delTxnID")?.value || "QUOTE-REQUESTED",
        utr: document.getElementById("delUTR")?.value || "QUOTE-REQUESTED",
        referral: document.getElementById("delReferral")?.value || "",
        payment_screenshot_link: screenshotUrl || fileBase64,
        totalAmount: `Custom Quote (${size} Delegates)`
      };

      showSpinner('Saving Delegation...', 'Submitting institutional contingent to Secretariat');
      const delController = new AbortController();
      const delTimeout = setTimeout(() => delController.abort(), 35000);
      let apiRes;
      try {
        apiRes = await fetch('/api/admin/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
          signal: delController.signal,
        });
      } finally {
        clearTimeout(delTimeout);
      }
      if (apiRes.status === 413) {
        throw new Error('[ERR-INST-413] Uploaded proof is too large. Please upload a smaller screenshot.');
      }
      const apiJson = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok || apiJson.status === 'error') {
        throw new Error(`[ERR-INST-${apiRes.status || 500}] ${apiJson.message || 'Failed to save delegation application. Please try again.'}`);
      }
      if (typeof window !== 'undefined') {
        localStorage.setItem('resolve_user_registered', 'true');
        localStorage.setItem('resolve_user_email', data.adviserEmail);
        localStorage.setItem('resolve_user_name', data.adviserName);
      }
      const delTicketId = apiJson.delegationId || apiJson.id || `RM-INST-${Math.floor(1000 + Math.random() * 9000)}`;
      clearDelFormData();
      formEl.reset();
      nextDelStep(1);
      updateDelPrice();
      updateDelegateFields();
      closeDelRegistration();
      if (typeof window.showPaymentReceiptModal === 'function') {
        window.showPaymentReceiptModal({
          ticketId: delTicketId,
          amount: data.totalAmount,
          date: new Date(),
          cardHolder: `${data.instName} (${size} Delegates)`,
          utrNumber: data.txnID,
          passCategory: "Official Contingent",
          barcodeValue: delTicketId,
          onContinue: () => { window.location.href = '/dashboard'; }
        });
      } else {
        showCustomAlert('Delegation registered successfully! All ' + size + ' delegates added. Redirecting to your dashboard...', 'success', 5000);
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1500);
      }
    } catch (err) {
      showCustomAlert("Submission Error: " + (err && err.message ? err.message : String(err)), 'error', 7000);
    } finally {
      btn.disabled = false;
      btn.innerHTML = 'Submit Delegation';
      if (closeBtn) closeBtn.style.pointerEvents = 'all';
      backBtns.forEach(b => b.disabled = false);
      hideSpinner();
    }
  });

  // Handle outside click for Delegation Modal
  // (Main listener at line 4719-4735 handles all modals centralizing here)

  // OC MODAL LOGIC
  const ocModal = document.getElementById('ocModal');
  const openOcBtn = document.getElementById('openOcModal');
  const closeOcBtn = document.getElementById('closeOcModal');
  const ocRegForm = document.getElementById('ocRegForm');

  // AUTO-SAVE OC form fields to localStorage
  const OC_STORAGE_KEY = 'resolveMunOcRegForm';
  const ocFormFieldIds = [
    'ocName', 'ocDob', 'ocGrade', 'ocPhone', 'ocEmail', 'ocInst', 'ocAddress', 'ocInsta',
    'ocMunCount', 'ocWhy', 'ocAttributes', 'ocFeeTier', 'ocTxnID', 'ocUTR', 'ocReferral', 'ocAdditionalInfo'
  ];

  function saveOcFormData() {
    const saved = {};
    ocFormFieldIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) saved[id] = el.value;
    });
    const activeStep = document.querySelector('#ocModal .form-step.active');
    if (activeStep && activeStep.id) {
      saved._activeStep = parseInt(activeStep.id.replace('ocStep', ''), 10) || 1;
    }
    localStorage.setItem(OC_STORAGE_KEY, JSON.stringify(saved));
  }

  function restoreOcFormData() {
    const raw = localStorage.getItem(OC_STORAGE_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw);
      ocFormFieldIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && saved[id]) {
          el.value = saved[id];
          if (id === 'ocDob') {
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
          if (id === 'ocFeeTier' && typeof window.updateOcFeeTierUI === 'function') {
            window.updateOcFeeTierUI(saved[id]);
          }
        }
      });
      if (saved._activeStep && saved._activeStep >= 1 && saved._activeStep <= 2) {
        document.querySelectorAll('#ocModal .form-step').forEach(s => s.classList.remove('active'));
        const target = document.getElementById('ocStep' + saved._activeStep);
        if (target) target.classList.add('active');
      }
    } catch (_) { }
  }

  function clearOcFormData() {
    localStorage.removeItem(OC_STORAGE_KEY);
  }

  // Listen for OC form changes to save
  ocFormFieldIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', saveOcFormData);
      el.addEventListener('change', saveOcFormData);
    }
  });

  // Restore on load
  document.addEventListener('DOMContentLoaded', restoreOcFormData);

  function openOcRegistration() {
    if (typeof window.__resolveIsAuthenticated !== 'function' || !window.__resolveIsAuthenticated()) {
      requireAuthGate('oc');
      return;
    }
    restoreOcFormData();
    const ocModal = document.getElementById('ocModal');
    if (ocModal) {
      ocModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  if (openOcBtn && ocModal) {
    openOcBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openOcRegistration();
    });
  }

  function closeOcRegistration() {
    saveOcFormData();
    const liveOc = document.getElementById('ocModal');
    if (liveOc) liveOc.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (closeOcBtn) {
    closeOcBtn.addEventListener('click', closeOcRegistration);
  }

  function updateOcFeeTierUI(tierVal) {
    const sel = document.getElementById('ocFeeTier');
    let amount = 1500;
    if (sel) {
      const opt = sel.options[sel.selectedIndex];
      amount = parseInt(opt ? opt.getAttribute('data-amount') : '1500', 10);
    }
    const card = document.getElementById('ocPaymentCardWrapper');
    const uTrGroup = document.getElementById('ocUtrGroup');
    const ssGroup = document.getElementById('ocScreenshotGroup');
    if (amount === 0) {
      if (card) card.style.display = 'none';
      if (uTrGroup) uTrGroup.style.display = 'none';
      if (ssGroup) ssGroup.style.display = 'none';
    } else {
      if (card) card.style.display = 'block';
      if (uTrGroup) uTrGroup.style.display = 'block';
      if (ssGroup) ssGroup.style.display = 'block';
      generateDynamicQR(String(amount), 'ocPaymentQRImage', 'ocUpiID');
    }
  }

  function nextOcStep(stepNum) {
    const currentStep = document.querySelector('#ocModal .form-step.active');
    if (!currentStep) return;
    const currentStepNum = parseInt(currentStep.id.replace('ocStep', ''), 10) || 1;

    if (stepNum > currentStepNum) {
      const inputs = currentStep.querySelectorAll('input[required], select[required], textarea[required]');
      let isValid = true;
      let firstInvalid = null;
      inputs.forEach(input => {
        const isDobField = input.id === 'ocDob';
        if (!input.value.trim()) {
          showError(input, "This field is required.");
          isValid = false;
          if (!firstInvalid) firstInvalid = isDobField ? (document.getElementById('ocDobMount') || input) : input;
        } else if (isDobField && Number(String(input.value).split('-')[0]) > 2016) {
          showError(input, "Please select your actual birth year in Date of Birth.");
          isValid = false;
          if (!firstInvalid) firstInvalid = document.getElementById('ocDobMount') || input;
        } else if (input.id === 'ocPhone' && !/^[6-9][0-9]{9}$/.test(normalizeTenDigitPhone(input.value))) {
          showError(input, "Enter a valid 10-digit Indian mobile number.");
          isValid = false;
          if (!firstInvalid) firstInvalid = input;
        } else {
          clearError(input);
        }
      });
      if (!isValid) {
        if (firstInvalid && firstInvalid.scrollIntoView) {
          firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        showCustomAlert("Please complete all highlighted required fields.", "warning", 5000);
        return;
      }
    }

    if (stepNum === 2) {
      updateOcFeeTierUI();
    }

    document.querySelectorAll('#ocModal .form-step').forEach(step => step.classList.remove('active'));
    const targetStep = document.getElementById('ocStep' + stepNum);
    if (targetStep) targetStep.classList.add('active');

    const ocSub = document.querySelector('#ocModal .modal-subtitle');
    if (ocSub) {
      const stepMap = {
        1: 'Step 1 of 2 · Applicant Profile',
        2: 'Step 2 of 2 · Department & Payment'
      };
      ocSub.textContent = stepMap[stepNum] || `Step ${stepNum} of 2`;
    }
    const ocContent = document.querySelector('#ocModal .modal-content');
    if (ocContent) ocContent.scrollTop = 0;

    const progressSteps = document.querySelectorAll('#ocModal .progress-step');
    progressSteps.forEach((step, idx) => {
      if (idx < stepNum) {
        step.classList.add('active');
      } else {
        step.classList.remove('active');
      }
    });

    saveOcFormData();

    // Telemetry & Abandoned Lead Capture with accurate step
    try {
      const name = document.getElementById('ocName')?.value || '';
      const email = document.getElementById('ocEmail')?.value || '';
      const phone = document.getElementById('ocPhone')?.value || '';
      const stepMap = {
        1: 'Step 1: Applicant Profile',
        2: 'Step 2: Department Selection',
        3: 'Step 3: Statement & Payment'
      };
      sendAbandonedDraftLead('OC Application', name, email, phone, stepMap[stepNum] || `Step ${stepNum}`);
    } catch(e) {}
  }

  function copyOcUPI() {
    const upiID = document.getElementById('ocUpiID')?.innerText;
    if (!upiID) return;
    navigator.clipboard.writeText(upiID).then(() => {
      const btn = document.querySelector('#ocModal .copy-btn');
      if (!btn) return;
      const original = btn.innerHTML;
      btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      setTimeout(() => btn.innerHTML = original, 2000);
    });
  }

  document.addEventListener('submit', async function (e) {
    if (!e.target || e.target.id !== 'ocRegForm') return;
    e.preventDefault();
    if (typeof window.handleOcSubmit === 'function') return;
    const formEl = e.target;
    const btn = formEl.querySelector('button[type="submit"]');
    const closeBtn = document.getElementById('closeOcModal');
    const backBtns = formEl.querySelectorAll('.btn-back');

    if (!validateForm(formEl)) return;
    // Submission Hardening
    btn.disabled = true;
    btn.innerHTML = 'Submitting...';
    if (closeBtn) closeBtn.style.pointerEvents = 'none';
    backBtns.forEach(b => b.disabled = true);
    showSpinner();

    try {
      // Get reCAPTCHA v3 token
      const token = await getRecaptchaToken('oc_application');

      // Get file data
      const fileInput = document.getElementById("ocDriveLink");
      let fileBase64 = "";
      let fileName = "";
      if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        fileBase64 = await fileToBase64(file);
        fileName = file.name;
      }

      const data = {
        action: 'SUBMIT_OC',
        type: 'OC_APPLICATION',
        cvBase64: fileBase64,
        cvName: fileName,
        recaptcha_token: token,
        name: document.getElementById("ocName")?.value || "",
        fullName: document.getElementById("ocName")?.value || "",
        grade: document.getElementById("ocGrade")?.value || "",
        phone: document.getElementById("ocPhone")?.value || "",
        email: document.getElementById("ocEmail")?.value || "",
        dob: document.getElementById("ocDob")?.value || "",
        institute: document.getElementById("ocInst")?.value || "",
        address: document.getElementById("ocAddress")?.value || "",
        instagram: document.getElementById("ocInsta")?.value || "",
        munCount: document.getElementById("ocMunCount")?.value || "",
        why: document.getElementById("ocWhy")?.value || "",
        attributes: document.getElementById("ocAttributes")?.value || "",
        additional_info: document.getElementById("ocAdditionalInfo")?.value || "",
        feeTier: document.getElementById("ocFeeTier")?.value || "",
        payment_tier: document.getElementById("ocFeeTier")?.value || "",
        referral: document.getElementById("ocReferral")?.value || "",
        payment_utr: document.getElementById("ocTxnID")?.value || document.getElementById("ocUTR")?.value || "",
        payment_screenshot_link: fileBase64,
        paymentScreenshotBase64: fileBase64,
        screenshotBase64: fileBase64,
        screenshotName: fileName,
      };

      // Always persist directly to Next.js /api/admin -> Supabase `oc_applications` + Resend email
      const apiRes = await fetch("/api/admin/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const apiJson = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok || apiJson.status === "error") {
        throw new Error(apiJson.message || "Failed to save OC application. Please try again.");
      }

      showCustomAlert('Application submitted successfully! We will review your application soon.', 'success', 6000);
      formEl.reset();
      clearOcFormData();
      closeOcRegistration();
    } catch (err) {
      showCustomAlert("Submission Error: " + (err && err.message ? err.message : String(err)), 'error', 7000);
    } finally {
      btn.disabled = false;
      btn.innerHTML = 'Submit Application';
      if (closeBtn) closeBtn.style.pointerEvents = 'all';
      backBtns.forEach(b => b.disabled = false);
      hideSpinner();
    }
  });

  // Handle outside click for OC Modal
  window.addEventListener('click', (e) => {
    const liveOc = document.getElementById('ocModal');
    if (liveOc && e.target === liveOc) closeOcRegistration();
  });

  // NAV SCROLL
  const navbar = document.getElementById('navbar');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');

  if (mobileMenuBtn && navLinks) mobileMenuBtn.addEventListener('click', () => {
    mobileMenuBtn.classList.toggle('active');
    navLinks.classList.toggle('mobile-active');
    // Lock background scroll
    document.body.style.overflow = navLinks.classList.contains('mobile-active') ? 'hidden' : '';
  });

  // Close menu when a link is clicked
  if (navLinks) {
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        if (mobileMenuBtn) mobileMenuBtn.classList.remove('active');
        navLinks.classList.remove('mobile-active');
        // Unlock background scroll
        document.body.style.overflow = '';
      });
    });
  }

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 60);

      // Active Navigation Highlighting
      const sections = ['hero', 'about', 'letter', 'committees', 'venue', 'secretariat'];
      let current = '';

      const pageYOffset = window.pageYOffset;

      sections.forEach(s => {
        const section = document.getElementById(s);
        if (section) {
          const sectionTop = section.offsetTop;
          if (pageYOffset >= sectionTop - 250) {
            current = s;
          }
        }
      });

      document.querySelectorAll('.nav-links a').forEach(link => {
        link.classList.remove('active');
        const hrefAttr = link.getAttribute('href') || '';
        const href = hrefAttr.startsWith('#') ? hrefAttr.substring(1) : hrefAttr;
        if (href === current) {
          link.classList.add('active');
        }
      });
    });
  }, { passive: true });

  // SCROLL REVEAL
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  });
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

    // Countdown managed authoritatively by app/page.jsx (Nov 27-29, 2026)

  // PARTICLES
  const canvas = document.getElementById('particles');
  const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  let W = 0, H = 0, particles = [];
  let mx = -1000;
  let my = -1000;
  if (canvas && typeof window !== 'undefined') {
    window.addEventListener('mousemove', (e) => {
      mx = e.clientX;
      my = e.clientY;
    }, { passive: true });
  }

  // Adaptive performance profile: 'high' | 'medium' | 'low'
  const PERFORMANCE_PROFILE = (function detectPerformanceProfile() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low';
      const deviceMemory = navigator.deviceMemory || 4; // GB
      const threads = navigator.hardwareConcurrency || 4;
      const isMobile = /Mobi|Android/i.test(navigator.userAgent);
      // Simple heuristic
      if (!isMobile && (deviceMemory >= 8 || threads >= 8)) return 'high';
      if ((deviceMemory >= 4 && threads >= 4) && !isMobile) return 'medium';
      if (isMobile && deviceMemory >= 4 && threads >= 4) return 'medium';
      return 'low';
    } catch (e) { return 'medium'; }
  })();

  class Particle {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * W;
      this.y = Math.random() * H;
      this.size = Math.random() * 1.5 + 0.5;
      this.baseX = this.x;
      this.baseY = this.y;
      this.density = (Math.random() * 30) + 1;
      this.vx = (Math.random() - 0.5) * 0.3;
      this.vy = (Math.random() - 0.5) * 0.3;
      this.opacity = Math.random() * 0.5 + 0.1;
    }
    update() {
      // Gentle drift
      this.x += this.vx;
      this.y += this.vy;

      // Wrap around screen
      if (this.x < 0) this.x = W;
      if (this.x > W) this.x = 0;
      if (this.y < 0) this.y = H;
      if (this.y > H) this.y = 0;

      // Mouse interaction
      let dx = mx - this.x;
      let dy = my - this.y;
      let distance = Math.sqrt(dx * dx + dy * dy);
      let forceDirectionX = dx / distance;
      let forceDirectionY = dy / distance;
      let maxDistance = 150;
      let force = (maxDistance - distance) / maxDistance;

      if (distance < maxDistance) {
        this.x -= forceDirectionX * force * 3;
        this.y -= forceDirectionY * force * 3;
      }
    }
    draw() {
      ctx.fillStyle = `rgba(51, 14, 92, ${this.opacity})`;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    W = Math.floor(window.innerWidth);
    H = Math.floor(window.innerHeight);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
  }

  function initParticles() {
    particles = [];
    // Lower particle count on mobile for performance
    // Slightly increase density divisor to reduce particle count for smoother FPS
    let particleDensity = (window.innerWidth < 768) ? 36000 : 18000;
    let numberOfParticles = (W * H) / particleDensity;
    for (let i = 0; i < numberOfParticles; i++) {
      particles.push(new Particle());
    }
  }

  // Intersection Observer for Background Particles
  const canvasObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.target.id === 'particles') {
        entry.target.dataset.visible = entry.isIntersecting;
      }
    });
  }, { threshold: 0.1 });

  if (canvas && typeof canvasObserver !== 'undefined' && canvasObserver.observe) {
    canvas.dataset.visible = 'true';
    canvasObserver.observe(canvas);
    window.addEventListener('resize', resize);
  }

  // Don't start drawing immediately; choose best renderer for device
  function initAdaptiveParticles() {
    if (!canvas || !ctx) return;
    // High-performance canvas particle system
    resize();
    requestAnimationFrame(function drawParticles() {
      if ((canvas && canvas.dataset.visible === 'false') || document.body.style.overflow === 'hidden') {
        setTimeout(() => requestAnimationFrame(drawParticles), 600);
        return;
      }
      if (ctx) {
        ctx.clearRect(0, 0, W, H);
        for (let i = 0; i < particles.length; i++) {
          particles[i].update();
          particles[i].draw();
        }
      }
      requestAnimationFrame(drawParticles);
    });
  }

  function initWebGLParticles() {
    const glCanvas = canvas;
    if (!glCanvas) return;
    let gl = null;
    try {
      gl = glCanvas.getContext('webgl2', { antialias: false });
    } catch (_) {}
    if (!gl) return;

    // Resize for DPR
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const w = Math.floor(window.innerWidth), h = Math.floor(window.innerHeight);
    glCanvas.width = w * dpr; glCanvas.height = h * dpr;
    glCanvas.style.width = w + 'px'; glCanvas.style.height = h + 'px';
    gl.viewport(0, 0, glCanvas.width, glCanvas.height);

    // Shaders: simple point render with circular point in fragment
    const vs = `#version 300 es
    in vec2 a_pos; in float a_size; in float a_op;
    uniform vec2 u_resolution;
    out float v_op;
    void main(){
      vec2 zeroToOne = a_pos / u_resolution;
      vec2 clipSpace = zeroToOne * 2.0 - 1.0;
      gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
      gl_PointSize = a_size;
      v_op = a_op;
    }`;

    const fs = `#version 300 es
    precision mediump float;
    in float v_op; out vec4 outColor;
    void main(){
      vec2 c = gl_PointCoord - 0.5;
      float r = dot(c,c);
      float alpha = smoothstep(0.25, 0.24, r) * v_op;
      outColor = vec4(0.376, 0.647, 0.98, alpha);
    }`;

    function compile(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    const prog = gl.createProgram(); gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));

    const maxParticles = Math.max(200, Math.floor((w * h) / 12000));
    const posBuffer = gl.createBuffer();
    const sizeBuffer = gl.createBuffer();
    const opBuffer = gl.createBuffer();

    const a_pos = gl.getAttribLocation(prog, 'a_pos');
    const a_size = gl.getAttribLocation(prog, 'a_size');
    const a_op = gl.getAttribLocation(prog, 'a_op');
    const u_resolution = gl.getUniformLocation(prog, 'u_resolution');

    // Create particle state on CPU
    const P = new Float32Array(maxParticles * 2);
    const S = new Float32Array(maxParticles);
    const O = new Float32Array(maxParticles);
    const VX = new Float32Array(maxParticles);
    const VY = new Float32Array(maxParticles);
    for (let i = 0; i < maxParticles; i++) { P[i * 2] = Math.random() * w; P[i * 2 + 1] = Math.random() * h; S[i] = Math.random() * 2 + 1; O[i] = Math.random() * 0.6 + 0.2; VX[i] = (Math.random() - 0.5) * 0.6; VY[i] = (Math.random() - 0.5) * 0.6; }

    gl.useProgram(prog);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    function updateAndDraw() {
      // Update CPU-side quickly
      for (let i = 0; i < maxParticles; i++) {
        let x = P[i * 2] + VX[i]; let y = P[i * 2 + 1] + VY[i];
        if (x < 0) x += w; if (x > w) x -= w; if (y < 0) y += h; if (y > h) y -= h;
        P[i * 2] = x; P[i * 2 + 1] = y;
      }

      // Upload buffers
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer); gl.bufferData(gl.ARRAY_BUFFER, P, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(a_pos); gl.vertexAttribPointer(a_pos, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, sizeBuffer); gl.bufferData(gl.ARRAY_BUFFER, S, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(a_size); gl.vertexAttribPointer(a_size, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, opBuffer); gl.bufferData(gl.ARRAY_BUFFER, O, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(a_op); gl.vertexAttribPointer(a_op, 1, gl.FLOAT, false, 0, 0);

      gl.uniform2f(u_resolution, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, maxParticles);
      requestAnimationFrame(updateAndDraw);
    }

    requestAnimationFrame(updateAndDraw);
  }

  // Start the adaptive particle system if canvas is present
  if (canvas && ctx) {
    initAdaptiveParticles();
  }

  // EB MODAL LOGIC
  const ebModal = document.getElementById('ebModal');
  const ebRegForm = document.getElementById('ebRegForm');

  // AUTO-SAVE EB form fields to localStorage
  const EB_STORAGE_KEY = 'resolveMunEbRegForm';
  const ebFormFieldIds = [
    'ebName', 'ebPhone', 'ebEmail', 'ebDob', 'ebReferral', 'ebInst', 'ebRole', 'ebMunCount',
    'ebExp', 'ebWhy', 'ebPref1', 'ebPref2'
  ];

  function saveEbFormData() {
    const saved = {};
    ebFormFieldIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) saved[id] = el.value;
    });
    const activeStep = document.querySelector('#ebModal .form-step.active');
    if (activeStep && activeStep.id) {
      saved._activeStep = parseInt(activeStep.id.replace('ebStep', ''), 10) || 1;
    }
    localStorage.setItem(EB_STORAGE_KEY, JSON.stringify(saved));
  }

  function restoreEbFormData() {
    const raw = localStorage.getItem(EB_STORAGE_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw);
      ebFormFieldIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && saved[id]) {
          el.value = saved[id];
          if (id === 'ebDob') {
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
      if (saved._activeStep && saved._activeStep >= 1 && saved._activeStep <= 3) {
        document.querySelectorAll('#ebModal .form-step').forEach(s => s.classList.remove('active'));
        const target = document.getElementById('ebStep' + saved._activeStep);
        if (target) target.classList.add('active');
      }
    } catch (_) { }
  }

  function clearEbFormData() {
    localStorage.removeItem(EB_STORAGE_KEY);
  }

  // Listen for EB form changes to save
  ebFormFieldIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', saveEbFormData);
      el.addEventListener('change', saveEbFormData);
    }
  });

  // Restore on load
  document.addEventListener('DOMContentLoaded', restoreEbFormData);

  function openEbRegistration() {
    if (typeof window.__resolveIsAuthenticated !== 'function' || !window.__resolveIsAuthenticated()) {
      requireAuthGate('eb');
      return;
    }
    restoreEbFormData();
    const liveEb = document.getElementById('ebModal');
    if (liveEb) {
      liveEb.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeEbRegistration() {
    saveEbFormData();
    const liveEb = document.getElementById('ebModal');
    if (liveEb) {
      liveEb.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  const closeEbBtn = document.getElementById('closeEbModal');
  if (closeEbBtn) {
    closeEbBtn.addEventListener('click', closeEbRegistration);
  }

  function nextEbStep(stepNum) {
    const currentStep = document.querySelector('#ebModal .form-step.active');
    const currentStepNum = parseInt(currentStep.id.replace('ebStep', ''));

    if (stepNum > currentStepNum) {
      const inputs = currentStep.querySelectorAll('input[required], select[required], textarea[required]');
      let isValid = true;
      inputs.forEach(input => {
        if (!input.value.trim()) {
          input.style.borderBottomColor = '#ff4444';
          isValid = false;
        } else {
          input.style.borderBottomColor = '';
        }
      });
      if (!isValid) return;
    }

    document.querySelectorAll('#ebModal .form-step').forEach(step => step.classList.remove('active'));
    const targetStep = document.getElementById('ebStep' + stepNum);
    if (targetStep) targetStep.classList.add('active');
  }

  document.addEventListener('submit', async function (e) {
    if (!e.target || e.target.id !== 'ebRegForm') return;
    e.preventDefault();
    if (typeof window.handleEbSubmit === 'function') return;
    const formEl = e.target;
    const btn = formEl.querySelector('button[type="submit"]');
    const closeBtn = document.getElementById('closeEbModal');
    const backBtns = formEl.querySelectorAll('.btn-back');

    if (!validateForm(formEl)) return;
    // Submission Hardening
    btn.disabled = true;
    btn.innerHTML = 'Submitting Application...';
    if (closeBtn) closeBtn.style.pointerEvents = 'none';
    backBtns.forEach(b => b.disabled = true);
    showSpinner();

    try {
      const token = await getRecaptchaToken('eb_application');

      // Get file data
      const fileInput = document.getElementById("ebCv");
      let fileBase64 = "";
      let fileName = "";
      if (fileInput && fileInput.files && fileInput.files.length > 0) {
        const file = fileInput.files[0];
        fileBase64 = await fileToBase64(file);
        fileName = file.name;
      }

      const data = {
        action: 'SUBMIT_EB',
        type: 'EB_APPLICATION',
        cvBase64: fileBase64,
        cv_base64: fileBase64,
        cvName: fileName,
        recaptcha_token: token,
        name: document.getElementById("ebName") ? document.getElementById("ebName").value : "",
        phone: document.getElementById("ebPhone") ? document.getElementById("ebPhone").value : "",
        email: document.getElementById("ebEmail") ? document.getElementById("ebEmail").value : "",
        institute: document.getElementById("ebInst") ? document.getElementById("ebInst").value : "",
        position: document.getElementById("ebRole") ? document.getElementById("ebRole").value : "",
        experience: document.getElementById("ebExp") ? document.getElementById("ebExp").value : "",
        why: document.getElementById("ebWhy") ? document.getElementById("ebWhy").value : "",
        committees: (document.getElementById("ebPref1") ? document.getElementById("ebPref1").value : "") + " & " + (document.getElementById("ebPref2") ? document.getElementById("ebPref2").value : ""),
        cv_file: fileBase64,
        dob: document.getElementById("ebDob") ? document.getElementById("ebDob").value : "",
        referral: document.getElementById("ebReferral") ? document.getElementById("ebReferral").value : "",
        munCount: document.getElementById("ebMunCount") ? document.getElementById("ebMunCount").value : ""
      };

      const apiRes = await fetch('/api/admin/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const apiJson = await apiRes.json().catch(() => ({}));
      if (!apiRes.ok || apiJson.status === 'error') {
        throw new Error(apiJson.message || 'Failed to save Executive Board application. Please try again.');
      }
      const ebTicketId = apiJson.appId || `RM-EB-${Math.floor(1000 + Math.random() * 9000)}`;
      clearEbFormData();
      formEl.reset();
      nextEbStep(1);
      closeEbRegistration();
      if (typeof window.showPaymentReceiptModal === 'function') {
        window.showPaymentReceiptModal({
          ticketId: ebTicketId,
          amount: 0,
          date: new Date(),
          cardHolder: data.name,
          utrNumber: "EB-APPLICATION",
          passCategory: `EB (${data.position || 'Chair'})`,
          barcodeValue: ebTicketId,
          onContinue: () => { window.location.href = '/dashboard'; }
        });
      } else {
        showCustomAlert('Application submitted successfully! We will review your profile and contact you soon.', 'success', 6000);
      }
    } catch (err) {
      showCustomAlert("Submission Error: " + (err && err.message ? err.message : String(err)), 'error', 7000);
    } finally {
      btn.disabled = false;
      btn.innerHTML = 'Submit EB Application';
      if (closeBtn) closeBtn.style.pointerEvents = 'all';
      backBtns.forEach(b => b.disabled = false);
      hideSpinner();
    }
  });

  // Handle outside click for EB / Socials Modal
  window.addEventListener('click', (e) => {
    const liveEb = document.getElementById('ebModal');
    if (liveEb && e.target === liveEb) closeEbRegistration();
    const socialsModal = document.getElementById('socialsModal');
    if (socialsModal && e.target === socialsModal) closeSocialsRegistration();
  });

  // --- SOCIALS PASS REGISTRATION LOGIC ---
  const SOCIALS_STORAGE_KEY = 'resolve_socials_reg_draft_v1';
  const socialsFieldIds = [
    'socialsName', 'socialsPhone', 'socialsEmail', 'socialsInst',
    'socialsGrade', 'socialsDob', 'socialsReferral', 'socialsTxnID'
  ];

  function saveSocialsFormData() {
    const saved = {};
    socialsFieldIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) saved[id] = el.value;
    });
    localStorage.setItem(SOCIALS_STORAGE_KEY, JSON.stringify(saved));
  }

  function restoreSocialsFormData() {
    const raw = localStorage.getItem(SOCIALS_STORAGE_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw);
      socialsFieldIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && saved[id]) {
          el.value = saved[id];
          if (id === 'socialsDob') {
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
    } catch (_) {}
  }

  function clearSocialsFormData() {
    localStorage.removeItem(SOCIALS_STORAGE_KEY);
  }

  function nextSocialsStep(step) {
    const s1 = document.getElementById('socialsStep1');
    const s2 = document.getElementById('socialsStep2');
    if (!s1 || !s2) return;
    if (step === 2) {
      const requiredInputs = s1.querySelectorAll('[required]');
      let valid = true;
      requiredInputs.forEach(inp => {
        if (!inp.value || !inp.value.trim()) {
          valid = false;
          inp.style.borderColor = '#ef4444';
        } else {
          inp.style.borderColor = '';
        }
      });
      if (!valid) {
        if (typeof showCustomAlert === 'function') {
          showCustomAlert('Please fill in all required fields before proceeding to payment.', 'error');
        }
        return;
      }
      if (s1) s1.classList.remove('active');
      if (s2) s2.classList.add('active');
    } else {
      if (s2) s2.classList.remove('active');
      if (s1) s1.classList.add('active');
    }
  }

  // Hook input/change listeners for socials persistence
  socialsFieldIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', saveSocialsFormData);
      el.addEventListener('change', saveSocialsFormData);
    }
  });

  const socialsRegForm = document.getElementById('socialsRegForm');
  if (socialsRegForm && typeof window.handleSocialsSubmit !== 'function') {
    socialsRegForm.addEventListener('submit', async function (e) {
      if (typeof window.handleSocialsSubmit === 'function') return;
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      const closeBtn = document.getElementById('closeSocialsModal');
      const backBtns = e.target.querySelectorAll('.btn-back');

      if (!validateForm(e.target)) return;
      btn.disabled = true;
      btn.innerHTML = 'Submitting Pass...';
      if (closeBtn) closeBtn.style.pointerEvents = 'none';
      backBtns.forEach(b => b.disabled = true);
      showSpinner();

      try {
        const token = await getRecaptchaToken('socials_registration');
        const fileInput = document.getElementById('socialsDriveLink');
        let fileBase64 = "";
        let fileName = "";
        if (fileInput && fileInput.files && fileInput.files.length > 0) {
          const file = fileInput.files[0];
          fileBase64 = await fileToBase64(file);
          fileName = file.name;
        }

        const data = {
          action: 'SUBMIT_SOCIALS',
          type: 'SOCIALS_REGISTRATION',
          screenshotBase64: fileBase64,
          payment_screenshot_link: fileBase64,
          paymentScreenshotBase64: fileBase64,
          screenshotName: fileName,
          recaptcha_token: token,
          name: document.getElementById('socialsName') ? document.getElementById('socialsName').value : '',
          phone: document.getElementById('socialsPhone') ? document.getElementById('socialsPhone').value : '',
          email: document.getElementById('socialsEmail') ? document.getElementById('socialsEmail').value : '',
          institution: document.getElementById('socialsInst') ? document.getElementById('socialsInst').value : '',
          grade: document.getElementById('socialsGrade') ? document.getElementById('socialsGrade').value : '',
          dob: document.getElementById('socialsDob') ? document.getElementById('socialsDob').value : '',
          emergency_name: document.getElementById('socialsParentName') ? document.getElementById('socialsParentName').value.trim() : '',
          emergency_phone: document.getElementById('socialsParentPhone') ? document.getElementById('socialsParentPhone').value.trim() : '',
          transport: document.getElementById('socialsGroupTransport') ? document.getElementById('socialsGroupTransport').value : 'Individual (Self Commute)',
          referral: document.getElementById('socialsReferral') ? document.getElementById('socialsReferral').value : '',
          transaction_id: document.getElementById('socialsTxnID') ? document.getElementById('socialsTxnID').value : '',
          screenshot_file: fileBase64,
          screenshot_filename: fileName,
          amount: Number(window.__siteSettings?.socialsFee || 499)
        };

        const apiRes = await fetch('/api/admin/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const apiJson = await apiRes.json().catch(() => ({}));
        if (!apiRes.ok || apiJson.status === 'error') {
          throw new Error(apiJson.message || 'Failed to save Socials Pass registration. Please try again.');
        }

        const socialsTicketId = apiJson.regId || `RM-SOC-${Math.floor(1000 + Math.random() * 9000)}`;
        clearSocialsFormData();
        e.target.reset();
        nextSocialsStep(1);
        closeSocialsRegistration();

        if (typeof window.showPaymentReceiptModal === 'function') {
          window.showPaymentReceiptModal({
            ticketId: socialsTicketId,
            amount: data.amount,
            date: new Date(),
            cardHolder: data.name,
            utrNumber: data.transaction_id,
            passCategory: "Socials Night Pass",
            barcodeValue: socialsTicketId,
            onContinue: () => { window.location.href = '/dashboard'; }
          });
        } else {
          showCustomAlert('Socials Pass registered successfully! Your ticket has been generated.', 'success', 6000);
        }
      } catch (err) {
        showCustomAlert("Submission Error: " + (err && err.message ? err.message : String(err)), 'error', 7000);
      } finally {
        btn.disabled = false;
        btn.innerHTML = 'Submit Socials Pass';
        if (closeBtn) closeBtn.style.pointerEvents = 'all';
        backBtns.forEach(b => b.disabled = false);
        hideSpinner();
      }
    });
  }

  // EXPERIENCE tabs
  const expItems = document.querySelectorAll('.exp-item');
  const expVisuals = document.querySelectorAll('.showcase-visual');
  let currentExpIdx = 0;
  let expAutoPlayTimer;

  const updateExp = (index) => {
    if (!expItems.length || !expItems[index]) return;
    
    // Update items
    expItems.forEach(i => i.classList.remove('active'));
    expItems[index].classList.add('active');

    // Update visuals
    const expId = expItems[index].getAttribute('data-exp');
    expVisuals.forEach(v => {
      v.classList.remove('active');
      if (v.id === `exp-vis-${expId}`) {
        v.classList.add('active');
      }
    });
    
    currentExpIdx = index;
  };

  const startAutoPlay = () => {
    if (!expItems.length) return;
    stopAutoPlay();
    expAutoPlayTimer = setInterval(() => {
      let nextIdx = (currentExpIdx + 1) % expItems.length;
      updateExp(nextIdx);
    }, 2000);
  };

  const stopAutoPlay = () => {
    if (expAutoPlayTimer) clearInterval(expAutoPlayTimer);
  };

  expItems.forEach((item, idx) => {
    item.addEventListener('mouseenter', () => {
      stopAutoPlay();
      updateExp(idx);
    });
    
    item.addEventListener('mouseleave', () => {
      startAutoPlay();
    });

    item.addEventListener('click', () => {
      stopAutoPlay();
      updateExp(idx);
    });
  });

  // Start the 2-second rotation initially
  startAutoPlay();

  // HERO META NUMBER SCROLL EFFECT
  const animateValue = (obj, start, end, duration) => {
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      obj.innerHTML = Math.floor(progress * (end - start) + start);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  };

  const observerOptions = {
    threshold: 0.5
  };

  const heroMetaObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const valueElements = entry.target.querySelectorAll('.value');
        valueElements.forEach(el => {
          const target = parseInt(el.getAttribute('data-target'));
          if (!isNaN(target)) {
            animateValue(el, 0, target, 2000);
          }
        });
        heroMetaObserver.unobserve(entry.target);
      }
    });
  }, observerOptions);

  const heroMeta = document.querySelector('.hero-meta');
  if (heroMeta) {
    heroMetaObserver.observe(heroMeta);
  }

  // SECRETARIAT INFINITE SCROLL & MOUSE DRAG & WHEEL SUPPORT
  const track = document.getElementById('secTrack');
  const container = document.querySelector('.sec-carousel-container');

  if (track && container) {
    // Clone the track content to ensure seamless loop
    const originalCards = Array.from(track.children);
    originalCards.forEach(card => {
      const clone = card.cloneNode(true);
      track.appendChild(clone);
    });

    let isDown = false;
    let startX;
    let scrollLeft = 0;
    let trackWidth = 0;
    let animationSpeed = 0.5;
    let currentX = 0;
    let isDragging = false;

    function updateTrackWidth() {
      trackWidth = track.scrollWidth / 2;
    }
    updateTrackWidth();
    window.addEventListener('resize', updateTrackWidth);

    track.classList.add('is-animating');

    function animate() {
      if (!isDown) {
        currentX -= animationSpeed;
        if (Math.abs(currentX) >= trackWidth) {
          currentX = 0;
        }
        track.style.transform = `translateX(${currentX}px)`;
      }
      requestAnimationFrame(animate);
    }
    
    track.classList.remove('is-animating');
    requestAnimationFrame(animate);

    container.addEventListener('mousedown', (e) => {
      isDown = true;
      isDragging = false;
      container.classList.add('active');
      startX = e.pageX - container.offsetLeft;
      scrollLeft = currentX;
    });

    container.addEventListener('mouseleave', () => {
      isDown = false;
      container.classList.remove('active');
    });

    container.addEventListener('mouseup', () => {
      isDown = false;
      container.classList.remove('active');
    });

    container.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      isDragging = true;
      e.preventDefault();
      const x = e.pageX - container.offsetLeft;
      const walk = (x - startX) * 1.2;
      currentX = scrollLeft + walk;

      if (currentX > 0) currentX -= trackWidth;
      if (currentX < -trackWidth) currentX += trackWidth;

      track.style.transform = `translateX(${currentX}px)`;
    });

    container.addEventListener('touchstart', (e) => {
      isDown = true;
      isDragging = false;
      container.classList.add('active');
      startX = e.touches[0].pageX - container.offsetLeft;
      scrollLeft = currentX;
    }, { passive: true });

    container.addEventListener('touchend', () => {
      isDown = false;
      container.classList.remove('active');
    });

    container.addEventListener('touchmove', (e) => {
      if (!isDown) return;
      isDragging = true;
      const x = e.touches[0].pageX - container.offsetLeft;
      const walk = (x - startX) * 1.5;
      currentX = scrollLeft + walk;

      if (currentX > 0) currentX -= trackWidth;
      if (currentX < -trackWidth) currentX += trackWidth;

      track.style.transform = `translateX(${currentX}px)`;
    }, { passive: true });

    container.addEventListener('wheel', (e) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      currentX -= delta * 0.5;
      if (currentX > 0) currentX -= trackWidth;
      if (currentX < -trackWidth) currentX += trackWidth;
      track.style.transform = `translateX(${currentX}px)`;
      e.preventDefault();
    }, { passive: false });

    container.addEventListener('click', (e) => {
      if (isDragging) e.preventDefault();
    });
  }

  // --- CINEMATIC EASTER EGG (The "Resolve" Event) ---
  let resolveKeyBuffer = "";
  
  window.addEventListener('keydown', (e) => {
    if (!e.key) return;
    const key = e.key.toLowerCase();
    if ("resolve".includes(key)) {
      const expected = "resolve"[resolveKeyBuffer.length];
      if (key === expected) {
        resolveKeyBuffer += key;
        if (resolveKeyBuffer === "resolve") {
          triggerCinematicResolve();
          resolveKeyBuffer = "";
        }
      } else {
        resolveKeyBuffer = (key === 'r') ? 'r' : "";
      }
    } else {
      resolveKeyBuffer = "";
    }
  });

  function triggerCinematicResolve() {
    const overlay = document.createElement('div');
    overlay.className = 'resolve-event-overlay';
    document.documentElement.appendChild(overlay);
    
    const bg = document.createElement('div');
    bg.className = 'resolve-event-bg';
    overlay.appendChild(bg);
    
    const text = document.createElement('div');
    text.className = 'resolve-event-text';
    text.textContent = 'RESOLVE';
    overlay.appendChild(text);
    
    for (let i = 0; i < 3; i++) {
      const line = document.createElement('div');
      line.className = 'resolve-event-line';
      line.style.position = 'absolute';
      line.style.top = '50%';
      line.style.left = '0';
      line.style.marginTop = `${(i - 1) * 15}px`;
      overlay.appendChild(line);
      line.animate([
        { transform: 'translateY(-25vh) scaleX(0.5)', opacity: 0 },
        { transform: 'translateY(0) scaleX(1)', opacity: 0.8, offset: 0.5 },
        { transform: 'translateY(25vh) scaleX(0.5)', opacity: 0 }
      ], { duration: 2500, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', delay: i * 200 });
    }

    bg.animate([
      { opacity: 0, backdropFilter: 'grayscale(0) blur(0px)' }, 
      { opacity: 1, backdropFilter: 'grayscale(1) blur(15px)', offset: 0.1 }, 
      { opacity: 1, backdropFilter: 'grayscale(1) blur(15px)', offset: 0.85 },
      { opacity: 0, backdropFilter: 'grayscale(0) blur(0px)' }
    ], { duration: 5000 });

    text.animate([
      { opacity: 0, scale: 0.85, filter: 'blur(30px)', letterSpacing: '12vw' },
      { opacity: 1, scale: 1, filter: 'blur(0px)', letterSpacing: '5vw', offset: 0.15 },
      { opacity: 1, scale: 1.02, filter: 'blur(0px)', letterSpacing: '4.5vw', offset: 0.8 },
      { opacity: 0, scale: 1.15, filter: 'blur(50px)', letterSpacing: '2vw' }
    ], { duration: 5000, easing: 'cubic-bezier(0.19, 1, 0.22, 1)' });

    for (let i = 0; i < 60; i++) {
      const p = document.createElement('div');
      p.className = 'resolve-event-particle';
      p.style.position = 'absolute';
      const left = Math.random() * 100;
      const delay = Math.random() * 1500;
      p.style.left = `${left}%`;
      p.style.top = '-15%';
      overlay.appendChild(p);

      p.animate([
        { transform: 'translateY(0) scaleY(1)', opacity: 0 },
        { transform: 'translateY(115vh) scaleY(4)', opacity: 0.8 }
      ], { duration: 1000 + Math.random() * 1000, easing: 'linear', delay: delay });
    }

    setTimeout(() => overlay.remove(), 5200);

    document.body.animate([
      { filter: 'brightness(1) saturate(1)' },
      { filter: 'brightness(2) saturate(0) contrast(1.5)', offset: 0.1 },
      { filter: 'brightness(1.5) saturate(0) contrast(1.2)', offset: 0.8 },
      { filter: 'brightness(1) saturate(1)' }
    ], { duration: 5000 });
  }

  // Global exports for inline HTML onclick handlers (NEVER clobber React page.jsx handlers)
  if (typeof window !== 'undefined') {
    const bindFallback = (name, fn) => {
      if (typeof window[name] !== 'function') {
        window[name] = typeof fn === 'function' ? fn : () => { };
      }
    };
    bindFallback('openSelectionModal', typeof openSelectionModal !== 'undefined' ? openSelectionModal : undefined);
    bindFallback('closeSelectionModal', typeof closeSelectionModal !== 'undefined' ? closeSelectionModal : undefined);
    bindFallback('openRegistration', typeof openRegistration !== 'undefined' ? openRegistration : undefined);
    bindFallback('closeRegistration', typeof closeRegistration !== 'undefined' ? closeRegistration : undefined);
    bindFallback('openDelRegistration', typeof openDelRegistration !== 'undefined' ? openDelRegistration : undefined);
    bindFallback('closeDelRegistration', typeof closeDelRegistration !== 'undefined' ? closeDelRegistration : undefined);
    bindFallback('openOcRegistration', typeof openOcRegistration !== 'undefined' ? openOcRegistration : undefined);
    bindFallback('closeOcRegistration', typeof closeOcRegistration !== 'undefined' ? closeOcRegistration : undefined);
    bindFallback('openEbRegistration', typeof openEbRegistration !== 'undefined' ? openEbRegistration : undefined);
    bindFallback('closeEbRegistration', typeof closeEbRegistration !== 'undefined' ? closeEbRegistration : undefined);
    bindFallback('openEbModal', typeof openEbRegistration !== 'undefined' ? openEbRegistration : undefined);
    bindFallback('closeEbModal', typeof closeEbRegistration !== 'undefined' ? closeEbRegistration : undefined);
    bindFallback('openOcModal', typeof openOcRegistration !== 'undefined' ? openOcRegistration : undefined);
    bindFallback('closeOcModal', typeof closeOcRegistration !== 'undefined' ? closeOcRegistration : undefined);
    bindFallback('openSocialsModal', typeof openSocialsRegistration !== 'undefined' ? openSocialsRegistration : undefined);
    bindFallback('openSocialsRegistration', typeof openSocialsRegistration !== 'undefined' ? openSocialsRegistration : undefined);
    bindFallback('closeSocialsModal', typeof closeSocialsRegistration !== 'undefined' ? closeSocialsRegistration : undefined);
    bindFallback('closeSocialsRegistration', typeof closeSocialsRegistration !== 'undefined' ? closeSocialsRegistration : undefined);
    bindFallback('openSecModal', typeof openSecRegistration !== 'undefined' ? openSecRegistration : undefined);
    bindFallback('openSecRegistration', typeof openSecRegistration !== 'undefined' ? openSecRegistration : undefined);
    bindFallback('closeSecModal', typeof closeSecRegistration !== 'undefined' ? closeSecRegistration : undefined);
    bindFallback('closeSecRegistration', typeof closeSecRegistration !== 'undefined' ? closeSecRegistration : undefined);
    bindFallback('selectPathway', typeof selectPathway !== 'undefined' ? selectPathway : undefined);
    bindFallback('openSelection', typeof openSelection !== 'undefined' ? openSelection : (typeof openSelectionModal !== 'undefined' ? openSelectionModal : undefined));
    bindFallback('openTermsModal', typeof openTermsModal !== 'undefined' ? openTermsModal : undefined);
    bindFallback('closeTermsModal', typeof closeTermsModal !== 'undefined' ? closeTermsModal : undefined);
    bindFallback('openCommModal', typeof openCommModal !== 'undefined' ? openCommModal : undefined);
    bindFallback('closeCommModal', typeof closeCommModal !== 'undefined' ? closeCommModal : undefined);
    bindFallback('openCommitteeIntro', typeof openCommitteeIntro !== 'undefined' ? openCommitteeIntro : undefined);
    bindFallback('showCustomAlert', typeof showCustomAlert !== 'undefined' ? showCustomAlert : (msg) => alert(msg));
    bindFallback('nextStep', typeof nextStep !== 'undefined' ? nextStep : undefined);
    bindFallback('nextDelStep', typeof nextDelStep !== 'undefined' ? nextDelStep : undefined);
    bindFallback('nextOcStep', typeof nextOcStep !== 'undefined' ? nextOcStep : undefined);
    bindFallback('nextEbStep', typeof nextEbStep !== 'undefined' ? nextEbStep : undefined);
    bindFallback('updatePortfolioOptions', typeof updatePortfolioOptions !== 'undefined' ? updatePortfolioOptions : undefined);
    bindFallback('copyUPI', typeof copyUPI !== 'undefined' ? copyUPI : undefined);
    window.copyDelUPI = typeof copyDelUPI !== 'undefined' ? copyDelUPI : () => { };
    window.copyOcUPI = typeof copyOcUPI !== 'undefined' ? copyOcUPI : () => { };
    window.copyEbUPI = typeof copyEbUPI !== 'undefined' ? copyEbUPI : () => { };
    window.refreshDelegatePaymentQR = typeof refreshDelegatePaymentQR !== 'undefined' ? refreshDelegatePaymentQR : () => { };
    window.refreshDelegationPaymentQR = typeof refreshDelegationPaymentQR !== 'undefined' ? refreshDelegationPaymentQR : () => { };
    window.generateDynamicQR = typeof generateDynamicQR !== 'undefined' ? generateDynamicQR : () => { };
    window.updateOcFeeTierUI = typeof updateOcFeeTierUI !== 'undefined' ? updateOcFeeTierUI : () => { };
    window.nextSocialsStep = typeof nextSocialsStep !== 'undefined' ? nextSocialsStep : () => { };
  }

})();


// ==========================================================================
// FOUNDER'S LETTER: MONOCHROME WAVE SHADER ENGINE
// ==========================================================================
(function initLetterWaveShader() {
  function start() {
    if (typeof window !== 'undefined' && (window.innerWidth <= 768 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches))) {
      return;
    }
    const canvas = document.getElementById('letterShaderCanvas');
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true }) || 
               canvas.getContext('experimental-webgl', { alpha: true });
    if (!gl) return;

    const vsSource = `
      attribute vec2 position;
      varying vec2 vUv;
      void main() {
        vUv = position * 0.5 + 0.5;
        gl_Position = vec4(position, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision highp float;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec2 uMouse;
      uniform vec2 uResolution;
      varying vec2 vUv;
      
      float noise(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
      }
      
      float fbm(vec2 st) {
        float value = 0.0;
        float amplitude = 0.5;
        for (int i = 0; i < 4; i++) {
          value += amplitude * noise(st);
          st *= 2.0;
          amplitude *= 0.5;
        }
        return value;
      }
      
      float smoothNoise(vec2 st) {
        vec2 i = floor(st);
        vec2 f = fract(st);
        float a = noise(i);
        float b = noise(i + vec2(1.0, 0.0));
        float c = noise(i + vec2(0.0, 1.0));
        float d = noise(i + vec2(1.0, 1.0));
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
      }
      
      void main() {
        vec2 st = vUv;
        float wave1 = sin(st.x * 6.0 + uTime * 1.2) * 0.12;
        float wave2 = sin(st.y * 5.0 + uTime * 1.0) * 0.12;
        float wave3 = sin((st.x + st.y) * 3.5 + uTime * 2.0) * 0.06;
        vec2 mouseInfluence = (uMouse - 0.5) * 0.25;
        st += mouseInfluence;
        float waves = wave1 + wave2 + wave3;
        float noiseValue = smoothNoise(st * 2.5 + uTime * 0.35);
        float fbmNoise = fbm(st * 1.8 + uTime * 0.25);
        float combinedNoise = mix(noiseValue, fbmNoise, 0.6);
        float mixFactor = (waves + combinedNoise + 1.0) * 0.5;
        mixFactor = smoothstep(0.2, 0.8, mixFactor);
        vec3 color = mix(uColorA, uColorB, mixFactor);
        float glow = 1.0 - distance(st, vec2(0.5)) * 1.2;
        glow = smoothstep(0.0, 1.0, glow);
        glow += combinedNoise * 0.2;
        color += glow * 0.15;
        float brightness = 0.9 + sin(uTime * 0.8) * 0.1;
        color *= brightness;
        gl_FragColor = vec4(color, 1.0);
      }
    `;

    function createShader(gl, type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    }

    const vs = createShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
      -1,  1,
       1, -1,
       1,  1
    ]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(prog, 'position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTimeLoc = gl.getUniformLocation(prog, 'uTime');
    const uColorALoc = gl.getUniformLocation(prog, 'uColorA');
    const uColorBLoc = gl.getUniformLocation(prog, 'uColorB');
    const uMouseLoc = gl.getUniformLocation(prog, 'uMouse');
    const uResLoc = gl.getUniformLocation(prog, 'uResolution');

    gl.uniform3f(uColorALoc, 1.0, 1.0, 1.0);
    gl.uniform3f(uColorBLoc, 0.0, 0.0, 0.0);

    let mouseX = 0.5, mouseY = 0.5;
    let targetMouseX = 0.5, targetMouseY = 0.5;

    window.addEventListener('mousemove', function(e) {
      targetMouseX = e.clientX / window.innerWidth;
      targetMouseY = 1.0 - (e.clientY / window.innerHeight);
    }, { passive: true });

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.floor(rect.width * 0.5) || 300;
      const h = Math.floor(rect.height * 0.5) || 300;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
        gl.uniform2f(uResLoc, w, h);
      }
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let isVisible = false;
    let animId = null;
    let startTime = performance.now();

    function render() {
      if (!isVisible) {
        animId = null;
        return;
      }
      if (document.body.style.overflow === 'hidden') {
        setTimeout(() => {
          if (isVisible) animId = requestAnimationFrame(render);
        }, 400);
        return;
      }
      const time = (performance.now() - startTime) * 0.001;
      mouseX += (targetMouseX - mouseX) * 0.05;
      mouseY += (targetMouseY - mouseY) * 0.05;
      gl.uniform1f(uTimeLoc, time);
      gl.uniform2f(uMouseLoc, mouseX, mouseY);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      animId = requestAnimationFrame(render);
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          isVisible = entry.isIntersecting;
          if (isVisible && !animId) {
            animId = requestAnimationFrame(render);
          }
        });
      }, { threshold: 0.05 });
      observer.observe(canvas);
    } else {
      isVisible = true;
      animId = requestAnimationFrame(render);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    setTimeout(start, 50);
  }
})();
