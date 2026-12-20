// Cleaned, deduplicated, and optimized pageContent.js for Resolve MUN 2.0
export const homeHtml = `
<!-- SUBMIT SPINNER (hidden by default) -->
<div id="submitSpinner" style="display:none;position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.78);backdrop-filter:blur(8px);align-items:center;justify-content:center;padding:24px;">
  <div style="text-align:center;color:#fff;max-width:340px;width:100%;padding:24px 20px;border-radius:16px;border:1px solid rgba(255,255,255,0.12);background:linear-gradient(180deg,#111116,#070709);box-shadow:0 24px 60px rgba(0,0,0,0.85);">
    <div style="width:44px;height:44px;border-radius:50%;border:3px solid rgba(255,255,255,0.14);border-top-color:#ffffff;animation:spin 0.75s linear infinite;margin:0 auto 14px;"></div>
    <div id="submitSpinnerText" style="font-family:'Oswald',sans-serif;letter-spacing:0.08em;font-weight:700;font-size:14px;text-transform:uppercase;color:#ffffff;">Submitting Registration...</div>
    <div id="submitSpinnerSub" style="font-size:11px;color:#a1a1aa;margin-top:6px;line-height:1.4;">Please do not close or refresh this tab.</div>
  </div>
</div>

<!-- CUSTOM ALERT CONTAINER -->
<div id="custom-alert-container"></div>
<div id="loading-screen">
  <img src="/images/Logo.svg" alt="Resolve MUN 2026 - Official Logo" class="loader-logo">
  <div class="loader-bar-container">
    <div class="loader-bar-fill"></div>
  </div>
  <span class="loader-text">Loading...</span>
</div>
<script>
  (function() {
    function dismiss() {
      var loader = document.getElementById('loading-screen');
      if (loader && !loader.classList.contains('hidden')) {
        loader.classList.add('hidden');
        setTimeout(function() { if (loader) loader.style.display = 'none'; }, 350);
      }
      if (document.body) {
        document.body.classList.add('loaded');
      }
    }
    setTimeout(dismiss, 750);
    window.addEventListener('DOMContentLoaded', function() { setTimeout(dismiss, 150); });
    window.addEventListener('load', function() { setTimeout(dismiss, 100); });
  })();
</script>

<!-- SELECTION MODAL -->
<div class="modal-overlay" id="selectionModal">
  <div class="modal-content selection-modal-content">
    <button class="modal-close" id="closeSelectionModal" aria-label="Close">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
    
    <div class="modal-header text-center">
      <h2 class="modal-title">CHOOSE YOUR PATHWAY</h2>
      <p class="modal-subtitle">Select an application track to begin</p>
    </div>

    <div class="selection-top-grid" style="grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px;">
      <!-- 1. Priority Round Delegate -->
      <div id="pathwayCardDelegate" class="selection-card selection-card--delegate selection-card--featured" style="border: 1.5px solid rgba(168, 85, 247, 0.55); background: linear-gradient(135deg, rgba(59, 7, 100, 0.45) 0%, rgba(15, 23, 42, 0.92) 100%); cursor: pointer;" onclick="selectPathway('delegate')">
        <div class="selection-card-header">
          <span id="pathwayBadgeDelegate" class="selection-badge" style="background: #a855f7; color: #ffffff; font-weight: 800; letter-spacing: 0.08em;">ROUND 1 · ₹2,670</span>
          <span style="font-size: 10px; color: #d8b4fe; font-family: monospace;">OPEN</span>
        </div>
        <div class="selection-card-body" style="padding: 8px 0;">
          <h3 style="font-size: 1.25rem; color: #ffffff;">INDIVIDUAL DELEGATE</h3>
          <p style="font-size: 0.78rem; color: rgba(255, 255, 255, 0.78); line-height: 1.45;">
            Represent a portfolio across 6 dynamic committees (UNCSW, UNHRC, DISEC, Lok Sabha, Marvel, IFI).
          </p>
        </div>
        <div class="selection-card-action">
          <span class="selection-btn-primary" style="background: linear-gradient(135deg, #7c3aed, #a855f7); color: #fff; padding: 8px 16px; border-radius: 8px; font-weight: 700; font-size: 0.76rem;">Register as Delegate &rarr;</span>
        </div>
      </div>

      <!-- 2. Institutional Delegation -->
      <div id="pathwayCardDelegation" class="selection-card selection-card--delegation selection-card--featured" style="border: 1.5px solid rgba(56, 189, 248, 0.45); background: linear-gradient(135deg, rgba(12, 74, 110, 0.4) 0%, rgba(15, 23, 42, 0.92) 100%); cursor: pointer;" onclick="selectPathway('delegation')">
        <div class="selection-card-header">
          <span id="pathwayBadgeDelegation" class="selection-badge" style="background: #0284c7; color: #ffffff; font-weight: 800; letter-spacing: 0.08em;">MIN 8 · ALL 7 COMMITTEES</span>
          <span id="delegationPrizePoolBadge" style="font-size: 10px; color: #7dd3fc; font-family: monospace;">₹15,000 PRIZE POOL</span>
        </div>
        <div class="selection-card-body" style="padding: 8px 0;">
          <h3 style="font-size: 1.25rem; color: #ffffff;">DELEGATION</h3>
          <p id="delegationPrizePoolDesc" style="font-size: 0.78rem; color: rgba(255, 255, 255, 0.78); line-height: 1.45;">
            Min 8 delegates · Register individually · At least 1 delegate per committee · Submit sheet max 3 days prior · ₹15,000 Best Delegation CP (not averaged).
          </p>
        </div>
        <div class="selection-card-action">
          <span class="selection-btn-primary" style="background: linear-gradient(135deg, #0284c7, #38bdf8); color: #fff; padding: 8px 16px; border-radius: 8px; font-weight: 700; font-size: 0.76rem;">Request Delegation Quote &rarr;</span>
        </div>
      </div>
    </div>

    <div class="selection-bottom-grid" style="grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); margin-top: 14px; gap: 12px;">
      <!-- 3. Organizing Committee (OC) -->
      <div id="pathwayCardOc" class="selection-card selection-card--oc" onclick="selectPathway('oc')" style="cursor: pointer; border: 1px solid rgba(56, 189, 248, 0.3);">
        <div class="selection-card-header">
          <span id="pathwayBadgeOc" class="selection-badge" style="background: rgba(56, 189, 248, 0.15); color: #7dd3fc; border: 1px solid rgba(56, 189, 248, 0.3);">PAID TEAM ROLE · OPEN</span>
        </div>
        <div class="selection-card-body">
          <h3 style="font-size: 1.05rem; color: #fff;">ORGANIZING COMMITTEE</h3>
          <p style="font-size: 0.72rem;">Join the team &amp; earn per referral — pick your ₹750, ₹1,000, or ₹1,500 plan.</p>
        </div>
        <div class="selection-card-action">
          <span class="selection-btn-ghost text-xs">Apply for OC &rarr;</span>
        </div>
      </div>

      <!-- 4. Secretariat 2.0 -->
      <div id="pathwayCardSecretariat" class="selection-card selection-card--sec" onclick="selectPathway('secretariat')" style="cursor: pointer; border: 1px solid rgba(52, 211, 153, 0.35);">
        <div class="selection-card-header">
          <span id="pathwayBadgeSecretariat" class="selection-badge" style="background: rgba(52, 211, 153, 0.15); color: #6ee7b7; border: 1px solid rgba(52, 211, 153, 0.3);">NOW OPEN · FREE</span>
        </div>
        <div class="selection-card-body">
          <h3 style="font-size: 1.05rem; color: #fff;">SECRETARIAT 2.0</h3>
          <p style="font-size: 0.72rem;">Apply for SG, DSG, DG, or USG leadership roles. Free application.</p>
        </div>
        <div class="selection-card-action">
          <span class="selection-btn-ghost text-xs">Apply Free &rarr;</span>
        </div>
      </div>

      <!-- 5. EB (Greyed Out by default unless enabled) -->
      <div id="pathwayCardEb" class="selection-card selection-card--disabled selection-card--closed" style="opacity: 0.45; filter: grayscale(1); cursor: not-allowed;" onclick="selectPathway('eb')">
        <div class="selection-card-header">
          <span id="pathwayBadgeEb" class="selection-badge selection-badge--muted">UNAVAILABLE</span>
        </div>
        <div class="selection-card-body">
          <h3 style="font-size: 1.05rem;">EXECUTIVE BOARD</h3>
          <p style="font-size: 0.72rem;">Executive Board applications are currently closed.</p>
        </div>
        <div class="selection-card-action">
          <span class="selection-btn-ghost opacity-40 text-xs">Closed</span>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- DELEGATE REGISTRATION MODAL (1:1 PRIORITY ROUND DELEGATE GOOGLE FORM) -->
<div class="modal-overlay" id="regModal">
  <div class="modal-content" style="max-width: 660px; max-height: 90vh; overflow-y: auto;">
    <button class="modal-close" id="closeModal" aria-label="Close">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
    
    <div class="modal-header">
      <h2 class="modal-title">DELEGATE REGISTRATION</h2>
      <span class="modal-subtitle">Step 1 of 3 · Personal Details</span>
    </div>
    
    <form id="regForm" action="javascript:void(0);" novalidate>
      <!-- STEP 1: PERSONAL DETAILS -->
      <div class="form-step active" id="step1">
        <div class="form-group">
          <label for="regName">Full Name <span style="color:#f87171;">*</span></label>
          <input type="text" id="regName" name="fullName" placeholder="Enter your full name" required data-required="true" autocomplete="name">
        </div>
        
        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="regPhone">Delegate Contact Number (WhatsApp) <span style="color:#f87171;">*</span></label>
            <input type="tel" id="regPhone" name="phone" placeholder="10-digit mobile number" required data-required="true" minlength="10" maxlength="16" title="Please enter a valid 10-digit phone number">
          </div>
          <div>
            <label for="regEmail">Email ID <span style="color:#f87171;">*</span></label>
            <input type="email" id="regEmail" name="email" placeholder="you@example.com" required data-required="true" autocomplete="email">
          </div>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="regEmergencyName">Parent / Guardian Full Name <span style="color:#f87171;">*</span></label>
            <input type="text" id="regEmergencyName" name="emergencyName" placeholder="Enter parent or guardian name" required data-required="true">
          </div>
          <div>
            <label for="regEmergencyPhone">Parent / Emergency Number <span style="color:#f87171;">*</span></label>
            <input type="tel" id="regEmergencyPhone" name="emergencyPhone" placeholder="Must differ from delegate number" required data-required="true" minlength="10" maxlength="16" title="Enter a 10-digit parent/emergency phone number different from your own">
            <span id="regEmergencyPhoneError" style="display:none; color:#ef4444; font-size:11px; margin-top:4px; line-height:1.35;">Parent / Emergency number cannot be the same as the delegate&apos;s number.</span>
          </div>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1.4fr 1fr; gap: 14px;">
          <div>
            <label for="regInstitute">School / College / Institution <span style="color:#f87171;">*</span></label>
            <input type="text" id="regInstitute" name="institution" placeholder="Enter your school or college name" required data-required="true">
          </div>
          <div>
            <label for="regGrade">Grade / Class / Year <span style="color:#f87171;">*</span></label>
            <select id="regGrade" name="grade" required data-required="true">
              <option value="" disabled selected>Select Grade</option>
              <option value="8th">8th</option>
              <option value="9th">9th</option>
              <option value="10th">10th</option>
              <option value="11th">11th</option>
              <option value="12th">12th</option>
              <option value="Undergraduate / College">Undergraduate / College</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="position: relative;">
          <label for="regDob">Date of Birth <span style="color:#f87171;">*</span></label>
          <div id="regDobMount"></div>
          <input type="text" id="regDob" name="dob" required data-required="true" readonly tabindex="-1" style="position:absolute;opacity:0;pointer-events:none;height:1px;width:1px;bottom:0;left:0;">
        </div>

        <div class="form-group">
          <label for="regAddress">Full Residential Address <span style="color:#f87171;">*</span></label>
          <textarea id="regAddress" name="address" placeholder="Enter your full residential address (used for transport route mapping if opted)" required data-required="true" style="resize: vertical; min-height: 54px;"></textarea>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="regTransport">Do you require transportation? <span style="color:#f87171;">*</span></label>
            <select id="regTransport" name="transport" required data-required="true">
              <option value="" disabled selected>Select an option</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
            <p style="margin: 6px 0 0 0; font-size: 11px; line-height: 1.45; color: #737373; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;">
              For informational and planning purposes only. Conference transport will operate exclusively from designated pickup points; delegates selecting &ldquo;Yes&rdquo; will be eligible to board from those points.
            </p>
          </div>
          <div>
            <label for="regReferral">Referral / Discount Code</label>
            <input type="text" id="regReferral" name="referralCode" placeholder="Discount codes disabled (₹2,100 flat)" autocomplete="off" disabled style="opacity:0.55; cursor:not-allowed;">
            <div id="referralFeedback" class="referral-feedback" style="font-size:0.75rem; margin-top:4px; color:#fbbf24;">Delegate passes are flat ₹2,100. Discount &amp; referral codes are disabled.</div>
          </div>
        </div>

        <div class="form-group">
          <label for="regExp">MUN Experience (Conference - Committee - Portfolio - Award/NA) <span style="color:#f87171;">*</span></label>
          <textarea id="regExp" name="munExperience" placeholder="List your past MUN experiences or write 'First Timer / N/A'" required data-required="true" style="resize: vertical; min-height: 58px;"></textarea>
        </div>

        <div style="height: 70px; flex-shrink: 0;" aria-hidden="true"></div>

        <div class="form-sticky-footer">
          <button type="button" class="btn-next btn-full-width" onclick="nextStep(2)">
            Next: Committee Preferences
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>

      <!-- STEP 2: COMMITTEE PREFERENCE -->
      <div class="form-step" id="step2">
        <a href="javascript:void(0)" onclick="window.openAllocationMatrix && window.openAllocationMatrix()" class="btn-matrix">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          Live Allocation Matrices (Green = Taken)
        </a>

        <!-- Preference 1 -->
        <div class="form-group">
          <label for="pref1_committee">Committee Preference 1 <span style="color:#f87171;">*</span></label>
          <select id="pref1_committee" required data-required="true" onchange="updatePortfolioOptions(1)">
            <option value="" disabled selected>Select Committee Preference 1</option>
            <option value="UNCSW">UNCSW</option>
            <option value="UNHRC">UNHRC</option>
            <option value="DISEC">DISEC</option>
                        <option value="Lok Sabha">Lok Sabha</option>
            <option value="Marvel">Marvel</option>
            <option value="IFI">IFI (Indian Film Industry)</option>
          </select>
          <div id="pref1_container" style="display: none; margin-top: 10px;">
            <div id="pref1_portfolios" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <input type="text" id="pref1_port1" placeholder="Portfolio / Country Preference 1" required data-required="true">
              <input type="text" id="pref1_port2" placeholder="Portfolio / Country Preference 2" required data-required="true">
            </div>
            <div id="pref1_matrix_picker" style="margin-top: 8px;"></div>
            <select id="pref1_role" style="display: none;">
              <option value="" disabled selected>Select IP Role</option>
              <option value="Reporter">Reporter (Journalist)</option>
              <option value="Photographer">Photographer</option>
            </select>
          </div>
        </div>

        <!-- Preference 2 -->
        <div class="form-group">
          <label for="pref2_committee">Committee Preference 2 <span style="color:#f87171;">*</span></label>
          <select id="pref2_committee" required data-required="true" onchange="updatePortfolioOptions(2)">
            <option value="" disabled selected>Select Committee Preference 2</option>
            <option value="UNCSW">UNCSW</option>
            <option value="UNHRC">UNHRC</option>
            <option value="DISEC">DISEC</option>
                        <option value="Lok Sabha">Lok Sabha</option>
            <option value="Marvel">Marvel</option>
            <option value="IFI">IFI (Indian Film Industry)</option>
          </select>
          <div id="pref2_container" style="display: none; margin-top: 10px;">
            <div id="pref2_portfolios" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <input type="text" id="pref2_port1" placeholder="Portfolio / Country Preference 1" required data-required="true">
              <input type="text" id="pref2_port2" placeholder="Portfolio / Country Preference 2" required data-required="true">
            </div>
            <div id="pref2_matrix_picker" style="margin-top: 8px;"></div>
            <select id="pref2_role" style="display: none;">
              <option value="" disabled selected>Select IP Role</option>
              <option value="Reporter">Reporter (Journalist)</option>
              <option value="Photographer">Photographer</option>
            </select>
          </div>
        </div>

        <!-- Preference 3 -->
        <div class="form-group">
          <label for="pref3_committee">Committee Preference 3 <span style="color:#f87171;">*</span></label>
          <select id="pref3_committee" required data-required="true" onchange="updatePortfolioOptions(3)">
            <option value="" disabled selected>Select Committee Preference 3</option>
            <option value="UNCSW">UNCSW</option>
            <option value="UNHRC">UNHRC</option>
            <option value="DISEC">DISEC</option>
                        <option value="Lok Sabha">Lok Sabha</option>
            <option value="Marvel">Marvel</option>
            <option value="IFI">IFI (Indian Film Industry)</option>
          </select>
          <div id="pref3_container" style="display: none; margin-top: 10px;">
            <div id="pref3_portfolios" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <input type="text" id="pref3_port1" placeholder="Portfolio / Country Preference 1" required data-required="true">
              <input type="text" id="pref3_port2" placeholder="Portfolio / Country Preference 2" required data-required="true">
            </div>
            <div id="pref3_matrix_picker" style="margin-top: 8px;"></div>
            <select id="pref3_role" style="display: none;">
              <option value="" disabled selected>Select IP Role</option>
              <option value="Reporter">Reporter (Journalist)</option>
              <option value="Photographer">Photographer</option>
            </select>
          </div>
        </div>

        <div style="height: 70px; flex-shrink: 0;" aria-hidden="true"></div>

        <div class="form-actions form-sticky-footer">
          <button type="button" class="btn-back" onclick="nextStep(1)">Back</button>
          <button type="button" class="btn-next" onclick="nextStep(3)">Proceed to Payment</button>
        </div>
      </div>

      <!-- STEP 3: PAYMENT & SUBMISSION -->
      <div class="form-step" id="step3">
        <div class="payment-banner">
          <div class="payment-banner-row">
            <div>
              <span class="payment-banner-label">REGISTRATION FEE</span>
              <h3 id="regFeeDisplay" class="payment-banner-amount">Registration Fee: ₹2,670</h3>
            </div>
            <span class="payment-banner-badge">Non-Refundable</span>
          </div>
        </div>

        <div class="payment-card">
          <div class="payment-qr-block">
            <span class="payment-step-indicator">1. SCAN QR CODE OR LAUNCH UPI APP</span>
            <div class="qr-container">
              <img id="paymentQRImage" data-nosnippet src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="Official Payment QR Code" loading="lazy">
            </div>

            <!-- Direct UPI Launch Button for Mobile Users -->
            <a id="payUpiMobileLink" href="upi://pay?pa=9618768589@nyes&pn=Nukala%20Sai%20Teja&am=2670&cu=INR&tn=Resolve%20MUN%202026%20Delegate%20Fee" class="upi-mobile-pay-btn" aria-label="Pay via UPI">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path></svg>
              <span>Pay via UPI</span>
            </a>

            <div class="upi-box">
              <span id="upiID">9618768589@nyes</span>
              <button type="button" class="copy-btn" id="copyUpiBtn" onclick="copyUPI()" title="Copy UPI ID" aria-label="Copy UPI ID">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                <span>COPY</span>
              </button>
            </div>

            <p class="payment-verified-note">
              <span style="color: #22c55e; font-weight: 700;">✓</span> Payee: <strong class="live-upi-payee">Nukala Sai Teja</strong> &bull; Delegate Affairs (4–7 PM): <strong>Dhanvi +91 76748 53040</strong> · <strong>Parinitha +91 95736 58740</strong>
            </p>
          </div>

          <div class="form-group" style="margin-top: 14px;">
            <label for="regTxnID">2. Transaction ID / 12-Digit UPI UTR <span style="color:#f87171;">*</span></label>
            <input type="text" id="regTxnID" name="transactionId" placeholder="Enter 12-digit UPI UTR or Txn ID" required data-required="true" autocomplete="off">
          </div>

          <div class="form-group">
            <label for="regDriveLink">3. Upload Payment Screenshot <span style="color:#f87171;">*</span></label>
            <label class="file-upload-wrapper" for="regDriveLink">
              <span class="file-upload-btn">Choose File</span>
              <span class="file-name">No file chosen</span>
              <input type="file" id="regDriveLink" name="paymentProof" class="file-upload-input" accept="image/*,.pdf" required data-required="true">
            </label>
          </div>

          <div class="form-group">
            <label for="regAdditionalInfo">4. Additional Notes / Queries (Optional)</label>
            <input type="text" id="regAdditionalInfo" name="additionalNotes" placeholder="Any specific notes for the Secretariat" autocomplete="off">
          </div>
        </div>

        <p class="terms-confirmation">
          By clicking Submit Registration, you agree to the
          <a href="#" onclick="openTermsModal('delegate'); return false;">Delegate Terms &amp; Conditions</a>
          and
          <a href="/liability" target="_blank" rel="noopener noreferrer">Participant Liability Waiver &amp; Code of Conduct</a>
          of Resolve MUN 2.0.
        </p>

        <div style="height: 70px; flex-shrink: 0;" aria-hidden="true"></div>

        <div class="form-actions form-sticky-footer">
          <button type="button" class="btn-back" onclick="nextStep(2)">Back</button>
          <button type="submit" class="btn-next" id="regSubmitBtn">Submit Registration</button>
        </div>
      </div>
    </form>
  </div>
</div>

<!-- COMING SOON MODAL -->
<div class="modal-overlay" id="commModal">
  <div class="modal-content comm-modal-content">
    <button class="modal-close" onclick="closeCommModal()">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
    <div class="comm-modal-inner">
      <div class="comm-modal-icon" id="commModalIcon">ROUND ONE</div>
      <h2 class="comm-modal-title" id="commModalTitle">RESOLVE 2026</h2>
      <span class="comm-modal-agenda" id="commModalAgenda">Registrations opening soon.</span>
      <p class="comm-modal-text" id="commModalText">
        We're getting things ready. Join the waitlist to be the first to know when registrations open.
      </p>

      <div style="margin-top:12px;">
        <button id="commModalBgBtn" class="btn-secondary" style="display:none; margin-right:10px;" onclick="(function(){ if(window.currentCommBg) window.open(window.currentCommBg, '_blank'); })()">Background Guide</button>
      </div>

      <div id="waitlistContainer">
        <form id="waitlistForm" action="javascript:void(0);">
          <div class="waitlist-form">
            <input data-required="true">
            <button type="submit" class="waitlist-btn" id="waitlistSubmitBtn">Notify Me</button>
          </div>
        </form>
        <p id="waitlistSuccess" style="display: none; color: var(--white); font-family: 'Crimson Pro', serif; font-size: 0.95rem; margin-top: 20px; opacity: 0.85;">
          You've been added to the priority list. We will be in touch.
        </p>
      </div>
    </div>
  </div>
</div>

<!-- TERMS & CONDITIONS & PRIVACY MODAL -->
<div class="modal-overlay" id="termsModal">
  <div class="modal-content terms-modal-content">
    <div class="terms-modal-header">
      <div class="terms-modal-topline">
        <div class="terms-modal-title-group">
          <h2 class="terms-modal-title">LEGAL POLICIES &amp; TERMS</h2>
          <span class="terms-modal-subtitle">Resolve MUN 2.0 · 26, 27 December 2026 · Northfield International School · <a href="/terms" style="color:#ffffff;text-decoration:underline;margin-left:4px;">Direct Link ↗</a></span>
        </div>
        <button class="terms-close-btn" onclick="closeTermsModal()" aria-label="Close modal">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      <!-- Segmented Pill Control -->
      <div class="terms-segmented-nav">
        <button type="button" class="terms-tab-pill active" data-tab="delegate" onclick="switchTermsTab('delegate', this)">Delegate Terms</button>
        <button type="button" class="terms-tab-pill" data-tab="oc" onclick="switchTermsTab('oc', this)">OC Terms</button>
        <button type="button" class="terms-tab-pill" data-tab="privacy" onclick="switchTermsTab('privacy', this)">Privacy</button>
      </div>
    </div>

    <div class="terms-scroll-body">
      <!-- 1. DELEGATE TERMS & CONDITIONS -->
      <div id="termsDelegateContent" style="display: block;">
        <div class="legal-preamble-card">
          <strong style="color: #ffffff; display: block; margin-bottom: 4px; font-size: 13px;">Delegate Terms &amp; Conditions · Resolve MUN 2.0</strong>
          These Terms &amp; Conditions govern the participation of every delegate in Resolve MUN 2.0 (the “Conference”), to be held on 26 and 27 December 2026 at Northfield International School, Hyderabad. In these Terms &amp; Conditions, “Secretariat” means the Secretariat of Resolve MUN, and “Founders” means Abhilash Vijayakumar, Niveditt Basrani and Poorvika Setti (Co-Founder).
        </div>

        <!-- Section 1 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">01</span>
            <h4 class="legal-card-title">Registration &amp; Eligibility</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">1.</span>
              <p class="legal-text">By registering for the conference, the delegate agrees to abide by all rules, regulations, and decisions of the Secretariat.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">2.</span>
              <p class="legal-text">Registration details provided by the delegate must be accurate and complete.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">3.</span>
              <p class="legal-text">Registration is considered confirmed only after completion of the required registration process and payment, where applicable.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">4.</span>
              <p class="legal-text">Delegates must carry valid identification and any documents required for verification.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">5.</span>
              <p class="legal-text">A delegate who is under 18 years of age confirms that they have the consent of their parent or guardian to participate in the conference.</p>
            </li>
          </ul>
        </div>

        <!-- Section 2 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">02</span>
            <h4 class="legal-card-title">Fees &amp; Refunds</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">6.</span>
              <p class="legal-text">Registration fees, once paid, are non-refundable and non-transferable unless explicitly stated otherwise by the Secretariat.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">7.</span>
              <p class="legal-text">Even if the dates of the conference are postponed or rescheduled, any refund, credit or adjustment of fees shall be at the sole discretion of the Secretariat.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">8.</span>
              <p class="legal-text">Fees paid are for participation in the conference only and do not cover any damage costs, fines or other amounts payable under these Terms &amp; Conditions.</p>
            </li>
          </ul>
        </div>

        <!-- Section 3 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">03</span>
            <h4 class="legal-card-title">Attendance</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">9.</span>
              <p class="legal-text">Delegates are expected to attend all sessions, committee proceedings, and mandatory conference activities assigned to them.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">10.</span>
              <p class="legal-text">Repeated or unexplained absence may result in disciplinary action and may affect eligibility for awards.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">11.</span>
              <p class="legal-text">Delegates must arrive at the venue and committee rooms on time.</p>
            </li>
          </ul>
        </div>

        <!-- Section 4 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">04</span>
            <h4 class="legal-card-title">Committee Allocation &amp; Conduct</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">12.</span>
              <p class="legal-text">Delegates must participate in, and stay with, the committee and portfolio allocated to them by the Secretariat for the duration of the conference. Requests for a change of committee or portfolio are not guaranteed, and the allocation decisions of the Secretariat are final.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">13.</span>
              <p class="legal-text">Delegates must follow the Rules of Procedure and all instructions issued by the Executive Board and Secretariat.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">14.</span>
              <p class="legal-text">Delegates must maintain proper decorum and professionalism throughout the conference.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">15.</span>
              <p class="legal-text">Disrespectful, abusive, threatening, discriminatory, or disruptive behaviour towards delegates, Executive Board members, Secretariat members, volunteers, or venue staff will not be tolerated.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">16.</span>
              <p class="legal-text">Delegates must respect the authority of the Executive Board during committee proceedings.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">17.</span>
              <p class="legal-text">Attempts to disrupt committee proceedings, manipulate voting, or deliberately violate parliamentary procedure may result in disciplinary action.</p>
            </li>
          </ul>
        </div>

        <!-- Section 5 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">05</span>
            <h4 class="legal-card-title">Academic &amp; Conference Integrity</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">18.</span>
              <p class="legal-text">Delegates are expected to conduct research independently and represent their assigned country/portfolio responsibly.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">19.</span>
              <p class="legal-text">Plagiarism, fabrication of information, impersonation, or deliberate misrepresentation of sources may result in disqualification.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">20.</span>
              <p class="legal-text">The use of AI or other tools must comply with the specific rules communicated by the Secretariat or respective committee.</p>
            </li>
          </ul>
        </div>

        <!-- Section 6 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">06</span>
            <h4 class="legal-card-title">Prohibited Items &amp; Substances</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">21.</span>
              <div class="legal-text">
                Possession, use, consumption, sale or distribution of any of the following at the conference venue is strictly forbidden:
                <ul class="legal-sublist">
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(a)</span><span>illegal substances, narcotics and drugs;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(b)</span><span>alcohol, tobacco products, e-cigarettes and vapes;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(c)</span><span>weapons and any other items capable of causing harm;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(d)</span><span>any inflammable or flammable item, including lighters, matchboxes, fireworks, firecrackers, and flammable liquids, gases or sprays; and</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(e)</span><span>any other item prohibited by the Secretariat or the venue.</span></li>
                </ul>
              </div>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">22.</span>
              <p class="legal-text">Any delegate found in possession of, or using, any prohibited item or substance shall be fined, in addition to confiscation of the item and any other disciplinary action. The amount of the fine shall be determined by the Secretariat and shall be payable on demand.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">23.</span>
              <p class="legal-text">Such conduct may also result in immediate removal from the conference, disqualification from awards, and the matter being reported to the delegate’s institution, parent or guardian, the venue authorities and, where required, the appropriate authorities.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">24.</span>
              <p class="legal-text">The Secretariat and venue may carry out reasonable checks to enforce this section, and delegates must cooperate with them.</p>
            </li>
          </ul>
        </div>

        <!-- Section 7 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">07</span>
            <h4 class="legal-card-title">Safety &amp; Prohibited Conduct</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">25.</span>
              <p class="legal-text">Harassment, bullying, intimidation, stalking, or any form of inappropriate conduct will not be tolerated.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">26.</span>
              <p class="legal-text">Delegates must comply with the safety, security, and venue regulations at all times.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">27.</span>
              <p class="legal-text">Delegates are responsible for their personal belongings. The Secretariat will not be responsible for lost or damaged personal property.</p>
            </li>
          </ul>
        </div>

        <!-- Section 8 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">08</span>
            <h4 class="legal-card-title">Venue &amp; Property</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">28.</span>
              <p class="legal-text">Delegates must treat the venue, its classrooms, furniture, equipment and facilities with care, and must follow the instructions of the Secretariat and venue staff regarding the use of the premises.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">29.</span>
              <p class="legal-text">Any delegate who causes damage to the venue, including its property, equipment or facilities, shall bear the full cost of repair or replacement. The cost shall be assessed by the Secretariat and the venue and shall be payable on demand.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">30.</span>
              <p class="legal-text">Damage caused to the venue may also result in disciplinary action against the delegate.</p>
            </li>
          </ul>
        </div>

        <!-- Section 9 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">09</span>
            <h4 class="legal-card-title">Media &amp; Photography</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">31.</span>
              <p class="legal-text">Delegates acknowledge that photographs and videos may be taken during the conference for official documentation and promotional purposes.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">32.</span>
              <p class="legal-text">Delegates must not record, photograph, or publish private conversations or confidential information involving other participants without appropriate permission.</p>
            </li>
          </ul>
        </div>

        <!-- Section 10 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">10</span>
            <h4 class="legal-card-title">Disciplinary Action</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">33.</span>
              <p class="legal-text">The Secretariat reserves the right to issue warnings, impose fines, remove a delegate from a committee, revoke participation, or take other appropriate disciplinary action in cases of serious misconduct.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">34.</span>
              <p class="legal-text">Decisions of the Secretariat and Executive Board regarding disciplinary matters shall be considered final.</p>
            </li>
          </ul>
        </div>

        <!-- Section 11 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">11</span>
            <h4 class="legal-card-title">Referral Codes</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">35.</span>
              <p class="legal-text">A delegate may enter a valid Referral Code issued by Resolve at the time of registration. Only one Referral Code may be used for a registration, and once recorded it shall be treated as final except where the Founders correct a technical error or irregularity. A registration completed without a valid Referral Code shall remain unattributed.</p>
            </li>
          </ul>
        </div>

        <!-- Section 12 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">12</span>
            <h4 class="legal-card-title">Applicability, Changes &amp; Force Majeure</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">36.</span>
              <p class="legal-text">These Terms &amp; Conditions apply only to Resolve 2.0 and do not extend to any previous or future edition of Resolve MUN.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">37.</span>
              <p class="legal-text">The Founders and Secretariat may make reasonable changes to the schedule, committees, agendas, venue arrangements or other conference details where necessary, and will communicate such changes through official channels.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">38.</span>
              <p class="legal-text">Neither Resolve, the Founders nor the Secretariat shall be liable for any failure, delay, postponement, curtailment or cancellation of the Conference caused by events beyond their reasonable control, including rain or adverse weather, natural disasters, fire, flood, epidemic or pandemic, war, riots, civil unrest, government orders or restrictions, venue unavailability, strikes, or failure of utilities or communication networks. Any refund, credit or adjustment in such a case, including where the dates of the Conference are merely postponed, shall be at the sole discretion of the Secretariat.</p>
            </li>
          </ul>
        </div>

        <!-- Section 13 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">13</span>
            <h4 class="legal-card-title">Governing Law &amp; Acceptance</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item">
              <span class="legal-num">39.</span>
              <p class="legal-text">These Terms &amp; Conditions are governed by the laws of India, and the courts at Hyderabad shall have jurisdiction.</p>
            </li>
            <li class="legal-clause-item">
              <span class="legal-num">40.</span>
              <p class="legal-text">By registering for the conference, the delegate confirms that they have read, understood, and agreed to these Terms &amp; Conditions.</p>
            </li>
          </ul>
        </div>
      </div>

      <!-- 2. ORGANIZING COMMITTEE (OC) TERMS & CONDITIONS -->
      <div id="termsOcContent" style="display: none;">
        <div class="legal-preamble-card">
          <strong style="color: #ffffff; display: block; margin-bottom: 4px; font-size: 13px;">Organizing Committee (OC) Terms &amp; Conditions · Resolve MUN 2.0</strong>
          These Terms &amp; Conditions govern the engagement of every member of the Organizing Committee (“OC”) of Resolve MUN 2.0 (the “Conference”), to be held on 26 and 27 December 2026 at Northfield International School, Hyderabad. In these Terms &amp; Conditions, “Founders” means Abhilash Vijayakumar, Niveditt Basrani and Poorvika Setti (Co-Founder), and “OC Head” means the head of the Organizing Committee, to whom all OC members report.
        </div>

        <!-- Section 1 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">01</span>
            <h4 class="legal-card-title">Appointment &amp; Role</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">1.</span><p class="legal-text">By accepting an OC position, the member agrees to fulfil the responsibilities assigned to them by the Secretariat and the OC Head.</p></li>
            <li class="legal-clause-item"><span class="legal-num">2.</span><p class="legal-text">OC members are representatives of the conference and are expected to maintain professionalism both within and outside the venue.</p></li>
            <li class="legal-clause-item"><span class="legal-num">3.</span><p class="legal-text">An OC member’s position does not grant them authority beyond the responsibilities assigned to them.</p></li>
            <li class="legal-clause-item"><span class="legal-num">4.</span><p class="legal-text">OC members must follow the established hierarchy of the Secretariat and shall report only to the OC Head. OC members do not report to any USG.</p></li>
          </ul>
        </div>

        <!-- Section 2 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">02</span>
            <h4 class="legal-card-title">Attendance &amp; Availability</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">5.</span><p class="legal-text">Physical presence and appearance at meetings, training sessions, briefings, rehearsals, and on conference days is optional but expected. OC members are expected to make every reasonable effort to attend all of them in person.</p></li>
            <li class="legal-clause-item"><span class="legal-num">6.</span><p class="legal-text">Members who are unable to attend or will be delayed should inform the OC Head in advance.</p></li>
            <li class="legal-clause-item"><span class="legal-num">7.</span><p class="legal-text">As attendance is optional but expected, absence will not by itself be treated as a breach; however, repeated absence, lateness, or failure to complete assigned responsibilities may be taken into account in assessing the member’s contribution, remuneration and position, and may result in removal from the OC.</p></li>
          </ul>
        </div>

        <!-- Section 3 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">03</span>
            <h4 class="legal-card-title">Responsibilities</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">8.</span><p class="legal-text">OC members are expected to complete tasks assigned by the OC Head within the specified deadlines.</p></li>
            <li class="legal-clause-item"><span class="legal-num">9.</span><p class="legal-text">Members must actively contribute to the functioning of their respective department rather than merely holding the position.</p></li>
            <li class="legal-clause-item"><span class="legal-num">10.</span><p class="legal-text">Tasks may be reassigned by the OC Head or Secretariat according to operational requirements.</p></li>
            <li class="legal-clause-item"><span class="legal-num">11.</span><p class="legal-text">Members must cooperate with other departments whenever their responsibilities overlap.</p></li>
            <li class="legal-clause-item"><span class="legal-num">12.</span><p class="legal-text">No OC member may deliberately obstruct, delay, or neglect conference operations.</p></li>
          </ul>
        </div>

        <!-- Section 4 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">04</span>
            <h4 class="legal-card-title">Chain of Command</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">13.</span><p class="legal-text">OC members must follow instructions issued by the OC Head and authorised Secretariat members.</p></li>
            <li class="legal-clause-item"><span class="legal-num">14.</span><p class="legal-text">OC members should raise departmental issues through the appropriate chain of command, by reporting to the OC Head, rather than bypassing the OC Head without valid reason.</p></li>
            <li class="legal-clause-item"><span class="legal-num">15.</span><p class="legal-text">OC members must not independently make decisions that could materially affect the conference without approval from the appropriate authority.</p></li>
            <li class="legal-clause-item"><span class="legal-num">16.</span><p class="legal-text">In urgent situations, OC members may take reasonable immediate action to protect participants or maintain operations, followed by prompt reporting to their superior.</p></li>
          </ul>
        </div>

        <!-- Section 5 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">05</span>
            <h4 class="legal-card-title">Confidentiality</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">17.</span><p class="legal-text">All internal information relating to delegates, applications, phone numbers, email addresses, allocations, finances, sponsorships, partnerships, internal discussions, and Secretariat decisions must be treated as confidential.</p></li>
            <li class="legal-clause-item"><span class="legal-num">18.</span><p class="legal-text">OC members must not share internal documents, screenshots, databases, contact information, or conversations outside authorised channels.</p></li>
            <li class="legal-clause-item"><span class="legal-num">19.</span><p class="legal-text">Confidential information must not be used for personal benefit or to favour any individual or organisation.</p></li>
          </ul>
        </div>

        <!-- Section 6 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">06</span>
            <h4 class="legal-card-title">Professional Conduct</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">20.</span><p class="legal-text">OC members must treat delegates, Executive Board members, fellow OCs, Secretariat members, volunteers, sponsors, guests, and venue staff respectfully.</p></li>
            <li class="legal-clause-item"><span class="legal-num">21.</span><p class="legal-text">Bullying, harassment, discrimination, intimidation, inappropriate behaviour, or abuse of authority will not be tolerated.</p></li>
            <li class="legal-clause-item"><span class="legal-num">22.</span><p class="legal-text">OC members must not misuse their position to obtain personal advantages, preferential treatment, or access to restricted information.</p></li>
            <li class="legal-clause-item"><span class="legal-num">23.</span><p class="legal-text">Personal disagreements must not interfere with conference responsibilities.</p></li>
          </ul>
        </div>

        <!-- Section 7 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">07</span>
            <h4 class="legal-card-title">Social Media &amp; Public Representation</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">24.</span><p class="legal-text">OC members must not make official statements on behalf of the conference without authorisation.</p></li>
            <li class="legal-clause-item"><span class="legal-num">25.</span><p class="legal-text">Official announcements, posts, designs, photographs, or other conference-related content must follow the approval process established by the Secretariat.</p></li>
            <li class="legal-clause-item"><span class="legal-num">26.</span><p class="legal-text">Internal conflicts, confidential discussions, disciplinary matters, or internal documents must not be publicly disclosed.</p></li>
          </ul>
        </div>

        <!-- Section 8 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">08</span>
            <h4 class="legal-card-title">Conflict of Interest</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">27.</span><p class="legal-text">OC members must disclose any conflict of interest that could affect their responsibilities or impartiality.</p></li>
            <li class="legal-clause-item"><span class="legal-num">28.</span><p class="legal-text">OC members must not use their position to unfairly influence delegate allocations, awards, committee decisions, sponsorships, or other conference-related outcomes.</p></li>
          </ul>
        </div>

        <!-- Section 9 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">09</span>
            <h4 class="legal-card-title">Removal from the OC</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">29.</span><p class="legal-text">The Secretariat reserves the right to issue warnings, reassign responsibilities, suspend, or remove an OC member for misconduct, repeated negligence, breach of confidentiality, unauthorised disclosure of information, or failure to fulfil responsibilities.</p></li>
            <li class="legal-clause-item"><span class="legal-num">30.</span><p class="legal-text">Serious violations may result in immediate removal from the Organizing Committee.</p></li>
            <li class="legal-clause-item"><span class="legal-num">31.</span><p class="legal-text">The final decision regarding OC membership rests with the authorised Secretariat.</p></li>
            <li class="legal-clause-item"><span class="legal-num">32.</span><p class="legal-text">Notwithstanding the above, the Founders shall have the sole and absolute discretion to remove any OC member, with or without prior notice, if in the Founders’ opinion the member’s conduct is found to be detrimental to Resolve, its reputation, its partners, its delegates or its operations. The decision of the Founders shall be final and binding.</p></li>
            <li class="legal-clause-item"><span class="legal-num">33.</span><p class="legal-text">Upon removal, the OC member shall immediately cease representing Resolve. The Founders may withhold, reduce or forfeit any unpaid remuneration, including the variable component. Revenue already actually received by Resolve and directly attributable to the member may be considered for payment at the Founders’ discretion, having regard to the circumstances of the removal.</p></li>
          </ul>
        </div>

        <!-- Section 10 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">10</span>
            <h4 class="legal-card-title">Handover</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">34.</span><p class="legal-text">OC members must properly hand over documents, files, credentials, equipment, and pending responsibilities when requested or upon leaving their position.</p></li>
            <li class="legal-clause-item"><span class="legal-num">35.</span><p class="legal-text">No member may retain confidential conference information after their term without authorisation.</p></li>
          </ul>
        </div>

        <!-- Section 11 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">11</span>
            <h4 class="legal-card-title">Remuneration &amp; Revenue Share</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">36.</span><p class="legal-text">The remuneration of an OC member, where applicable, shall depend entirely on their contribution and conduct, assessed on the same two parameters as apply to the Secretariat: (i) contribution to revenue, and (ii) contribution to work and dedication to the conference.</p></li>
            <li class="legal-clause-item">
              <span class="legal-num">37.</span>
              <div class="legal-text">
                The following shall be classified as contributions to revenue, provided they are directly attributable to the OC member through their Referral Code and actually received by Resolve:
                <ul class="legal-sublist">
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(a)</span><span>Delegate registration fees;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(b)</span><span>OC registration fees;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(c)</span><span>Stall rent;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(d)</span><span>Sponsorships; and</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(e)</span><span>Social passes.</span></li>
                </ul>
              </div>
            </li>
            <li class="legal-clause-item"><span class="legal-num">38.</span><p class="legal-text">Eight percent (8%) of the OC member’s Contribution to Revenue shall be payable to them as revenue-linked remuneration.</p></li>
            <li class="legal-clause-item"><span class="legal-num">39.</span><p class="legal-text">Based on the OC member’s work, dedication and the profitability of the Conference, a variable additional remuneration may be paid at the sole discretion of the Founders.</p></li>
            <li class="legal-clause-item"><span class="legal-num">40.</span><p class="legal-text">Remuneration shall be paid only after the Conference has concluded and the relevant revenue has been realised, within fifteen (15) days of the conclusion of the Conference, via UPI, subject to verification and approval by the Founders.</p></li>
            <li class="legal-clause-item"><span class="legal-num">41.</span><p class="legal-text">The position held by an OC member shall depend on the same parameters, and the final decision on the position rests with the Founders.</p></li>
          </ul>
        </div>

        <!-- Section 12 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">12</span>
            <h4 class="legal-card-title">Referral, Attribution &amp; Revenue Tracking</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">42.</span><p class="legal-text">Resolve shall maintain an official referral and revenue attribution system for Resolve 2.0 (“Referral System”), which shall operate exclusively through unique referral codes issued by Resolve to authorised Secretariat Members and, where approved by the Founders, OC members.</p></li>
            <li class="legal-clause-item"><span class="legal-num">43.</span><p class="legal-text">Each Referral Code is exclusively assigned to one member for the duration of Resolve 2.0 and is the sole mechanism for attributing eligible revenue-generating transactions. No member may claim attribution on the basis of verbal communication, personal correspondence, screenshots, conversations, introductions or any other evidence where the transaction was not recorded against the member’s valid Referral Code, except where the Founders determine that an administrative or technical error occurred.</p></li>
            <li class="legal-clause-item"><span class="legal-num">44.</span><p class="legal-text">A delegate or OC registration made using a valid Referral Code shall be attributed exclusively to the member associated with that code. Each registration may carry only one Referral Code, and once recorded the attribution is final and shall not be transferred except where the Founders determine it resulted from a technical error, fraudulent activity or other material irregularity. A registration completed without a valid Referral Code remains unattributed.</p></li>
            <li class="legal-clause-item"><span class="legal-num">45.</span><p class="legal-text">For sponsorships and stalls, the member must first register the prospective sponsor or stall opportunity through the official Resolve system under their Referral Code. Where the sponsorship or stall is finalised and the funds are actually received by Resolve, the revenue shall be attributed to the Referral Code under which the opportunity was officially recorded, subject to verification by the Founders. Where the same sponsor or stall holder is recorded under more than one Referral Code, the Founders shall determine the valid attribution based primarily on the official Referral System records.</p></li>
            <li class="legal-clause-item"><span class="legal-num">46.</span><p class="legal-text">Social pass revenue shall be attributed exclusively through Referral Codes. A social pass purchased using a valid Referral Code shall be attributed to the member associated with that code, and each transaction may be attributed to only one Referral Code.</p></li>
            <li class="legal-clause-item"><span class="legal-num">47.</span><p class="legal-text">Each eligible transaction shall have only one Referral Code. The same revenue shall not be attributed to multiple members or counted more than once, and no member may substitute, add or change a Referral Code after a transaction has been recorded merely to obtain or increase remuneration.</p></li>
            <li class="legal-clause-item"><span class="legal-num">48.</span><p class="legal-text">A Referral Code establishes attribution but does not by itself create an entitlement to remuneration. Revenue counts only when the amount has actually been received and retained by Resolve. Registrations, leads, commitments, invoices, verbal confirmations, promised sponsorships and pending stall bookings are not realised revenue. Any amount refunded, reversed, cancelled or otherwise not retained by Resolve shall be excluded or deducted.</p></li>
            <li class="legal-clause-item">
              <span class="legal-num">49.</span>
              <div class="legal-text">
                The Referral System shall maintain records including, where applicable:
                <ul class="legal-sublist">
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(a)</span><span>the Referral Code used;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(b)</span><span>the member to whom the Referral Code was issued;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(c)</span><span>the relevant delegate, OC registration, sponsor, stall or social pass transaction;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(d)</span><span>the transaction or registration identification number;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(e)</span><span>the date and time at which the Referral Code was recorded;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(f)</span><span>the amount received by Resolve;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(g)</span><span>the payment status; and</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(h)</span><span>any refund, reversal, cancellation or administrative correction.</span></li>
                </ul>
              </div>
            </li>
            <li class="legal-clause-item"><span class="legal-num">50.</span><p class="legal-text">Such records shall be the primary official record for determining attribution and Contribution to Revenue. Where multiple Referral Codes are recorded for the same transaction, only one shall be recognised, as determined by the Founders in their sole discretion. No member is entitled to remuneration merely because they claim to have introduced, contacted or assisted a delegate, sponsor, stall holder or other party where another member’s Referral Code has been validly recorded.</p></li>
            <li class="legal-clause-item">
              <span class="legal-num">51.</span>
              <div class="legal-text">
                A member shall not:
                <ul class="legal-sublist">
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(a)</span><span>use another member’s Referral Code without authorisation;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(b)</span><span>permit another person to use their Referral Code for a transaction that was not generated through their legitimate efforts;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(c)</span><span>knowingly provide or enter an incorrect Referral Code;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(d)</span><span>manipulate, duplicate, alter or interfere with Referral System records;</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(e)</span><span>attempt to transfer a transaction from one Referral Code to another for the purpose of obtaining remuneration; or</span></li>
                  <li class="legal-sublist-item"><span class="legal-sub-tag">(f)</span><span>otherwise engage in conduct intended to improperly increase their recorded Contribution to Revenue.</span></li>
                </ul>
              </div>
            </li>
            <li class="legal-clause-item"><span class="legal-num">52.</span><p class="legal-text">Any such conduct may constitute a breach of these Terms &amp; Conditions and may result in the withholding, reduction or forfeiture of unpaid remuneration and removal from the OC.</p></li>
            <li class="legal-clause-item"><span class="legal-num">53.</span><p class="legal-text">The Founders shall have the sole authority to correct Referral System records where there is a demonstrated technical error, duplicate entry, fraudulent entry, unauthorised use of a Referral Code or other material administrative irregularity. Any such correction shall be recorded in the official records, and except for such correction a recorded Referral Code shall be treated as final.</p></li>
            <li class="legal-clause-item"><span class="legal-num">54.</span><p class="legal-text">Following the Conference and verification of records, Revenue-Linked Remuneration = 8% × Net Realised Revenue Attributed to the Member’s Referral Code. The same revenue shall not be included more than once, and the final calculation is subject to verification and approval by the Founders before payment.</p></li>
          </ul>
        </div>

        <!-- Section 13 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">13</span>
            <h4 class="legal-card-title">Force Majeure</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">55.</span><p class="legal-text">Neither Resolve nor the Founders shall be liable for any failure or delay in performing their obligations, including the payment of remuneration, where such failure or delay results from events beyond their reasonable control, including failure or cancellation of the Conference, rain or adverse weather, natural disasters, fire, flood, earthquake, epidemic or pandemic, war, riots, civil unrest, terrorism, government orders or restrictions, venue unavailability, strikes, and failure of utilities or communication networks.</p></li>
            <li class="legal-clause-item"><span class="legal-num">56.</span><p class="legal-text">If such an event causes the Conference to be cancelled, abandoned or materially curtailed, no remuneration shall be payable, and the OC member shall have no claim against Resolve or the Founders for any expenses, time or effort incurred.</p></li>
            <li class="legal-clause-item"><span class="legal-num">57.</span><p class="legal-text">If the Conference is merely postponed, these Terms &amp; Conditions shall continue to apply to the rescheduled Conference unless the Founders decide otherwise.</p></li>
          </ul>
        </div>

        <!-- Section 14 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">14</span>
            <h4 class="legal-card-title">Applicability, General &amp; Acceptance</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">58.</span><p class="legal-text">These Terms &amp; Conditions, and every term, responsibility, remuneration, position and right set out in them, apply only to Resolve 2.0, to be held on 26 and 27 December 2026 at Northfield International School, Hyderabad. They do not extend to any previous or future edition of Resolve MUN.</p></li>
            <li class="legal-clause-item"><span class="legal-num">59.</span><p class="legal-text">These Terms &amp; Conditions record an understanding of voluntary engagement and do not create an employment relationship, partnership or agency. An OC member has no authority to bind Resolve to any contract or financial commitment without the written approval of the Founders.</p></li>
            <li class="legal-clause-item"><span class="legal-num">60.</span><p class="legal-text">These Terms &amp; Conditions are governed by the laws of India. Any dispute shall first be attempted to be resolved amicably, failing which the courts at Hyderabad shall have jurisdiction.</p></li>
            <li class="legal-clause-item"><span class="legal-num">61.</span><p class="legal-text">By accepting an OC position, the member confirms that they have read, understood, and agreed to these Terms &amp; Conditions.</p></li>
          </ul>
        </div>
      </div>

      <!-- 3. PRIVACY POLICY -->
      <div id="termsPrivacyContent" style="display: none;">
        <div class="legal-preamble-card">
          <strong style="color: #ffffff; display: block; margin-bottom: 4px; font-size: 13px;">Privacy Policy · Resolve MUN 2.0</strong>
          This Privacy Policy explains how Resolve MUN 2.0 (the “Conference”) collects, uses, stores, discloses and otherwise processes personal information when individuals visit the Resolve MUN website, register for or participate in the Conference, apply to join the Organizing Committee, communicate with the Secretariat, or otherwise interact with official Conference channels.
          <div style="margin-top: 8px; font-size: 11.5px; color: rgba(255,255,255,0.45); font-family: monospace;">
            Effective Date: 5 November 2026 · Last Updated: 5 November 2026 · Privacy Contact: Niveditt Basrani (resolve.mun@gmail.com)
          </div>
        </div>

        <!-- Section 1 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">01</span>
            <h4 class="legal-card-title">Scope &amp; Application</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">1.1.</span><p class="legal-text">This Privacy Policy applies to personal information processed in connection with Resolve MUN 2.0, scheduled to be held on 26 and 27 December 2026 at Northfield International School, Hyderabad, Telangana, India.</p></li>
            <li class="legal-clause-item"><span class="legal-num">1.2.</span><p class="legal-text">It applies to delegates, prospective delegates, parents or guardians, Organizing Committee members, applicants, Executive Board members, volunteers, sponsors, guests, website visitors and individuals who communicate with Resolve through its official channels.</p></li>
            <li class="legal-clause-item"><span class="legal-num">1.3.</span><p class="legal-text">This Policy should be read together with the applicable Delegate Terms &amp; Conditions, Organizing Committee Terms &amp; Conditions, registration notices and any specific consent request presented at the point of collection. If a specific notice explains a particular processing activity in greater detail, that notice will apply to that activity to the extent of any inconsistency.</p></li>
            <li class="legal-clause-item"><span class="legal-num">1.4.</span><p class="legal-text">This Policy concerns personal information. It does not govern third-party websites, platforms or services that Resolve does not own or control, even where links to those services appear on the Resolve website.</p></li>
          </ul>
        </div>

        <!-- Section 2 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">02</span>
            <h4 class="legal-card-title">Information We May Collect</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">2.1.</span><p class="legal-text"><strong>Registration and identity information:</strong> name, age or date of birth, school or institution, grade or academic level, contact details, city, country, identification or verification details where required, and information submitted through delegate or OC application forms.</p></li>
            <li class="legal-clause-item"><span class="legal-num">2.2.</span><p class="legal-text"><strong>Parent or guardian information:</strong> where a participant is under 18, we may collect the name and contact details of a parent or legal guardian and information necessary to record or verify parental or guardian permission.</p></li>
            <li class="legal-clause-item"><span class="legal-num">2.3.</span><p class="legal-text"><strong>Conference information:</strong> committee and portfolio preferences, allocations, delegation details, research submissions, participation records, attendance, award-related information, accommodation or accessibility requests voluntarily disclosed, and communications with the Secretariat or Executive Board.</p></li>
            <li class="legal-clause-item"><span class="legal-num">2.4.</span><p class="legal-text"><strong>Organizing Committee information:</strong> department and role, application responses, assigned responsibilities, availability, performance and contribution records, referral code information, and records needed to calculate or verify any remuneration described in the OC Terms &amp; Conditions.</p></li>
            <li class="legal-clause-item"><span class="legal-num">2.5.</span><p class="legal-text"><strong>Payment and transaction information:</strong> registration status, amount, date, transaction reference, payment confirmation, refund or reversal status, and related accounting records. Payments may be processed by an external payment service provider. Resolve should not collect or retain full card numbers, card security codes, UPI PINs, passwords or other payment authentication credentials.</p></li>
            <li class="legal-clause-item"><span class="legal-num">2.6.</span><p class="legal-text"><strong>Referral and sponsorship information:</strong> referral codes, attribution records, sponsor or stall enquiries, transaction identifiers, and records of amounts actually received where relevant to Conference administration and OC remuneration.</p></li>
            <li class="legal-clause-item"><span class="legal-num">2.7.</span><p class="legal-text"><strong>Media and communications:</strong> photographs, video or audio recordings taken at Conference activities, messages, emails, feedback, complaints, enquiries and other information individuals choose to provide.</p></li>
            <li class="legal-clause-item"><span class="legal-num">2.8.</span><p class="legal-text"><strong>Technical information:</strong> when you visit the website, the website host or service providers may process technical data such as IP address, browser and device information, pages requested, access times, approximate location derived from network information, and diagnostic or security logs. The precise information collected depends on the website configuration and service providers.</p></li>
          </ul>
        </div>

        <!-- Section 3 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">03</span>
            <h4 class="legal-card-title">How We Use Personal Information</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">3.1.</span><p class="legal-text">We may use personal information to receive and administer registrations and applications; verify eligibility and identity; communicate with participants and guardians; allocate committees and portfolios; organise schedules, sessions and venue access; manage attendance; and provide Conference services.</p></li>
            <li class="legal-clause-item"><span class="legal-num">3.2.</span><p class="legal-text">We may use information to administer the Organizing Committee, assign and review responsibilities, maintain internal records, manage referral codes, attribute eligible transactions, verify revenue and calculate remuneration in accordance with the OC Terms &amp; Conditions.</p></li>
            <li class="legal-clause-item"><span class="legal-num">3.3.</span><p class="legal-text">We may process transaction information to confirm payments, reconcile accounts, address payment disputes, administer refunds or adjustments where applicable, prevent fraud and maintain financial records.</p></li>
            <li class="legal-clause-item"><span class="legal-num">3.4.</span><p class="legal-text">We may use communications and feedback to respond to enquiries, resolve complaints, enforce Conference rules, investigate misconduct, protect participant safety and improve future editions of Resolve MUN.</p></li>
            <li class="legal-clause-item"><span class="legal-num">3.5.</span><p class="legal-text">Photographs and recordings may be used for Conference documentation, reporting, archival purposes and promotional materials on official Resolve channels. Where required, we will seek the appropriate permission or consent, including from a parent or guardian for a participant who is a child. A participant may raise a media-related concern using the contact details in Clause 14.</p></li>
            <li class="legal-clause-item"><span class="legal-num">3.6.</span><p class="legal-text">We may use technical information to operate, maintain, secure and troubleshoot the website, detect abuse, protect accounts and systems, and understand website performance where the relevant tools are enabled.</p></li>
            <li class="legal-clause-item"><span class="legal-num">3.7.</span><p class="legal-text">We will not knowingly use personal information for a purpose materially unrelated to the purpose for which it was collected without providing any notice or obtaining any consent required by applicable law.</p></li>
          </ul>
        </div>

        <!-- Section 4 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">04</span>
            <h4 class="legal-card-title">Sharing &amp; Disclosure</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">4.1.</span><p class="legal-text">Access to personal information within Resolve is limited to the Founders, Secretariat, authorised OC members and other persons who reasonably require the information to perform an assigned Conference function. Access should be limited to the information necessary for that function.</p></li>
            <li class="legal-clause-item"><span class="legal-num">4.2.</span><p class="legal-text">We may share relevant information with designated venue personnel, event service providers, website hosting and form providers, communication platforms, payment processors, technology providers, photographers or media personnel, and professional advisers, where their involvement is reasonably necessary for Conference operations or the purposes described in this Policy.</p></li>
            <li class="legal-clause-item"><span class="legal-num">4.3.</span><p class="legal-text">We may disclose information to a parent or guardian where appropriate for a participant under 18, or to an educational institution where necessary for a legitimate Conference, safety or disciplinary matter and permitted by applicable law.</p></li>
            <li class="legal-clause-item"><span class="legal-num">4.4.</span><p class="legal-text">We may disclose information where required by law, court order, governmental authority or lawful request, or where reasonably necessary to protect the safety, rights or property of participants, Resolve, the venue or another person.</p></li>
            <li class="legal-clause-item"><span class="legal-num">4.5.</span><p class="legal-text">We do not intend to sell personal information to third parties. Where a service provider processes information on our behalf, it should use that information only for the agreed service and subject to appropriate confidentiality and security obligations.</p></li>
            <li class="legal-clause-item"><span class="legal-num">4.6.</span><p class="legal-text">Some service providers may process or store information on servers located outside India. Where this occurs, any transfer will be subject to applicable Indian law and relevant restrictions or safeguards.</p></li>
          </ul>
        </div>

        <!-- Section 5 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">05</span>
            <h4 class="legal-card-title">Children &amp; Parental or Guardian Permission</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">5.1.</span><p class="legal-text">Resolve MUN may receive registrations from individuals under 18 years of age. Such individuals must have the permission of a parent or legal guardian to participate, as required by the Delegate Terms &amp; Conditions.</p></li>
            <li class="legal-clause-item"><span class="legal-num">5.2.</span><p class="legal-text">Where required by applicable law, Resolve will obtain verifiable parental or guardian consent before processing a child’s personal data. We will not knowingly undertake processing of a child’s personal data in a manner prohibited by applicable law.</p></li>
            <li class="legal-clause-item"><span class="legal-num">5.3.</span><p class="legal-text">A parent or legal guardian may contact Resolve to ask about the personal information associated with the child, request correction or deletion where legally available, or raise a concern about the child’s information or use of media.</p></li>
            <li class="legal-clause-item"><span class="legal-num">5.4.</span><p class="legal-text">Parents and guardians should avoid submitting information about a child that is not requested or reasonably necessary for registration, safety or Conference administration.</p></li>
          </ul>
        </div>

        <!-- Section 6 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">06</span>
            <h4 class="legal-card-title">Cookies &amp; Similar Technologies</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">6.1.</span><p class="legal-text">The website may use cookies, session identifiers or similar technologies that are necessary for website functionality, security, form operation or user preferences. If analytics or advertising technologies are enabled, they may collect information about how visitors use the website.</p></li>
            <li class="legal-clause-item"><span class="legal-num">6.2.</span><p class="legal-text">The exact cookies and technologies used depend on the website’s configuration and third-party integrations. Resolve should identify the active tools and provide any consent or preference controls required by applicable law.</p></li>
            <li class="legal-clause-item"><span class="legal-num">6.3.</span><p class="legal-text">You may be able to control cookies through your browser settings. Disabling certain cookies may affect the availability or operation of some website features.</p></li>
          </ul>
        </div>

        <!-- Section 7 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">07</span>
            <h4 class="legal-card-title">Data Retention</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">7.1.</span><p class="legal-text">We retain personal information only for as long as reasonably necessary for the purposes described in this Policy, including Conference administration, participant safety, financial reconciliation, referral attribution, dispute handling, recordkeeping and compliance with legal obligations.</p></li>
            <li class="legal-clause-item"><span class="legal-num">7.2.</span><p class="legal-text">Different categories of information may be retained for different periods. Payment and accounting records may need to be retained for longer than routine enquiries or temporary application data. Media selected for archival or promotional use may remain available on official channels unless removal is appropriate and legally required.</p></li>
            <li class="legal-clause-item"><span class="legal-num">7.3.</span><p class="legal-text">When personal information is no longer required, Resolve will take reasonable steps to delete it, anonymise it or otherwise dispose of it securely, subject to applicable law and legitimate recordkeeping requirements.</p></li>
          </ul>
        </div>

        <!-- Section 8 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">08</span>
            <h4 class="legal-card-title">Security &amp; Confidentiality</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">8.1.</span><p class="legal-text">Resolve will take reasonable measures, appropriate to the nature of the information and the circumstances of processing, to protect personal information against unauthorised access, disclosure, alteration, loss or misuse.</p></li>
            <li class="legal-clause-item"><span class="legal-num">8.2.</span><p class="legal-text">Such measures may include limiting access to authorised persons, using access controls and password protection, maintaining appropriate service-provider arrangements, and securely disposing of information when it is no longer required.</p></li>
            <li class="legal-clause-item"><span class="legal-num">8.3.</span><p class="legal-text">No website, online transmission or storage system can be guaranteed to be completely secure. Participants should use official channels, avoid sharing passwords or payment credentials, and promptly report suspected misuse or unauthorised disclosure.</p></li>
            <li class="legal-clause-item"><span class="legal-num">8.4.</span><p class="legal-text">If a personal data breach occurs, Resolve will take appropriate steps to investigate, contain and address it, and provide notices or reports to affected individuals or authorities where required by applicable law.</p></li>
          </ul>
        </div>

        <!-- Section 9 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">09</span>
            <h4 class="legal-card-title">Your Choices &amp; Privacy Requests</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">9.1.</span><p class="legal-text">Subject to applicable law, an individual may request information about personal data processed by Resolve, seek correction or updating of inaccurate information, request erasure where retention is no longer necessary or legally required, withdraw consent where processing is based on consent, and raise a grievance concerning the handling of personal information.</p></li>
            <li class="legal-clause-item"><span class="legal-num">9.2.</span><p class="legal-text">A request should be sent using the contact details in Clause 14 and should identify the individual and the request with sufficient detail for Resolve to locate the relevant records. Resolve may seek reasonable information to verify the requester’s identity or authority, particularly where the request concerns a child.</p></li>
            <li class="legal-clause-item"><span class="legal-num">9.3.</span><p class="legal-text">Withdrawal of consent does not affect processing already carried out before withdrawal. It may also affect Resolve’s ability to provide a registration, service or Conference function that depends on the relevant information.</p></li>
            <li class="legal-clause-item"><span class="legal-num">9.4.</span><p class="legal-text">Resolve will review and respond to requests within the period required by applicable law. Certain information may need to be retained where required by law, for accounting, safety, dispute resolution or the establishment or defence of legal claims.</p></li>
          </ul>
        </div>

        <!-- Section 10 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">10</span>
            <h4 class="legal-card-title">Third-Party Websites &amp; Services</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">10.1.</span><p class="legal-text">The Resolve website or official communications may contain links to third-party websites, registration tools, payment pages, social media platforms or other external services. Those services operate under their own privacy policies and terms.</p></li>
            <li class="legal-clause-item"><span class="legal-num">10.2.</span><p class="legal-text">Resolve is not responsible for the privacy, security, content or practices of third-party services that it does not control. Individuals should review the relevant third-party privacy notices before submitting information through those services.</p></li>
          </ul>
        </div>

        <!-- Section 11 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">11</span>
            <h4 class="legal-card-title">Changes to this Policy</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">11.1.</span><p class="legal-text">Resolve may revise this Privacy Policy to reflect changes in Conference operations, website functionality, service providers or applicable law.</p></li>
            <li class="legal-clause-item"><span class="legal-num">11.2.</span><p class="legal-text">The updated version will be published on the Resolve MUN website with a revised “Last Updated” date. Where a change materially affects how personal information is processed, Resolve will provide any additional notice or seek any consent required by applicable law.</p></li>
          </ul>
        </div>

        <!-- Section 12 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">12</span>
            <h4 class="legal-card-title">Governing Law</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">12.1.</span><p class="legal-text">This Privacy Policy is governed by the laws of India. Subject to applicable data protection law and the jurisdiction of any competent statutory authority, courts at Hyderabad, Telangana shall have jurisdiction over disputes arising in connection with this Policy.</p></li>
          </ul>
        </div>

        <!-- Section 13 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">13</span>
            <h4 class="legal-card-title">Relationship with Conference Terms &amp; Conditions</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">13.1.</span><p class="legal-text">This Privacy Policy explains personal information practices and is not a substitute for the Delegate Terms &amp; Conditions or Organizing Committee Terms &amp; Conditions. Those documents continue to govern participation, conduct, responsibilities, remuneration, disciplinary matters and other Conference-specific obligations.</p></li>
            <li class="legal-clause-item"><span class="legal-num">13.2.</span><p class="legal-text">If a provision of the Terms &amp; Conditions addresses a matter unrelated to personal information, that provision remains governed by the relevant Terms &amp; Conditions. Personal information will be handled in accordance with this Policy and applicable law.</p></li>
          </ul>
        </div>

        <!-- Section 14 -->
        <div class="legal-card">
          <div class="legal-card-header">
            <span class="legal-badge">14</span>
            <h4 class="legal-card-title">Contact &amp; Grievances</h4>
          </div>
          <ul class="legal-clause-list">
            <li class="legal-clause-item"><span class="legal-num">14.1.</span><p class="legal-text">Questions, privacy requests, complaints or concerns about this Policy may be submitted to Resolve using the contact details below:
              <br/><br/>
              <strong>Privacy Contact / Grievance Officer:</strong> Niveditt Basrani<br/>
              <strong>Email:</strong> <a href="mailto:resolve.mun@gmail.com" style="color: #ffffff; text-decoration: underline;">resolve.mun@gmail.com</a><br/>
              <strong>Website:</strong> <a href="https://resolvemun.in/" target="_blank" rel="noopener noreferrer" style="color: #ffffff; text-decoration: underline;">https://resolvemun.in/</a><br/>
              <strong>Organising Location:</strong> Hyderabad, Telangana, India
            </p></li>
            <li class="legal-clause-item"><span class="legal-num">14.2.</span><p class="legal-text">Please include “Privacy Request – Resolve MUN 2.0” in the subject line of an email. Do not send passwords, UPI PINs, full card details or other sensitive authentication credentials.</p></li>
          </ul>
        </div>
      </div>

      <!-- Legal Footer Contact -->
      <div class="legal-footer-contact">
        <p style="margin: 0; font-size: 12.5px; color: rgba(255, 255, 255, 0.55); line-height: 1.5;">
          Official Legal Documentation · Resolve Model United Nations 2.0 · Hyderabad · Direct contact: <a href="mailto:resolve.mun@gmail.com" style="color: #ffffff; text-decoration: underline;">resolve.mun@gmail.com</a>
        </p>
      </div>
    </div>
  </div>
</div>


<div class="committee-prompt" id="committeePrompt" aria-hidden="true">
  <div class="committee-prompt__text">
    CHOOSE YOUR COMMITTEE
    <span class="committee-prompt__subtext">Background guides are live</span>
  </div>
</div>

<!-- COUNTDOWN -->
<div id="countdown" class="reveal">
  <span class="countdown-label" id="cd-label">Conference Opens In</span>
  <div class="countdown-live-banner" id="cd-live-banner" style="display: none;">
    <span class="countdown-live-dot"></span>
    <span class="countdown-live-text">RESOLVE IS HAPPENING RIGHT NOW</span>
  </div>
  <div class="countdown-units-wrapper" id="cd-units">
    <div class="countdown-unit">
      <span class="countdown-num" id="cd-days">--</span>
      <span class="countdown-unit-label">Days</span>
    </div>
    <span class="countdown-sep">:</span>
    <div class="countdown-unit">
      <span class="countdown-num" id="cd-hours">--</span>
      <span class="countdown-unit-label">Hours</span>
    </div>
    <span class="countdown-sep">:</span>
    <div class="countdown-unit">
      <span class="countdown-num" id="cd-mins">--</span>
      <span class="countdown-unit-label">Minutes</span>
    </div>
    <span class="countdown-sep">:</span>
    <div class="countdown-unit">
      <span class="countdown-num" id="cd-secs">--</span>
      <span class="countdown-unit-label">Seconds</span>
    </div>
  </div>
</div>

<!-- ABOUT -->
<section id="about">
<div class="about-inner">
  <div class="about-visual reveal">
    <div class="emblem-wrapper">
      <div class="logo-halo"></div>
      <img src="/images/Logo.svg" alt="Resolve MUN 2026 Emblem - Symbol of Excellence and Diplomacy" class="emblem-main">
      <div class="about-particles">
        <div class="about-particle" style="top: 20%; left: 10%; animation-delay: 0s;"></div>
        <div class="about-particle" style="top: 80%; left: 30%; animation-delay: 2s;"></div>
        <div class="about-particle" style="top: 50%; left: 80%; animation-delay: 4s;"></div>
        <div class="about-particle" style="top: 10%; left: 60%; animation-delay: 6s;"></div>
        <div class="about-particle" style="top: 90%; left: 70%; animation-delay: 8s;"></div>
      </div>
    </div>
    
    <div class="about-stat-grid">
      <div class="about-stat">
        <span class="num">250+</span>
        <div class="stat-divider"></div>
        <span class="desc">Delegates</span>
      </div>
      <div class="about-stat">
        <span class="num">6</span>
        <div class="stat-divider"></div>
        <span class="desc">Committees</span>
      </div>
      <div class="about-stat cash-rewards-stat">
        <span class="num" id="aboutCashpoolNum">TBA</span>
        <div class="stat-divider"></div>
        <span class="desc">Total Cash Prize</span>
      </div>
      <div class="about-stat">
        <span class="num">2</span>
        <div class="stat-divider"></div>
        <span class="desc">Days of Diplomacy</span>
      </div>
    </div>
  </div>

  <div class="reveal reveal-delay-2 about-content">
    <div class="section-label">About the Conference</div>
    <h2 class="section-title">WHERE DIPLOMACY<br>MEETS <span class="title-accent">AMBITION</span></h2>
    <div class="title-line-divider"></div>
    
    <p class="section-body">Resolve MUN is not just a conference — it is an arena where the next generation of Hyderabad's leaders converge to debate, deliberate, and drive change. Built on the pillars of intellectual rigor and diplomatic excellence, Resolve MUN challenges delegates to engage with the city's and the world's most pressing issues.</p>
    <p class="section-body">From crisis committees that demand split-second decisions to general assemblies that require sweeping coalition-building, every moment at Resolve MUN is designed to forge leaders of consequence.</p>
  </div>
</div>
</section>

<div class="glow-line"></div>

<!-- SECRETARY-GENERAL'S LETTER -->
<section id="letter" class="reveal">
  <!-- Interactive Monochrome Wave Shader Backdrop -->
  <div class="letter-shader-backdrop">
    <canvas id="letterShaderCanvas" class="letter-shader-canvas"></canvas>
    <div class="letter-noise-overlay"></div>
  </div>

  <div class="letter-inner">
    <div class="section-label reveal letter-section-label">Secretary-General's Letter</div>
    <h2 class="section-title reveal letter-section-title">A Letter from the Secretary-General</h2>
    
    <article class="letter-container reveal reveal-delay-2" aria-label="Letter from the Secretary-General">
      <div class="letter-content">
        <p class="letter-salutation">Dear Delegates,</p>

        <p class="letter-lead">
          It gives me immense pleasure to welcome you to Resolve MUN.
        </p>

        <p class="letter-first">
          Having spent a considerable part of my journey within the Model United Nations circuit, I have come to realise that MUN is an experience that extends far beyond committee rooms, draft resolutions and the pursuit of accolades. It is an exercise in understanding perspectives different from our own, engaging with questions that rarely have straightforward answers, and learning to navigate disagreements with both conviction and humility.
        </p>

        <p>
          Resolve MUN is an endeavour that represents much more than the coming together of delegates for a few days of deliberation. It is a reflection of an ambition to create an experience that challenges convention, encourages intellectual curiosity and sets a meaningful standard for what a Model United Nations conference can aspire to be. We envision Resolve as a platform where the quality of discourse is matched by the depth of thought behind it, where questions are welcomed rather than avoided, and where every individual is afforded the opportunity to contribute meaningfully to the conversations that unfold. It is our endeavour to create an environment that does not merely accommodate diverse perspectives but actively encourages their exchange.
        </p>

        <p>
          Over the years, having experienced conferences in various capacities as a delegate, an Executive Board member and an organiser, I have come to appreciate that the true value of a conference is not measured solely by its scale, the number of committees it hosts or the accolades it distributes. It is measured by the experiences it creates, the conversations it facilitates and, most importantly, the people it brings together. At Resolve, we hope to bring together individuals who are willing to question established narratives, defend their convictions and engage with ideas that may fundamentally challenge their own. We hope that every committee becomes more than an exercise in procedure and every debate becomes an opportunity to think beyond the obvious.
        </p>

        <p class="letter-emphasis">
          However, there is one thing I sincerely hope you carry with you throughout this conference. Strive to be a good person before striving to be a good delegate.
        </p>

        <p>
          In a circuit that often places considerable emphasis on awards, recognition and competitive excellence, it is easy to lose sight of what makes this experience meaningful in the first place. Research, rhetoric, negotiation and diplomacy are valuable skills, but they mean very little without the character to accompany them. Be gracious in victory, composed in disagreement and considerate of those around you. Challenge arguments without diminishing the individuals presenting them. Recognise that the person sitting across the committee table is not your adversary outside it. An award may recognise your performance in a committee, but it is your conduct that leaves a lasting impression on the people you encounter. If Resolve manages to leave you with anything beyond the experience of a conference, I hope it is a greater appreciation for empathy, humility and the responsibility that comes with having a voice.
        </p>

        <p>
          I hope you approach this conference with an open mind and an eagerness to learn. Do not be afraid to question established narratives, venture beyond conventional arguments or engage with perspectives that challenge your own. Equally, do not measure the success of your experience by the outcome of a committee alone. Some of the most valuable lessons in MUN are learnt in moments that never make it into an award citation.
        </p>

        <p>
          As we begin this edition, I hope Resolve MUN becomes more than a conference you attend and eventually leave behind. I hope it becomes an experience you look back upon with fondness, a platform that challenges the way you think and an environment in which you find people, ideas and conversations worth remembering.
        </p>

        <p class="letter-conclusion">
          Welcome to Resolve MUN. It is our privilege to have you with us, and I look forward to everything we will accomplish together.
        </p>
      </div>

      <div class="letter-signature-block">
        <p class="letter-signoff">Warm regards,</p>
        <div class="letter-founder-info">
          <div class="founder-sig-name">Vibhav Reddy,</div>
          <div class="founder-sig-role">Secretary-General, Resolve MUN</div>
        </div>
      </div>

      <div class="letter-footnote">
        <span>resolvemun.in</span>
        <span>Hyderabad · India</span>
      </div>
    </article>
  </div>
</section>

<div class="glow-line"></div>

<!-- COMMITTEES_PLACEHOLDER -->

<div class="glow-line"></div>

<!-- VENUE -->
<section id="venue" class="reveal">
  <div class="venue-inner">
    <div class="venue-header text-center reveal">
      <div class="section-label" style="justify-content: center; margin: 0 auto 12px auto;">Official Venue</div>
      <h2 class="section-title" id="venueSectionTitle" style="text-align: center; margin-bottom: 12px;">NORTHFIELD INTERNATIONAL SCHOOL</h2>
      <p class="section-body" style="max-width: 720px; margin: 0 auto 36px auto;">
        Hyderabad's premier institutional campus on Devarayamjal Road, Kompally — purpose-built with world-class facilities, state-of-the-art committee chambers, and an expansive plenary hall.
      </p>
    </div>

    <!-- Exact Location on Maps (Single Centered Card until Campus Photo is Provided) -->
    <div class="venue-split-grid" style="grid-template-columns: 1fr; max-width: 760px; margin: 0 auto;">
      <!-- EXACT LOCATION ON MAPS -->
      <div class="venue-map-card reveal reveal-delay-2">
        <div class="venue-map-header">
          <div class="venue-map-meta">
            
            <span class="venue-landmark-text" id="venueLandmarkText">Devarayamjal Road &bull; Kompally</span>
          </div>
          <span class="venue-city-code">HYD · 500078</span>
        </div>

        <!-- Extended Interactive Dark Google Maps Embed -->
        <div class="venue-map-frame">
          <iframe
            id="venueMapIframe"
            src="https://maps.google.com/maps?q=Northfield+International+School+Kompally+Hyderabad+500078&t=&z=15&ie=UTF8&iwloc=&output=embed"
            class="venue-map-iframe"
            allowfullscreen=""
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            title="Northfield International School Google Map Location"
          ></iframe>
        </div>

        <!-- Address & Action Block -->
        <div class="venue-address-block">
          <div class="venue-address-content">
            <div class="venue-pin-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
            </div>
            <div class="venue-address-text">
              <strong id="venueAddressText">BMR Towers, H.No. 8-95/2, Devarayamjal Road, Kompally, Hyderabad, Telangana 500078</strong>
              <span class="venue-landmark-sub">Northfield International School · Devarayamjal, near Kompally / Shamirpet.</span>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="venue-actions-row">
            <a
              id="venueMapLink"
              href="https://www.google.com/maps/search/?api=1&query=Northfield+International+School+Devarayamjal+Road+Kompally+Hyderabad+500078"
              target="_blank"
              rel="noopener noreferrer"
              class="venue-nav-btn venue-nav-btn--primary"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
              </svg>
              <span>Get Directions on Maps</span>
            </a>

            <button
              type="button"
              class="venue-nav-btn venue-nav-btn--secondary"
              onclick="window.copyVenueAddress && window.copyVenueAddress()"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
              <span>Copy Address</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<div class="glow-line"></div>

<!-- SECRETARIAT_PLACEHOLDER -->

<!-- SPONSORS -->
<section id="sponsors">
  <div class="sponsors-inner reveal" style="text-align: center;">
    <div class="section-label" style="justify-content: center; margin-bottom: 20px;">
      Partners & Sponsors
    </div>
    
    <h2 class="section-title" style="text-align: center; margin-bottom: 40px;">BECOME A PARTNER</h2>
    
    <div class="sponsors-row" style="justify-content: center; gap: 16px;">
      <div class="sponsor-slot">Sponsor</div>
      <div class="sponsor-slot">Partner</div>
      <div class="sponsor-slot">Media</div>
      <div class="sponsor-slot">Academic</div>
      <div class="sponsor-slot">Sponsor</div>
    </div>
    <div class="sponsors-contact" style="margin-top: 36px; display: flex; flex-direction: column; align-items: center; gap: 8px;">
      <div>Sponsorship &amp; Partnerships — <strong>Havish</strong> (USG Partnerships and Strategy): <a href="tel:+918367532224">+91 836 753 2224</a> &bull; <a href="https://wa.me/918367532224?text=Hi%20Havish%2C%20reaching%20out%20regarding%20Resolve%20MUN%202.0%20Partnerships" target="_blank" rel="noopener noreferrer">WhatsApp</a> &bull; <a href="mailto:resolve.mun@gmail.com">resolve.mun@gmail.com</a></div>
    </div>
  </div>
</section>

<div class="glow-line"></div>

<!-- OC APPLICATION MODAL (1:1 ORGANIZING COMMITTEE GOOGLE FORM) -->
<div class="modal-overlay" id="ocModal">
  <div class="modal-content" style="max-width: 660px; max-height: 90vh; overflow-y: auto;">
    <button class="modal-close" id="closeOcModal" aria-label="Close">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
    
    <div class="modal-header">
      <h2 class="modal-title">ORGANIZING COMMITTEE</h2>
      <span class="modal-subtitle">Applications · Edition 2.0</span>
    </div>
    
    <form id="ocRegForm" action="javascript:void(0);" novalidate>
      <!-- STEP 1: PERSONAL & CORE DETAILS -->
      <div class="form-step active" id="ocStep1">
        <div style="background: rgba(56, 189, 248, 0.06); border: 1px solid rgba(56, 189, 248, 0.22); border-radius: 10px; padding: 12px 14px; margin-bottom: 16px;">
          <p style="margin: 0; font-size: 0.78rem; color: #ffffff; font-weight: 700;">Paid Team Role · Organizing Committee</p>
          <p style="margin: 4px 0 0 0; font-size: 0.72rem; color: rgba(255,255,255,0.72); line-height: 1.45;">
            Help run Resolve MUN 2.0 behind the scenes and earn cash for every delegate you bring in with your personal OC referral code.
          </p>
        </div>

        <div class="form-group">
          <label for="ocName">Full Name <span style="color:#f87171;">*</span></label>
          <input type="text" id="ocName" name="fullName" placeholder="Enter your full name" required data-required="true" autocomplete="name">
        </div>
        
        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="ocPhone">Contact Number (WhatsApp) <span style="color:#f87171;">*</span></label>
            <input type="tel" id="ocPhone" name="phone" placeholder="10-digit mobile number" required data-required="true" minlength="10" maxlength="16" title="Please enter a valid 10-digit phone number">
          </div>
          <div>
            <label for="ocEmail">Email ID <span style="color:#f87171;">*</span></label>
            <input type="email" id="ocEmail" name="email" placeholder="you@example.com" required data-required="true" autocomplete="email">
          </div>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1.4fr 1fr; gap: 14px;">
          <div>
            <label for="ocInst">School / College / Institution <span style="color:#f87171;">*</span></label>
            <input type="text" id="ocInst" name="institution" placeholder="Enter your school or college name" required data-required="true">
          </div>
          <div>
            <label for="ocGrade">Grade / Class / Year <span style="color:#f87171;">*</span></label>
            <select id="ocGrade" name="grade" required data-required="true">
              <option value="" disabled selected>Select Grade</option>
              <option value="8th">8th</option>
              <option value="9th">9th</option>
              <option value="10th">10th</option>
              <option value="11th">11th</option>
              <option value="12th">12th</option>
              <option value="Undergraduate / College">Undergraduate / College</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="position: relative;">
          <label for="ocDob">Date of Birth <span style="color:#f87171;">*</span></label>
          <div id="ocDobMount"></div>
          <input type="text" id="ocDob" name="dob" required data-required="true" readonly tabindex="-1" style="position:absolute;opacity:0;pointer-events:none;height:1px;width:1px;bottom:0;left:0;">
        </div>

        <div class="form-group">
          <label for="ocAddress">Full Residential Address <span style="color:#f87171;">*</span></label>
          <textarea id="ocAddress" name="address" placeholder="Enter your residential address" required data-required="true" style="resize: vertical; min-height: 54px;"></textarea>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="ocInsta">Instagram Handle (Optional)</label>
            <input type="text" id="ocInsta" name="instagram" autocomplete="username" placeholder="@username">
          </div>
          <div>
            <label for="ocMunCount">Number of MUNs Attended <span style="color:#f87171;">*</span></label>
            <select id="ocMunCount" required data-required="true">
              <option value="" disabled selected>Select an option</option>
              <option value="N/A">N/A (First Timer)</option>
              <option value="1-5">1-5</option>
              <option value="6-10">6-10</option>
              <option value="11+">11 &amp; more</option>
            </select>
          </div>
        </div>

        <div class="form-sticky-footer">
          <button type="button" class="btn-next btn-full-width" onclick="nextOcStep(2)">
            Next: Choose Plan &amp; Pay
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>

      <!-- STEP 2: MOTIVATION, FEE TIER & PAYMENT -->
      <div class="form-step" id="ocStep2">
        <div class="form-group">
          <label for="ocWhy">Previous MUN / Organizing Experience <span style="color:#f87171;">*</span></label>
          <textarea id="ocWhy" placeholder="Describe your past MUN or event organizing experience (or write N/A)" required data-required="true" style="resize: vertical; min-height: 68px;"></textarea>
        </div>

        <div class="form-group">
          <label for="ocAttributes">Why do you want to join the Resolve MUN 2.0 Organizing Committee? <span style="color:#f87171;">*</span></label>
          <textarea id="ocAttributes" placeholder="Tell us what makes you well-suited for an OC role" required data-required="true" style="resize: vertical; min-height: 68px;"></textarea>
        </div>

        <div class="form-group">
          <label for="ocFeeTier">1. Choose Your OC Plan <span style="color:#f87171;">*</span></label>
          <div id="ocPlanCards" style="display: grid; grid-template-columns: 1fr; gap: 10px; margin-top: 6px;">
            <button type="button" class="oc-plan-card" data-plan-value="₹1,500 — Transport & T-Shirt Included" data-amount="1500" onclick="window.selectOcPlan && window.selectOcPlan('₹1,500 — Transport & T-Shirt Included')" style="text-align: left; padding: 13px 14px; border-radius: 12px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.14); color: #fff; cursor: pointer; transition: all 0.2s ease;">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                <span style="font-weight: 700; font-size: 0.92rem; letter-spacing: 0.01em;">Full Plan · Transport Included</span>
                <span style="font-family: var(--font-mono, monospace); font-weight: 700; font-size: 0.95rem; color: #38bdf8;">₹1,500</span>
              </div>
              <div style="margin-top: 5px; font-size: 0.72rem; color: rgba(255,255,255,0.72); display: flex; flex-wrap: wrap; gap: 6px 12px;">
                <span>✓ Bus Transport</span>
                <span>✓ Official OC T-Shirt</span>
                <span>✓ Meals &amp; ID Card</span>
              </div>
            </button>

            <button type="button" class="oc-plan-card" data-plan-value="₹1,000 — Transport Excluded (T-Shirt Included)" data-amount="1000" onclick="window.selectOcPlan && window.selectOcPlan('₹1,000 — Transport Excluded (T-Shirt Included)')" style="text-align: left; padding: 13px 14px; border-radius: 12px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.14); color: #fff; cursor: pointer; transition: all 0.2s ease;">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                <span style="font-weight: 700; font-size: 0.92rem; letter-spacing: 0.01em;">Standard Plan · No Transport</span>
                <span style="font-family: var(--font-mono, monospace); font-weight: 700; font-size: 0.95rem; color: #fff;">₹1,000</span>
              </div>
              <div style="margin-top: 5px; font-size: 0.72rem; color: rgba(255,255,255,0.68); display: flex; flex-wrap: wrap; gap: 6px 12px;">
                <span>✓ Official OC T-Shirt</span>
                <span>✓ Meals &amp; ID Card</span>
                <span style="color: rgba(248,113,113,0.85);">✕ No Transport</span>
              </div>
            </button>

            <button type="button" class="oc-plan-card" data-plan-value="₹750 — Transport & T-Shirt Excluded" data-amount="750" onclick="window.selectOcPlan && window.selectOcPlan('₹750 — Transport & T-Shirt Excluded')" style="text-align: left; padding: 13px 14px; border-radius: 12px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.14); color: #fff; cursor: pointer; transition: all 0.2s ease;">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                <span style="font-weight: 700; font-size: 0.92rem; letter-spacing: 0.01em;">Basic Plan · Meals &amp; ID Only</span>
                <span style="font-family: var(--font-mono, monospace); font-weight: 700; font-size: 0.95rem; color: #fff;">₹750</span>
              </div>
              <div style="margin-top: 5px; font-size: 0.72rem; color: rgba(255,255,255,0.68); display: flex; flex-wrap: wrap; gap: 6px 12px;">
                <span>✓ Meals &amp; ID Card</span>
                <span style="color: rgba(248,113,113,0.85);">✕ No Transport</span>
                <span style="color: rgba(248,113,113,0.85);">✕ No T-Shirt</span>
              </div>
            </button>
          </div>
          <p style="margin: 8px 0 0 0; font-size: 0.7rem; color: rgba(255,255,255,0.52);">
            Note: Conference bus transport is ONLY available on the ₹1,500 Full Plan.
          </p>
          <select id="ocFeeTier" required data-required="true" onchange="window.updateOcFeeTierUI && window.updateOcFeeTierUI(this.value)" style="position:absolute;opacity:0;pointer-events:none;height:1px;width:1px;" tabindex="-1" aria-hidden="true">
            <option value="" disabled selected>Choose your OC Plan</option>
            <option value="₹1,500 — Transport & T-Shirt Included" data-amount="1500">₹1,500 — Full Plan (Transport + T-Shirt + Meals)</option>
            <option value="₹1,000 — Transport Excluded (T-Shirt Included)" data-amount="1000">₹1,000 — Transport Excluded (T-Shirt + Meals)</option>
            <option value="₹750 — Transport & T-Shirt Excluded" data-amount="750">₹750 — Basic Plan (Transport &amp; T-Shirt Excluded)</option>
          </select>
        </div>

        <!-- OC UPI Payment Card (Always required — choose plan & pay) -->
        <div id="ocPaymentCardWrapper" class="payment-card">
          <div class="payment-qr-block">
            <span id="ocQRScanLabel" class="payment-step-indicator">2. PICK A PLAN ABOVE &amp; SCAN QR TO PAY</span>
            <div class="qr-container">
              <img id="ocPaymentQRImage" data-nosnippet src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="OC Payment QR Code" loading="lazy">
            </div>

            <!-- Direct UPI Launch Button for Mobile Users -->
            <a id="ocPayUpiMobileLink" href="upi://pay?pa=9618768589@nyes&pn=Nukala%20Sai%20Teja&am=1500&cu=INR&tn=Resolve%20MUN%202026%20OC%20Fee" class="upi-mobile-pay-btn" aria-label="Pay via UPI">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path></svg>
              <span id="ocPayUpiMobileLabel">Pay via UPI</span>
            </a>

            <div class="upi-box">
              <span id="ocUpiID">9618768589@nyes</span>
              <button type="button" class="copy-btn" onclick="copyOcUPI()" title="Copy UPI ID" aria-label="Copy UPI ID">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                <span>COPY</span>
              </button>
            </div>
            <p class="payment-verified-note">
              <span style="color: #22c55e; font-weight: 700;">✓</span> Payee: <strong class="live-upi-payee">Nukala Sai Teja</strong> &bull; OC Heads (4–7 PM): <strong>Anshu +91 891 977 9020</strong> · <strong>Devansh +91 70759 05890</strong>
            </p>
          </div>

          <div class="form-group" style="margin-top: 14px;">
            <label for="ocTxnID">2. Transaction ID / UPI UTR <span style="color:#f87171;">*</span></label>
            <input type="text" id="ocTxnID" name="transactionId" placeholder="Enter UPI UTR or Transaction ID" required data-required="true" autocomplete="off">
          </div>

          <div class="form-group">
            <label for="ocDriveLink">3. Upload Payment Screenshot <span style="color:#f87171;">*</span></label>
            <label class="file-upload-wrapper" for="ocDriveLink">
              <span class="file-upload-btn">Choose File</span>
              <span class="file-name">No file chosen</span>
              <input type="file" id="ocDriveLink" name="paymentProof" class="file-upload-input" accept="image/*,.pdf" required data-required="true">
            </label>
          </div>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <label for="ocReferral">Referral Code (Optional)</label>
            <input type="text" id="ocReferral" name="referralCode" placeholder="e.g. RES-123" autocomplete="off">
          </div>
          <div>
            <label for="ocAdditionalInfo">Additional Info (Optional)</label>
            <input type="text" id="ocAdditionalInfo" name="additionalNotes" placeholder="Any notes or questions" autocomplete="off">
          </div>
        </div>

        <p class="terms-confirmation">
          By submitting, you agree to the <a href="#" onclick="openTermsModal('oc'); return false;">OC Terms &amp; Conditions</a>.
        </p>

        <div style="height: 70px; flex-shrink: 0;" aria-hidden="true"></div>

        <div class="form-actions form-sticky-footer">
          <button type="button" class="btn-back" onclick="nextOcStep(1)">Back</button>
          <button type="submit" class="btn-next" id="ocSubmitBtn">Submit OC Application</button>
        </div>
      </div>
    </form>
  </div>
</div>

<!-- SECRETARIAT APPLICATION MODAL (1:1 GOOGLE FORM ENGINE) -->
<div class="modal-overlay" id="secModal">
  <div class="modal-content" style="max-width: 680px; max-height: 90vh; overflow-y: auto;">
    <button class="modal-close" id="closeSecModal" onclick="closeSecModal()" aria-label="Close">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
    
    <div class="modal-header">
      <h2 class="modal-title">SECRETARIAT APPLICATION</h2>
      <span class="modal-subtitle">Applications · Edition 2.0</span>
    </div>

    <!-- 3-STEP PROGRESS INDICATOR -->
    <div class="typeform-step-indicator" id="secStepIndicator" style="margin: 16px 0 20px;">
      <div class="step-pill active" id="secPill1"><span>1</span> Overview</div>
      <div class="step-divider"></div>
      <div class="step-pill" id="secPill2"><span>2</span> Personal Details</div>
      <div class="step-divider"></div>
      <div class="step-pill" id="secPill3"><span>3</span> Role &amp; Portfolio</div>
    </div>
    
    <form id="secRegForm" onsubmit="window.submitSecForm ? window.submitSecForm(event) : event.preventDefault()">
      <!-- STEP 1: BRIEFING & INVITATION (FROM GOOGLE FORM PAGE 1) -->
      <div class="form-step active" id="secStep1">
        <div style="background: #0a0a0a; border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 12px; padding: 20px; margin-bottom: 20px; line-height: 1.65;">
          <p style="font-size: 0.88rem; color: #ffffff; font-weight: 600; margin-top: 0; margin-bottom: 12px;">
            Resolve MUN is inviting motivated individuals to apply for our Secretariat for Resolve MUN 2.0.
          </p>
          <p style="font-size: 0.82rem; color: rgba(255, 255, 255, 0.8); margin-bottom: 12px;">
            As part of the Secretariat, you'll be at the core of how this conference comes together, working across areas like delegate affairs, logistics, committee management, PR and media, IT, and sponsorship outreach. You'll get hands-on experience planning and coordinating a conference for 500+ delegates, working closely with the Executive Board to make sure every committee runs smoothly, and being part of the behind-the-scenes decision-making that turns a three-day event from an idea into reality.
          </p>
          <p style="font-size: 0.82rem; color: rgba(255, 255, 255, 0.8); margin-bottom: 12px;">
            This is real responsibility, not a title. You'll be involved from the planning stage right through to execution on the ground, gaining experience in leadership, crisis management, negotiation, and large-scale event operations that goes well beyond what a typical school activity offers.
          </p>
          <p style="font-size: 0.82rem; color: rgba(255, 255, 255, 0.8); margin-bottom: 12px;">
            Prior experience in MUN or event organising is a plus, but not mandatory. What matters most is that you're motivated, reliable, and ready to put in the work.
          </p>
          <p style="font-size: 0.85rem; color: #ffffff; font-weight: 700; margin-bottom: 0;">
            If this sounds like you, we'd love to have you on board. Apply now and be part of the team building Resolve MUN 2.0.
          </p>
        </div>

        <button type="button" class="btn-next btn-full-width" style="padding: 13px 20px; font-weight: 700; letter-spacing: 0.04em;" onclick="nextSecStep(2)">
          <span>Next: Your Details</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </button>
      </div>

      <!-- STEP 2: PERSONAL DETAILS (FROM GOOGLE FORM PAGE 2) -->
      <div class="form-step" id="secStep2">
        <div style="margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,0.06);">
          <h3 style="font-size: 1.1rem; color: #ffffff; margin: 0;">Secretariat Application</h3>
          <p style="font-size: 0.75rem; color: #60a5fa; margin: 4px 0 0 0;">* Indicates required question</p>
        </div>

        <div class="form-group">
          <label for="secName">Full Name <span style="color:#f87171;">*</span></label>
          <input type="text" id="secName" name="fullName" placeholder="Enter your full name" required data-required="true">
        </div>
        
        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="secEmail">Email ID <span style="color:#f87171;">*</span></label>
            <input type="email" id="secEmail" name="email" placeholder="you@example.com" required data-required="true">
          </div>
          <div>
            <label for="secPhone">Contact Number <span style="color:#f87171;">*</span></label>
            <input type="tel" id="secPhone" name="phone" placeholder="10-digit mobile number" required data-required="true" minlength="10" maxlength="16">
          </div>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="secInsta">Instagram Handle (Optional)</label>
            <input type="text" id="secInsta" name="instagram" placeholder="@username">
          </div>
          <div>
            <label for="secSchool">School/College <span style="color:#f87171;">*</span></label>
            <input type="text" id="secSchool" name="schoolCollege" placeholder="Enter your school or college" required data-required="true">
          </div>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1.4fr 1fr; gap: 14px;">
          <div>
            <label for="secAddress">Full Residential Address</label>
            <input type="text" id="secAddress" name="residentialAddress" placeholder="Your residential address">
          </div>
          <div>
            <label for="secGrade">Grade <span style="color:#f87171;">*</span></label>
            <select id="secGrade" name="grade" required data-required="true">
              <option value="" disabled selected>Select Grade</option>
              <option value="9th">9th</option>
              <option value="10th">10th</option>
              <option value="11th">11th</option>
              <option value="12th">12th</option>
              <option value="Undergraduate">Undergraduate / College</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="position: relative;">
          <label for="secDob">Date of Birth <span style="color:#f87171;">*</span></label>
          <div id="secDobMount"></div>
          <input type="text" id="secDob" name="dob" required data-required="true" readonly tabindex="-1" style="position:absolute;opacity:0;pointer-events:none;height:1px;width:1px;bottom:0;left:0;">
        </div>

        <div class="form-group">
          <label for="secExp">Previous MUN / Leadership Experiences</label>
          <textarea id="secExp" name="previousExperiences" placeholder="List your relevant MUN or leadership roles" style="resize: vertical; min-height: 56px;"></textarea>
        </div>

        <div class="form-actions form-sticky-footer" style="margin-top: 16px;">
          <button type="button" class="btn-back" onclick="nextSecStep(1)">Back</button>
          <button type="button" class="btn-next" onclick="nextSecStep(3)">
            <span>Next: Role &amp; Experience</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>

      <!-- STEP 3: EXPERIENCE, POSITION & DRIVE UPLOADS (FROM GOOGLE FORM PAGE 3) -->
      <div class="form-step" id="secStep3">
        <div style="margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,0.06);">
          <h3 style="font-size: 1.1rem; color: #ffffff; margin: 0;">Role &amp; Experience</h3>
          <p style="font-size: 0.75rem; color: rgba(255,255,255,0.6); margin: 4px 0 0 0;">Choose a position and upload your portfolio</p>
        </div>

        <div class="form-group">
          <label for="secPosition">Which position are you applying for? <span style="color:#f87171;">*</span></label>
          <select id="secPosition" name="position" required data-required="true" style="font-size: 0.88rem; padding: 11px 14px;">
            <option value="" disabled selected>Choose a position...</option>
            <option value="Secretary General">Secretary General</option>
            <option value="Deputy Secretary-General">Deputy Secretary-General</option>
            <option value="Director-General">Director-General</option>
            <option value="USG Delegate Affairs (with experience)">USG Delegate Affairs (with experience)</option>
            <option value="USG Logistics/Operations">USG Logistics/Operations</option>
            <option value="USG Marketing & Outreach (with experience)">USG Marketing &amp; Outreach (with experience)</option>
            <option value="USG Partnerships and Strategy">USG Partnerships and Strategy</option>
            <option value="USG Security">USG Security</option>
            <option value="USG Design & Media (with experience)">USG Design &amp; Media (with experience)</option>
            <option value="USG IT/Technical">USG IT/Technical</option>
            <option value="USG Hospitality">USG Hospitality</option>
            <option value="USG Policy (with experience)">USG Policy (with experience)</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div class="form-group">
          <label for="secWhy">Why do you want to join Resolve Secretariat? <span style="color:#f87171;">*</span></label>
          <textarea id="secWhy" name="whyJoin" placeholder="Share your motivation for joining the Secretariat" required data-required="true" style="resize: vertical; min-height: 80px;"></textarea>
        </div>

        <div class="form-group">
          <label for="secContribution">What do you think you can contribute to this specific role? <span style="color:#f87171;">*</span></label>
          <textarea id="secContribution" name="contribution" placeholder="Describe your skills and vision for this position" required data-required="true" style="resize: vertical; min-height: 80px;"></textarea>
        </div>

        <div class="form-group">
          <label for="secHours">How many hours per day can you realistically commit? <span style="color:#f87171;">*</span></label>
          <input type="text" id="secHours" name="dailyCommitment" placeholder="e.g. 2–3 hours per day" required data-required="true">
        </div>

        <!-- DRIVE UPLOAD 1: PORTFOLIO / WORK -->
        <div class="form-group">
          <label for="secPortfolioFile">Portfolio / Work Samples (Design, Tech, PR, Content &bull; Optional)</label>
          <label class="file-upload-wrapper" for="secPortfolioFile">
            <span class="file-upload-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="margin-right: 5px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> Choose File</span>
            <span class="file-name" id="secPortfolioFileName">Tap to upload Portfolio (PDF, PNG, DOCX up to 15MB)</span>
            <input type="file" id="secPortfolioFile" name="secPortfolioFile" class="file-upload-input" accept=".pdf,.png,.jpg,.jpeg,.zip,.docx">
          </label>
          <div id="secPortfolioPreview" style="display: none; font-size: 0.72rem; color: #38bdf8; margin-top: 4px; font-family: monospace;"></div>
        </div>

        <!-- DRIVE UPLOAD 2: RESUME / CV -->
        <div class="form-group">
          <label for="secResumeFile">Curriculum Vitae (CV) / MUN Resume <span style="color:#f87171;">*</span></label>
          <label class="file-upload-wrapper" for="secResumeFile">
            <span class="file-upload-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="margin-right: 5px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> Choose CV File</span>
            <span class="file-name" id="secResumeFileName">Tap to upload CV / Resume (PDF, DOCX up to 10MB)</span>
            <input type="file" id="secResumeFile" name="secResumeFile" class="file-upload-input" accept=".pdf,.doc,.docx,image/*" required data-required="true">
          </label>
          <div id="secResumePreview" style="display: none; font-size: 0.72rem; color: #38bdf8; margin-top: 4px; font-family: monospace;"></div>
        </div>

        <!-- GOOGLE FORM FOOTER NOTICE -->
        <div style="background: #0a0a0a; border: 1px solid rgba(255, 255, 255, 0.18); border-radius: 10px; padding: 14px 16px; margin: 16px 0;">
          <p style="margin: 0 0 6px 0; font-size: 0.78rem; font-weight: 700; color: #ffffff;">Shortlisted applicants will be contacted for an interview.</p>
          <p style="margin: 0 0 8px 0; font-size: 0.75rem; color: rgba(255,255,255,0.8); font-weight: 600;">Selections and allocations will be made on the basis of merit and availability.</p>
          <p style="margin: 0; font-size: 0.72rem; color: rgba(255,255,255,0.65); font-family: monospace;">Instagram Handle: @mun.resolve &bull; Email ID: resolve.mun@gmail.com</p>
          <p style="margin: 6px 0 0 0; font-size: 0.72rem; color: #ffffff; font-weight: 700;">&bull; No registration or application fee required.</p>
        </div>

        <div class="form-actions">
          <button type="button" class="btn-back" onclick="nextSecStep(2)">Back</button>
          <button type="submit" class="btn-next" id="secSubmitBtn" style="background: #ffffff; color: #000000; font-weight: 800;">Submit Application</button>
        </div>
      </div>
    </form>
  </div>
</div>


<!-- EB APPLICATION MODAL -->
<div class="modal-overlay" id="ebModal">
  <div class="modal-content" style="max-width: 660px; max-height: 90vh; overflow-y: auto;">
    <button class="modal-close" id="closeEbModal" aria-label="Close">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
    
    <div class="modal-header">
      <h2 class="modal-title">EXECUTIVE BOARD</h2>
      <span class="modal-subtitle">Applications · Edition 2.0</span>
    </div>
    
    <form id="ebRegForm" action="javascript:void(0);" novalidate>
      <!-- STEP 1: PERSONAL DETAILS -->
      <div class="form-step active" id="ebStep1">
        <div class="form-group">
          <label for="ebName">Full Name <span style="color:#f87171;">*</span></label>
          <input type="text" id="ebName" placeholder="Enter your full name" required data-required="true" autocomplete="name">
        </div>
        
        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="ebPhone">Contact Number (WhatsApp) <span style="color:#f87171;">*</span></label>
            <input type="tel" id="ebPhone" placeholder="10-digit mobile number" required data-required="true" autocomplete="tel" minlength="10" maxlength="16" title="Please enter a valid 10-digit phone number">
          </div>
          <div>
            <label for="ebEmail">Email Address <span style="color:#f87171;">*</span></label>
            <input type="email" id="ebEmail" placeholder="you@example.com" required data-required="true" autocomplete="email">
          </div>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1.4fr 1fr; gap: 14px;">
          <div>
            <label for="ebInst">Institution / School / College <span style="color:#f87171;">*</span></label>
            <input type="text" id="ebInst" placeholder="Enter your institution or college" required data-required="true">
          </div>
          <div>
            <label for="ebReferral">Referral Code (Optional)</label>
            <input type="text" id="ebReferral" placeholder="e.g. RES-123" autocomplete="off">
          </div>
        </div>

        <div class="form-group" style="position: relative;">
          <label for="ebDob">Date of Birth <span style="color:#f87171;">*</span></label>
          <div id="ebDobMount"></div>
          <input type="text" id="ebDob" required data-required="true" readonly tabindex="-1" style="position:absolute;opacity:0;pointer-events:none;height:1px;width:1px;bottom:0;left:0;">
        </div>

        <div class="form-sticky-footer">
          <button type="button" class="btn-next btn-full-width" onclick="nextEbStep(2)">
            Next: Chairing Experience
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>

      <!-- STEP 2: EXPERIENCE -->
      <div class="form-step" id="ebStep2">
        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="ebRole">Preferred Role <span style="color:#f87171;">*</span></label>
            <select id="ebRole" required data-required="true">
              <option value="" disabled selected>Select Role</option>
              <option value="Chairperson">Chairperson</option>
              <option value="Vice-Chairperson">Vice-Chairperson</option>
              <option value="Rapporteur / Director">Rapporteur / Director</option>
            </select>
          </div>
          <div>
            <label for="ebMunCount">Total MUNs Attended / Chaired <span style="color:#f87171;">*</span></label>
            <select id="ebMunCount" required data-required="true">
              <option value="" disabled selected>Select Count</option>
              <option value="5-15">5–15 MUNs</option>
              <option value="15-25">15–25 MUNs</option>
              <option value="25-40">25–40 MUNs</option>
              <option value="40+">40+ MUNs</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label for="ebExp">Executive Board / Delegate Experience Summary <span style="color:#f87171;">*</span></label>
          <textarea id="ebExp" placeholder="List your key EB appointments and delegate awards" required data-required="true" style="min-height: 80px;"></textarea>
        </div>

        <div class="form-group">
          <label for="ebWhy">Proposed Agendas &amp; Vision for Your Committee <span style="color:#f87171;">*</span></label>
          <textarea id="ebWhy" placeholder="Share 1-2 agenda ideas and your moderation philosophy" required data-required="true" style="min-height: 70px;"></textarea>
        </div>

        <div class="form-actions">
          <button type="button" class="btn-back" onclick="nextEbStep(1)">Back</button>
          <button type="button" class="btn-next" onclick="nextEbStep(3)">Next: Committees &amp; CV</button>
        </div>
      </div>

      <!-- STEP 3: PREFERENCES & CV -->
      <div class="form-step" id="ebStep3">
        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="ebPref1">Committee Preference 1 <span style="color:#f87171;">*</span></label>
            <select id="ebPref1" required data-required="true">
              <option value="" disabled selected>Select Committee 1</option>
              <option value="UNCSW">UNCSW</option>
              <option value="UNHRC">UNHRC</option>
              <option value="DISEC">DISEC</option>
                            <option value="Lok Sabha">Lok Sabha</option>
              <option value="Marvel">Marvel</option>
              <option value="IFI">IFI (Indian Film Industry)</option>
            </select>
          </div>
          <div>
            <label for="ebPref2">Committee Preference 2 <span style="color:#f87171;">*</span></label>
            <select id="ebPref2" required data-required="true">
              <option value="" disabled selected>Select Committee 2</option>
              <option value="UNCSW">UNCSW</option>
              <option value="UNHRC">UNHRC</option>
              <option value="DISEC">DISEC</option>
                            <option value="Lok Sabha">Lok Sabha</option>
              <option value="Marvel">Marvel</option>
              <option value="IFI">IFI (Indian Film Industry)</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label for="ebCv">Executive Board CV / Portfolio (PDF or Word) <span style="color:#f87171;">*</span></label>
          <label class="file-upload-wrapper" for="ebCv">
            <span class="file-upload-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="margin-right: 5px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> Choose CV File</span>
            <span class="file-name" id="ebCvFileName">Tap to choose CV (PDF, DOCX up to 10MB)</span>
            <input type="file" id="ebCv" name="ebCv" class="file-upload-input" accept=".pdf,image/*,.doc,.docx" required data-required="true">
          </label>
        </div>

        <div class="form-actions">
          <button type="button" class="btn-back" onclick="nextEbStep(2)">Back</button>
          <button type="submit" class="btn-next">Submit EB Application</button>
        </div>
      </div>
    </form>
  </div>
</div>

<!-- DELEGATION REGISTRATION MODAL (1:1 DELEGATION GOOGLE FORM) -->
<div class="modal-overlay" id="delModal">
  <div class="modal-content" style="max-width: 680px; max-height: 90vh; overflow-y: auto;">
    <button class="modal-close" id="closeDelModal" aria-label="Close">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
    
    <div class="modal-header">
      <h2 class="modal-title">DELEGATION REGISTRATION</h2>
      <span class="modal-subtitle">Min 8 Delegates · Individual Signups · 1+ Per Committee · ₹15,000 CP</span>
    </div>

    <div style="margin: 0 0 18px 0; padding: 14px 16px; border-radius: 10px; border: 1px solid rgba(125, 211, 252, 0.25); background: linear-gradient(135deg, rgba(14, 165, 233, 0.1) 0%, rgba(10, 10, 14, 0.92) 100%);">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px;">
        <span style="font-size: 0.72rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #7dd3fc;">Best Delegation Cash Prize &amp; Scoring Criteria</span>
        <span style="font-family: monospace; font-size: 0.85rem; font-weight: 700; color: #ffffff; background: rgba(255,255,255,0.1); padding: 2px 10px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.18);">DELEGATION CP: ₹15,000</span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 10px; text-align: center;">
        <div style="padding: 8px 6px; border-radius: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);">
          <div style="font-family: monospace; font-size: 0.85rem; font-weight: 700; color: #ffffff;">15 Points</div>
          <div style="font-size: 0.68rem; color: rgba(255,255,255,0.68); margin-top: 2px;">Best Delegate</div>
        </div>
        <div style="padding: 8px 6px; border-radius: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);">
          <div style="font-family: monospace; font-size: 0.85rem; font-weight: 700; color: #ffffff;">10 Points</div>
          <div style="font-size: 0.68rem; color: rgba(255,255,255,0.68); margin-top: 2px;">Outstanding Delegate</div>
        </div>
        <div style="padding: 8px 6px; border-radius: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);">
          <div style="font-family: monospace; font-size: 0.85rem; font-weight: 700; color: #ffffff;">5 Points</div>
          <div style="font-size: 0.68rem; color: rgba(255,255,255,0.68); margin-top: 2px;">Special Mention</div>
        </div>
      </div>
      <div style="padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.1); font-size: 0.73rem; line-height: 1.5; color: #e4e4e7;">
        <strong style="color: #ffffff;">Eligibility:</strong> Minimum <strong>8 delegates</strong> · Every delegate must <strong>register individually</strong> · At least <strong>1 delegate in each of the 7 committees</strong> · Delegation Head must send the final delegate list <strong>at least 3 days before the conference (by 23 Dec 2026)</strong>.
        <span style="display: block; margin-top: 5px;"><strong style="color: #ffffff;">Marksheet will NOT be averaged:</strong> Total cumulative points win (e.g., 4 BDs + 3 HCs in 20 beats 2 BDs + 1 HC in 15). <a href="/delegation" style="color: #7dd3fc; text-decoration: underline;">View full Delegation Policy &rarr;</a></span>
      </div>
    </div>
    
    <form id="delRegForm" action="javascript:void(0);" novalidate>
      <!-- STEP 1: INSTITUTION DETAILS -->
      <div class="form-step active" id="delStep1">
        <div class="form-group">
          <label for="delInstName">School / College / Delegation Name <span style="color:#f87171;">*</span></label>
          <input type="text" id="delInstName" name="instName" placeholder="Enter your Institution or Delegation Name" required data-required="true">
        </div>
        
        <div class="form-group">
          <label for="delAdviserName">Head Delegate / Faculty Adviser Full Name <span style="color:#f87171;">*</span></label>
          <input type="text" id="delAdviserName" name="adviserName" placeholder="Enter Head Delegate or Faculty Adviser Name" required data-required="true">
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="delAdviserPhone">Head Delegate / Adviser Phone <span style="color:#f87171;">*</span></label>
            <input type="tel" id="delAdviserPhone" name="adviserPhone" placeholder="10-digit mobile number" required data-required="true" minlength="10" maxlength="16" title="Please enter a valid 10-digit phone number">
          </div>
          <div>
            <label for="delAdviserEmail">Head Delegate / Adviser Email <span style="color:#f87171;">*</span></label>
            <input type="email" id="delAdviserEmail" name="adviserEmail" placeholder="you@example.com" required data-required="true">
          </div>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="delSize">Number of Delegates (Min 8) <span style="color:#f87171;">*</span></label>
            <input type="number" id="delSize" name="size" min="8" max="100" value="8" required data-required="true" oninput="updateDelPrice(); updateDelegateFields();">
          </div>
          <div>
            <label for="delReferral">Referral Code (Optional)</label>
            <input type="text" id="delReferral" name="referralCode" placeholder="e.g. RES-123">
          </div>
        </div>

        <button type="button" class="btn-next btn-full-width" onclick="nextDelStep(2)">
          Next: Delegation List (8+ Delegates)
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </button>
      </div>

      <!-- STEP 2: DELEGATE DETAILS -->
      <div class="form-step" id="delStep2">
        <a href="#" onclick="showCustomAlert('Country Matrix Coming Soon!', 'default')" class="btn-matrix" style="margin-bottom: 16px;">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          Country Matrices
        </a>
        <div id="delegateInputsContainer" style="max-height: 320px; overflow-y: auto; padding-right: 8px; margin-bottom: 16px;">
          <!-- Dynamic delegate fields will be injected here -->
        </div>

        <div class="form-actions">
          <button type="button" class="btn-back" onclick="nextDelStep(1)">Back</button>
          <button type="button" class="btn-next" onclick="nextDelStep(3)">Review &amp; Request Price Quote</button>
        </div>
      </div>

      <!-- STEP 3: REQUEST CUSTOM SECRETARIAT QUOTE & SUBMIT ROSTER -->
      <div class="form-step" id="delStep3">
        <div class="payment-banner" style="text-align: center; margin-bottom: 14px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.18); border-radius: 10px; padding: 16px;">
          <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.14em; color: #ffffff; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.2); padding: 3px 10px; border-radius: 6px; margin-bottom: 8px;">
            School / Group Delegation · Min 8 Delegates
          </div>
          <div id="delTotalPriceDisplay" style="font-size: 1.35rem; font-weight: 800; color: #ffffff; letter-spacing: -0.02em; margin: 4px 0 0 0; font-family: 'Inter', system-ui, sans-serif;">Custom Delegation Quote</div>
          <p id="delPerDelegateNote" style="font-size: 12px; color: rgba(255,255,255,0.7); margin-top: 6px; line-height: 1.5;">
            Delegation pricing depends on your group size. Submit your 8+ delegate list below and our team will send you a custom quote.
          </p>
        </div>

        <div class="payment-card" style="padding: 16px;">
          <div class="form-group">
            <label for="delUTR">1. Institutional Requirements / Transport / Notes for Secretariat (Optional)</label>
            <input type="text" id="delUTR" name="additionalNotes" placeholder="Mention transport needs, faculty accompaniment, or billing requests" autocomplete="off">
          </div>

          <div class="form-group" style="margin-top: 12px;">
            <label for="delTxnID">2. Reference / Pre-Approved Quote Code (Optional — leave blank if requesting quote)</label>
            <input type="text" id="delTxnID" name="transactionId" placeholder="Leave blank to request price quote from Secretariat" autocomplete="off">
          </div>

          <div class="form-group" style="display: none;">
            <input type="file" id="delDriveLink" name="paymentProof" class="file-upload-input" accept="image/*,.pdf">
          </div>

          <div style="margin-top: 12px; padding: 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.02); display: flex; align-items: center; justify-content: space-between; gap: 10px;">
            <span style="font-size: 11.5px; color: rgba(255,255,255,0.8);">Official Liability &amp; Code of Conduct Waiver</span>
            <a href="/liability" target="_blank" rel="noopener noreferrer" style="font-size: 11px; font-family: monospace; color: #ffffff; text-decoration: underline;">View &amp; Print Form</a>
          </div>
        </div>

        <p class="terms-confirmation">
          By submitting, you agree to the <a href="#" onclick="openTermsModal('delegate'); return false;">Delegate Terms &amp; Conditions</a> &amp; <a href="/liability" target="_blank" rel="noopener noreferrer">Liability Waiver</a>.
        </p>

        <div style="height: 70px; flex-shrink: 0;" aria-hidden="true"></div>

        <div class="form-actions form-sticky-footer">
          <button type="button" class="btn-back" onclick="nextDelStep(2)">Back</button>
          <button type="submit" class="btn-next" id="delSubmitBtn">Request Price Quote &amp; Submit List</button>
        </div>
      </div>
    </form>
  </div>
</div>

<!-- SOCIALS PASS REGISTRATION MODAL -->
<div class="modal-overlay" id="socialsModal">
  <div class="modal-content" style="max-width: 640px; max-height: 90vh; overflow-y: auto;">
    <button class="modal-close" id="closeSocialsModal" onclick="closeModalById('socialsModal')" aria-label="Close">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
    
    <div class="modal-header">
      <h2 class="modal-title">SOCIALS NIGHT PASS</h2>
      <span class="modal-subtitle">₹499 · Held at Northfield · Live Band, Stalls &amp; Networking · Group 30+ Transport</span>
    </div>

    <div style="margin: 0 0 18px 0; padding: 14px 16px; border-radius: 10px; border: 1px solid rgba(251, 113, 133, 0.28); background: linear-gradient(135deg, rgba(225, 29, 72, 0.12) 0%, rgba(10, 10, 14, 0.9) 100%);">
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 8px;">
        <span style="font-size: 0.72rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #fda4af;">Resolve MUN 2.0 · Socials Night @ Northfield</span>
        <span style="font-family: monospace; font-size: 0.85rem; font-weight: 700; color: #ffffff; background: rgba(255,255,255,0.1); padding: 2px 10px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.18);">₹499 / PASS</span>
      </div>
      <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; font-size: 0.7rem; color: rgba(255,255,255,0.78);">
        <span style="padding: 3px 8px; border-radius: 6px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08);">Live Band</span>
        <span style="padding: 3px 8px; border-radius: 6px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08);">Stalls (Pay-as-you-go)</span>
        <span style="padding: 3px 8px; border-radius: 6px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08);">Networking &amp; Entry</span>
        <span style="padding: 3px 8px; border-radius: 6px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08);">Venue: Northfield International School</span>
      </div>
      <div style="padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.1); font-size: 0.73rem; line-height: 1.5; color: #e4e4e7;">
        <strong style="color: #ffffff;">Group of 30+ People? Complimentary Transport Included!</strong> Registering with 30+ friends or a school/college group unlocks dedicated Resolve MUN bus transport. Mention your group/school below or call Delegate Affairs (4–7 PM): <strong>Dhanvi +91 76748 53040</strong> · <strong>Parinitha +91 95736 58740</strong>.
      </div>
    </div>
    
    <form id="socialsRegForm" action="javascript:void(0);" novalidate>
      <!-- STEP 1: PERSONAL DETAILS -->
      <div class="form-step active" id="socialsStep1">
        <div class="form-group">
          <label for="socialsName">Full Name <span style="color:#f87171;">*</span></label>
          <input type="text" id="socialsName" placeholder="Enter your full name" required data-required="true" autocomplete="name">
        </div>
        
        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="socialsPhone">Contact Number (WhatsApp) <span style="color:#f87171;">*</span></label>
            <input type="tel" id="socialsPhone" placeholder="10-digit mobile number" required data-required="true" minlength="10" maxlength="16">
          </div>
          <div>
            <label for="socialsEmail">Email ID <span style="color:#f87171;">*</span></label>
            <input type="email" id="socialsEmail" placeholder="you@example.com" required data-required="true" autocomplete="email">
          </div>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1.4fr 1fr; gap: 14px;">
          <div>
            <label for="socialsInst">School / College / Institution <span style="color:#f87171;">*</span></label>
            <input type="text" id="socialsInst" placeholder="Enter your school or college" required data-required="true">
          </div>
          <div>
            <label for="socialsGrade">Grade / Year <span style="color:#f87171;">*</span></label>
            <select id="socialsGrade" required data-required="true">
              <option value="" disabled selected>Select Grade</option>
              <option value="8th">8th</option>
              <option value="9th">9th</option>
              <option value="10th">10th</option>
              <option value="11th">11th</option>
              <option value="12th">12th</option>
              <option value="Undergraduate / College">Undergraduate / College</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="position: relative;">
          <label for="socialsDob">Date of Birth <span style="color:#f87171;">*</span></label>
          <div id="socialsDobMount"></div>
          <input type="text" id="socialsDob" required data-required="true" readonly tabindex="-1" style="position:absolute;opacity:0;pointer-events:none;height:1px;width:1px;bottom:0;left:0;">
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="socialsParentName">Parent / Guardian Name <span style="color:#f87171;">*</span></label>
            <input type="text" id="socialsParentName" placeholder="Full Name" required data-required="true" autocomplete="off">
          </div>
          <div>
            <label for="socialsParentPhone">Parent / Guardian Phone <span style="color:#f87171;">*</span></label>
            <input type="tel" id="socialsParentPhone" placeholder="10-digit mobile" required data-required="true" autocomplete="off">
          </div>
        </div>

        <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
          <div>
            <label for="socialsGroupTransport">Group of 30+ Transport?</label>
            <select id="socialsGroupTransport">
              <option value="Individual (Self Commute)" selected>Individual (Self Commute)</option>
              <option value="Group 30+ (Transport Requested)">Part of 30+ Group (Transport Requested)</option>
            </select>
          </div>
          <div>
            <label for="socialsReferral">Invite / Referral Code (Optional)</label>
            <input type="text" id="socialsReferral" placeholder="Enter invite or referral code" autocomplete="off" style="text-transform:uppercase;">
            <span id="socialsReferralFeedback" style="display:block;font-size:11px;margin-top:5px;font-family:monospace;min-height:14px;"></span>
          </div>
        </div>

        <div class="form-sticky-footer">
          <button type="button" class="btn-next btn-full-width" onclick="nextSocialsStep(2)">
            Next: UPI Payment (₹499)
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>

      <!-- STEP 2: UPI PAYMENT -->
      <div class="form-step" id="socialsStep2">
        <div class="payment-banner">
          <h3 id="socialsFeeDisplay">Pass Fee: ₹499</h3>
          <p class="non-refundable-notice">Admit One · Socials Night Access · Group 30+ Gets Transport</p>
        </div>

        <div class="payment-card">
          <div class="form-group" style="margin-bottom: 0;">
            <label style="text-align: center; margin-bottom: 12px; font-size: 0.65rem; letter-spacing: 0.2em; opacity: 0.6; display: block;">1. SCAN UPI QR CODE TO PAY ₹499</label>
            <div style="text-align: center;">
              <div class="qr-container">
                <img id="socialsPaymentQRImage" data-nosnippet src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="Socials Pass Payment QR Code" loading="lazy">
              </div>

              <!-- Direct UPI Launch Button for Mobile Users -->
              <div style="margin: 10px 0 12px; display: flex; justify-content: center;">
                <a id="socialsPayUpiMobileLink" href="upi://pay?pa=9618768589@nyes&pn=Nukala%20Sai%20Teja&am=499&cu=INR&tn=Resolve%20MUN%202026%20Socials%20Pass" class="upi-mobile-pay-btn" style="display: inline-flex; align-items: center; justify-content: center; gap: 8px; width: 100%; max-width: 320px; height: 38px; padding: 0 12px; border-radius: 8px; background: #ffffff; color: #000000; font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; text-decoration: none; transition: all 0.2s;">
                  <svg width="15" height="15" style="flex-shrink: 0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>
                  <span>Pay ₹499 via UPI</span>
                </a>
              </div>

              <div class="upi-box">
                <span id="socialsUpiID">9618768589@nyes</span>
                <button type="button" class="copy-btn" onclick="copyUPI()" title="Copy UPI ID">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                  <span style="font-size: 0.7rem; font-weight: 600; margin-left: 4px;">COPY</span>
                </button>
              </div>
              <p class="payment-contact" style="margin-top: 6px; font-size: 0.7rem; color: rgba(255,255,255,0.6);">
                <span style="color: #22c55e; font-weight: 600;">✓ Verified Payee:</span> <span class="live-upi-payee">Nukala Sai Teja</span>
              </p>
            </div>
            <p class="payment-note" style="margin-top: 10px;">Scan with any UPI app or transfer directly to the UPI ID</p>
          </div>

          <div class="form-group" style="margin-top: 16px;">
            <label for="socialsTxnID">2. 12-DIGIT UPI UTR / REFERENCE ID <span style="color:#f87171;">*</span></label>
            <input type="text" id="socialsTxnID" inputmode="numeric" placeholder="Enter 12-digit UPI UTR / Reference ID" required data-required="true">
          </div>

          <div class="form-group">
            <label>3. UPLOAD PAYMENT SCREENSHOT <span style="color:#f87171;">*</span></label>
            <label class="file-upload-wrapper" for="socialsDriveLink">
              <span class="file-upload-btn">Choose File</span>
              <span class="file-name">No file chosen</span>
              <input type="file" id="socialsDriveLink" class="file-upload-input" accept="image/*,.pdf" required data-required="true">
            </label>
          </div>
        </div>

        <div class="payment-footer">
          <p class="payment-contact">Verified Payee: <span class="live-upi-payee">Nukala Sai Teja</span> &bull; Delegate Affairs (4–7 PM): <span>Dhanvi +91 76748 53040 · Parinitha +91 95736 58740</span></p>
        </div>

        <div class="form-actions" style="margin-top: 14px;">
          <button type="button" class="btn-back" onclick="nextSocialsStep(1)">Back</button>
          <button type="submit" class="btn-next">Submit Socials Pass</button>
        </div>
      </div>
    </form>
  </div>
</div>
`;
