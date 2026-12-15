(() => {
  // 0. Start-Gate (aus ehoser-secrets übernommen, mit Supabase-Server & CreateUser-Flow)
  const gateOverlay = document.getElementById("secretsGateOverlay");
  if (gateOverlay) {
    const SUPABASE_URL = "https://nftwskibqdvqeobxjhxv.supabase.co";
    const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_RRRH076lzBvzPpebJetfuw_A8CbxyNn";
    const AUTH_ENDPOINT = `${SUPABASE_URL}/functions/v1/ehoser-auth`;

    const gatePanel = document.getElementById("gatePanel");
    const passwordPanel = document.getElementById("passwordPanel");
    const passwordForm = document.getElementById("passwordForm");
    const loginPasswordInput = document.getElementById("loginPasswordInput");
    const passwordBackBtn = document.getElementById("passwordBackBtn");
    const passwordError = document.getElementById("passwordError");
    const statusPanel = document.getElementById("statusPanel");
    const statusView = document.getElementById("statusView");
    const dashboardPanel = document.getElementById("dashboardPanel");
    const dashLoading = document.getElementById("dashLoading");
    const dashError = document.getElementById("dashError");
    const gateForm = document.getElementById("gateForm");
    const staffIdInput = document.getElementById("staffIdInput");
    const gateError = document.getElementById("gateError");
    const restartBtn = document.getElementById("restartBtn");

    const createNamePanel = document.getElementById("createNamePanel");
    const createNameForm = document.getElementById("createNameForm");
    const createFirstNameInput = document.getElementById("createFirstNameInput");
    const createNameError = document.getElementById("createNameError");

    const createLinkPanel = document.getElementById("createLinkPanel");
    const createShareLinkInput = document.getElementById("createShareLinkInput");
    const copyCreateLinkBtn = document.getElementById("copyCreateLinkBtn");
    const openCreateLinkBtn = document.getElementById("openCreateLinkBtn");
    const createLinkFeedback = document.getElementById("createLinkFeedback");

    const createDetailsPanel = document.getElementById("createDetailsPanel");
    const safeCommandBar = document.getElementById("safeCommandBar");
    const safeCommandInput = document.getElementById("safeCommandInput");
    const createDetailsForm = document.getElementById("createDetailsForm");
    const createDisplayFirstName = document.getElementById("createDisplayFirstName");
    const createLastNameInput = document.getElementById("createLastNameInput");
    const createBirthDateInput = document.getElementById("createBirthDateInput");
    const orientationReqHint = document.getElementById("orientationReqHint");
    const createGenderSelect = document.getElementById("createGenderSelect");
    const createFocusSelect = document.getElementById("createFocusSelect");
    const createContactInput = document.getElementById("createContactInput");
    const createCustomIdInput = document.getElementById("createCustomIdInput");
    const createPasswordInput = document.getElementById("createPasswordInput");
    const createNotesInput = document.getElementById("createNotesInput");
    const createDetailsError = document.getElementById("createDetailsError");

    const createResultPanel = document.getElementById("createResultPanel");
    const generatedStaffIdValue = document.getElementById("generatedStaffIdValue");
    const copyStaffIdBtn = document.getElementById("copyStaffIdBtn");
    const downloadStaffIdBtn = document.getElementById("downloadStaffIdBtn");
    const backToLoginBtn = document.getElementById("backToLoginBtn");
    const createResultFeedback = document.getElementById("createResultFeedback");

    let activeCreateToken = "";
    let activeCreateFirstName = "";
    let activeGeneratedStaffId = "";
    let pendingLoginStaffId = "";

    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const callAuthApi = async (payload) => {
      const response = await fetch(AUTH_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok && !data.error) {
        throw new Error("Server nicht erreichbar.");
      }
      return data;
    };

    const hideAllGatePanels = () => {
      [
        gatePanel,
        passwordPanel,
        statusPanel,
        dashboardPanel,
        createNamePanel,
        createLinkPanel,
        createDetailsPanel,
        createResultPanel,
      ].forEach((panel) => {
        if (panel) panel.hidden = true;
      });
    };

    const showStatus = (html) => {
      hideAllGatePanels();
      statusPanel.hidden = false;
      statusView.innerHTML = html;
    };

    const copyText = async (text, inputFallbackEl) => {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch {
          // fallback below
        }
      }
      if (inputFallbackEl) {
        inputFallbackEl.focus();
        inputFallbackEl.select();
        try {
          return document.execCommand("copy");
        } catch {
          return false;
        }
      }
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      }
      temp.remove();
      return copied;
    };

    const runVerificationSequence = async (mode) => {
      showStatus(`
        <div class="spinner" aria-hidden="true"></div>
        <p class="status-text">Verifizierung läuft</p>
      `);
      await wait(1150);

      showStatus(`
        <div class="check-circle" aria-hidden="true">
          <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>
        </div>
        <p class="status-text">Verifiziert</p>
      `);
      await wait(750);

      if (mode === "createuser") {
        hideAllGatePanels();
        createNamePanel.hidden = false;
        createNameError.textContent = "";
        createFirstNameInput.value = "";
        createFirstNameInput.focus();
        return;
      }

      showStatus(`
        <div class="spinner" aria-hidden="true"></div>
        <p class="status-text">Warten Sie 72 Stunden, dann wird das Dashboard auftauchen</p>
      `);
      await wait(1450);

      hideAllGatePanels();
      dashboardPanel.hidden = false;
      dashLoading.hidden = false;
      dashError.hidden = true;
      await wait(1150);

      dashLoading.hidden = true;
      dashError.hidden = false;
    };

    const showResultScreen = (staffId, firstName) => {
      activeGeneratedStaffId = staffId;
      activeCreateFirstName = firstName || activeCreateFirstName;
      hideAllGatePanels();
      generatedStaffIdValue.textContent = staffId;
      createResultFeedback.textContent = "";
      createResultPanel.hidden = false;
    };

    const syncSafeBypassUI = () => {
      const isSafe = (safeCommandInput?.value || "").trim().toLowerCase() === "safe";
      if (orientationReqHint) {
        orientationReqHint.textContent = isSafe ? "" : "*";
      }
      createDetailsForm
        ?.querySelectorAll('input[name="createOrientation"]')
        .forEach((radio) => {
          radio.required = !isSafe;
        });
      return isSafe;
    };

    const openCreateDetailsStep = async (token) => {
      activeCreateToken = token;
      showStatus(`
        <div class="spinner" aria-hidden="true"></div>
        <p class="status-text">Wird geladen</p>
      `);

      try {
        const res = await callAuthApi({ action: "get-create-session", token });
        if (!res.ok) {
          showStatus(`
            <div class="error-icon" aria-hidden="true">!</div>
            <p class="status-text" id="invalidLinkErrorText"></p>
            <button class="btn" id="invalidLinkBackBtn" type="button">Zurück zum Login</button>
          `);
          const errEl = document.getElementById("invalidLinkErrorText");
          if (errEl) errEl.textContent = res.error || "Ungültiger Erstellungs-Link.";
          document.getElementById("invalidLinkBackBtn")?.addEventListener("click", () => {
            window.history.replaceState({}, "", window.location.pathname);
            hideAllGatePanels();
            gatePanel.hidden = false;
            staffIdInput?.focus();
          });
          return;
        }

        if (res.completed && res.staffId) {
          showResultScreen(res.staffId, res.firstName);
          return;
        }

        activeCreateFirstName = res.firstName;
        if (createDisplayFirstName) {
          createDisplayFirstName.textContent = res.firstName;
        }
        createDetailsForm?.reset();
        if (safeCommandBar) safeCommandBar.hidden = true;
        if (safeCommandInput) safeCommandInput.value = "";
        syncSafeBypassUI();
        if (createDetailsError) createDetailsError.textContent = "";

        hideAllGatePanels();
        createDetailsPanel.hidden = false;
        createLastNameInput?.focus();
      } catch {
        showStatus(`
          <div class="error-icon" aria-hidden="true">!</div>
          <p class="status-text">Verbindung zum Server fehlgeschlagen.</p>
          <button class="btn" id="retrySessionBtn" type="button">Neustarten</button>
        `);
        document.getElementById("retrySessionBtn")?.addEventListener("click", () => {
          window.location.reload();
        });
      }
    };

    gateForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const entered = staffIdInput.value.trim();
      if (!entered) {
        gateError.textContent = "Ungültige Mitarbeiter-ID.";
        staffIdInput.focus();
        return;
      }

      const submitBtn = gateForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      gateError.textContent = "";

      try {
        const res = await callAuthApi({ action: "verify-id", staffId: entered });
        if (!res.ok || !res.valid) {
          gateError.textContent = "Ungültige Mitarbeiter-ID.";
          staffIdInput.focus();
          return;
        }
        if (res.mode === "login" && res.requiresPassword) {
          pendingLoginStaffId = entered;
          hideAllGatePanels();
          if (loginPasswordInput) loginPasswordInput.value = "";
          if (passwordError) passwordError.textContent = "";
          passwordPanel.hidden = false;
          loginPasswordInput?.focus();
          return;
        }
        await runVerificationSequence(res.mode);
      } catch {
        gateError.textContent = "Server-Verbindung fehlgeschlagen.";
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    passwordForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pw = loginPasswordInput?.value || "";
      if (!pw) {
        if (passwordError) passwordError.textContent = "Bitte Passwort eingeben.";
        loginPasswordInput?.focus();
        return;
      }

      const submitBtn = passwordForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      if (passwordError) passwordError.textContent = "";

      try {
        const res = await callAuthApi({
          action: "verify-password",
          staffId: pendingLoginStaffId,
          password: pw,
        });
        if (!res.ok || !res.valid) {
          if (passwordError) passwordError.textContent = "Falsches Passwort.";
          loginPasswordInput?.focus();
          return;
        }
        await runVerificationSequence("login");
      } catch {
        if (passwordError) passwordError.textContent = "Server-Verbindung fehlgeschlagen.";
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    passwordBackBtn?.addEventListener("click", () => {
      pendingLoginStaffId = "";
      hideAllGatePanels();
      gatePanel.hidden = false;
      if (passwordError) passwordError.textContent = "";
      staffIdInput?.focus();
    });

    createNameForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const firstName = createFirstNameInput.value.trim();
      if (!firstName) {
        createNameError.textContent = "Bitte gib deinen Namen ein.";
        createFirstNameInput.focus();
        return;
      }

      const submitBtn = createNameForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      createNameError.textContent = "";

      try {
        const res = await callAuthApi({ action: "init-create", firstName });
        if (!res.ok || !res.token) {
          createNameError.textContent = res.error || "Link konnte nicht erstellt werden.";
          return;
        }

        const baseUrl = window.location.href.split("#")[0].split("?")[0];
        const shareUrl = `${baseUrl}?create=${encodeURIComponent(res.token)}`;
        createShareLinkInput.value = shareUrl;
        openCreateLinkBtn.href = shareUrl;
        createLinkFeedback.textContent = "";

        hideAllGatePanels();
        createLinkPanel.hidden = false;
      } catch {
        createNameError.textContent = "Server-Verbindung fehlgeschlagen.";
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    passwordForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pw = loginPasswordInput?.value || "";
      if (!pw) {
        if (passwordError) passwordError.textContent = "Bitte Passwort eingeben.";
        loginPasswordInput?.focus();
        return;
      }

      const submitBtn = passwordForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      if (passwordError) passwordError.textContent = "";

      try {
        const res = await callAuthApi({
          action: "verify-password",
          staffId: pendingLoginStaffId,
          password: pw,
        });
        if (!res.ok || !res.valid) {
          if (passwordError) passwordError.textContent = "Falsches Passwort.";
          loginPasswordInput?.focus();
          return;
        }
        await runVerificationSequence("login");
      } catch {
        if (passwordError) passwordError.textContent = "Server-Verbindung fehlgeschlagen.";
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    passwordBackBtn?.addEventListener("click", () => {
      pendingLoginStaffId = "";
      hideAllGatePanels();
      gatePanel.hidden = false;
      if (passwordError) passwordError.textContent = "";
      staffIdInput?.focus();
    });

    copyCreateLinkBtn?.addEventListener("click", async () => {
      const ok = await copyText(createShareLinkInput.value, createShareLinkInput);
      createLinkFeedback.textContent = ok
        ? "Kopiert"
        : "Kopieren fehlgeschlagen";
    });

    document.addEventListener("keydown", (e) => {
      if (!createDetailsPanel || createDetailsPanel.hidden) return;
      if (e.key === "Tab") {
        if (safeCommandBar.hidden || document.activeElement !== safeCommandInput) {
          e.preventDefault();
          safeCommandBar.hidden = false;
          safeCommandInput?.focus();
        }
      }
    });

    safeCommandInput?.addEventListener("input", () => {
      syncSafeBypassUI();
    });

    safeCommandInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        createLastNameInput?.focus();
      }
    });

    createDetailsForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      createDetailsError.textContent = "";

      const lastName = createLastNameInput?.value.trim() || "";
      const birthDate = createBirthDateInput?.value.trim() || "";
      const orientationChecked = createDetailsForm.querySelector('input[name="createOrientation"]:checked');
      const sexualOrientation = orientationChecked ? orientationChecked.value : "";
      const isSafe = syncSafeBypassUI();
      const gender = createGenderSelect?.value.trim() || "";
      const focus = createFocusSelect?.value.trim() || "";
      const contact = createContactInput?.value.trim() || "";
      const customStaffId = createCustomIdInput?.value.trim() || "";
      const password = createPasswordInput?.value || "";
      const notes = createNotesInput?.value.trim() || "";

      if (!lastName) {
        createDetailsError.textContent = "Bitte gib deinen Nachnamen ein.";
        createLastNameInput?.focus();
        return;
      }

      if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
        createDetailsError.textContent = "Bitte wähle ein gültiges Geburtsdatum aus.";
        createBirthDateInput?.focus();
        return;
      }

      const birthYear = Number(birthDate.split("-")[0]);
      if (birthYear > 2020 || birthYear < 1900) {
        createDetailsError.textContent = "Das Geburtsdatum muss 2020 oder früher sein.";
        createBirthDateInput?.focus();
        return;
      }

      if (!isSafe && !sexualOrientation) {
        createDetailsError.textContent = "Bitte wähle eine sexuelle Orientierung (aro, bis, homo) aus.";
        return;
      }

      if (!gender || !focus) {
        createDetailsError.textContent = "Bitte fülle Geschlecht und Bereich aus.";
        return;
      }

      if (customStaffId && (customStaffId.toLowerCase() === "createuser" || !/^[A-Za-z0-9._-]{3,40}$/.test(customStaffId))) {
        createDetailsError.textContent = "Ungültige Mitarbeiter-ID (3–40 Zeichen: A–Z, 0–9, ., _, -).";
        createCustomIdInput?.focus();
        return;
      }

      showStatus(`
        <div class="spinner" aria-hidden="true"></div>
        <p class="status-text">Wird gespeichert</p>
      `);

      try {
        const res = await callAuthApi({
          action: "complete-create",
          token: activeCreateToken,
          lastName,
          birthDate,
          sexualOrientation,
          safeCode: safeCommandInput?.value.trim() || "",
          gender,
          contact,
          customStaffId,
          password,
          focus,
          notes,
        });

        if (!res.ok || !res.staffId) {
          hideAllGatePanels();
          createDetailsPanel.hidden = false;
          createDetailsError.textContent = res.error || "Speichern fehlgeschlagen.";
          return;
        }

        await wait(650);
        showResultScreen(res.staffId, res.firstName);
      } catch {
        hideAllGatePanels();
        createDetailsPanel.hidden = false;
        createDetailsError.textContent = "Verbindung zum Server fehlgeschlagen.";
      }
    });

    copyStaffIdBtn?.addEventListener("click", async () => {
      const ok = await copyText(activeGeneratedStaffId);
      createResultFeedback.textContent = ok
        ? "Kopiert"
        : "Kopieren fehlgeschlagen";
    });

    downloadStaffIdBtn?.addEventListener("click", () => {
      if (!activeGeneratedStaffId) return;
      const content = [
        "ehoser labs - Mitarbeiter-ID",
        `Name: ${activeCreateFirstName || "Nutzer"}`,
        `Mitarbeiter-ID: ${activeGeneratedStaffId}`,
      ].join("\r\n");
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const slug = (activeCreateFirstName || "nutzer")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "nutzer";
      a.href = url;
      a.download = `mitarbeiter-id-${slug}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      createResultFeedback.textContent = "Heruntergeladen";
    });

    backToLoginBtn?.addEventListener("click", () => {
      window.history.replaceState({}, "", window.location.pathname);
      hideAllGatePanels();
      gatePanel.hidden = false;
      staffIdInput.value = "";
      gateError.textContent = "";
      staffIdInput?.focus();
    });

    restartBtn?.addEventListener("click", () => {
      window.location.reload();
    });

    const urlCreateToken = new URLSearchParams(window.location.search).get("create");
    if (urlCreateToken) {
      openCreateDetailsStep(urlCreateToken);
    }
  }

  const STORAGE_KEY = "ehoser_labs_account_v1";

  // 1. Current year in footer
  const yearEl = document.getElementById("yearNow");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // 2. Mobile menu
  const menuBtn = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");

  menuBtn?.addEventListener("click", () => {
    const isOpen = navLinks?.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(Boolean(isOpen)));
  });

  navLinks?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuBtn?.setAttribute("aria-expanded", "false");
    });
  });

  // 3. System-Spezifikationstabelle Tabs
  const specData = {
    status: [
      { label: "Werkstatt", value: "Online", accent: true },
      { label: "Schwerpunkt", value: "Bots, Web-Tools & Prototypen" },
      { label: "Mitmachen", value: "Offen für Neugierige" },
      { label: "Stand", value: "EL-01 · Laufend", mono: true },
    ],
    projects: [
      { label: "01 · Bots", value: "Automatisierung & Workflows" },
      { label: "02 · Druck", value: "Ausweis- & Armbandsysteme" },
      { label: "03 · Web", value: "Leichtgewichtige Interfaces" },
      { label: "Status", value: "In Entwicklung", accent: true },
    ],
    updates: [
      { label: "Design", value: "Editorial Grid v4.2" },
      { label: "Vorlagen", value: "Live-Bastelblätter & 3D-Tutorial" },
      { label: "Sicherheit", value: "Armband-Strichcode Verifizierung" },
      { label: "Kontakt", value: "Über „Beitreten“ oben rechts", mono: true },
    ],
  };

  const specTableBody = document.querySelector("#specTable tbody");
  const specTabs = document.querySelectorAll(".spec-tab");

  const renderSpecRows = (rows) => {
    if (!specTableBody) return;
    specTableBody.innerHTML = "";
    rows.forEach((row) => {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      const td = document.createElement("td");
      th.textContent = row.label;
      td.textContent = row.value;
      if (row.accent) td.classList.add("status-accent");
      if (row.mono) td.classList.add("mono");
      tr.append(th, td);
      specTableBody.appendChild(tr);
    });
  };

  specTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const key = tab.getAttribute("data-cmd");
      if (!key || !specData[key]) return;
      specTabs.forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      renderSpecRows(specData[key]);
    });
  });

  // 4. Scroll reveal animation
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("visible"));
  }

  // 5. Account State & Persistence
  const defaultAccount = () => ({
    version: 1,
    name: "",
    contact: "",
    focus: "",
    reason: "",
    photoDataUrl: "",
    scientistId: `EL-${Math.floor(1000 + Math.random() * 9000)}`,
    joined: false,
    verified: false,
    joinedAt: null,
  });

  const loadAccount = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultAccount();
      const parsed = JSON.parse(raw);
      return { ...defaultAccount(), ...parsed };
    } catch {
      return defaultAccount();
    }
  };

  let account = loadAccount();

  const saveAccount = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(account));
    } catch {
      // Ignore storage quota errors
    }
  };

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const sanitizeBarcodeToken = (str) =>
    String(str || "GAST")
      .toUpperCase()
      .replace(/Ä/g, "AE")
      .replace(/Ö/g, "OE")
      .replace(/Ü/g, "UE")
      .replace(/ß/g, "SS")
      .replace(/[^A-Z0-9.\- ]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 14) || "GAST";

  const getBarcodePayload = () => {
    const idDigits = (account.scientistId || "EL-0000").replace(/[^A-Z0-9]/g, "");
    const namePart = sanitizeBarcodeToken(account.name);
    return `EL-SCI-${idDigits}-${namePart}`;
  };

  // 6. Code-39 SVG Barcode Generator (self-contained, scannable)
  const CODE39 = {
    "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn",
    "4": "nnnwwnnnw", "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw",
    "8": "wnnwnnwnn", "9": "nnwwnnwnn", "A": "wnnnnwnnw", "B": "nnwnnwnnw",
    "C": "wnwnnwnnn", "D": "nnnnwwnnw", "E": "wnnnwwnnn", "F": "nnwnwwnnn",
    "G": "nnnnnwwnw", "H": "wnnnnwwnn", "I": "nnwnnwwnn", "J": "nnnnwwwnn",
    "K": "wnnnnnnww", "L": "nnwnnnnww", "M": "wnwnnnnwn", "N": "nnnnwnnww",
    "O": "wnnnwnnwn", "P": "nnwnwnnwn", "Q": "nnnnnnwww", "R": "wnnnnnwwn",
    "S": "nnwnnnwwn", "T": "nnnnwnwwn", "U": "wwnnnnnnw", "V": "nwwnnnnnw",
    "W": "wwwnnnnnn", "X": "nwnnwnnnw", "Y": "wwnnwnnnn", "Z": "nwwnwnnnn",
    "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "$": "nwnwnwnnn",
    "/": "nwnwnnnwn", "+": "nwnnnwnwn", "%": "nnnwnwnwn", "*": "nwnnwnwnn",
  };

  const renderBarcodeSvg = (text, height = 28) => {
    const full = `*${text.toUpperCase()}*`;
    const narrow = 1.2;
    const wide = 3.1;
    const gap = 1.2;
    let x = 0;
    const rects = [];

    for (let i = 0; i < full.length; i++) {
      const pattern = CODE39[full[i]] || CODE39["-"];
      for (let j = 0; j < 9; j++) {
        const w = pattern[j] === "w" ? wide : narrow;
        if (j % 2 === 0) {
          rects.push(`<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${height}" fill="#0F172A"/>`);
        }
        x += w;
      }
      x += gap;
    }

    return `<svg viewBox="0 0 ${x.toFixed(1)} ${height}" width="136" height="${height}" aria-label="Strichcode ${escapeHtml(text)}">${rects.join("")}</svg>`;
  };

  const hexLogoSvg = (size = 20, darkBg = false) => {
    const outer = darkBg ? "#06B6D4" : "#0F172A";
    const inner = darkBg ? "#0F172A" : "#06B6D4";
    return `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">
      <polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="${outer}"/>
      <polygon points="20,10 29,15 29,25 20,30 11,25 11,15" fill="${inner}"/>
      <circle cx="20" cy="20" r="3.5" fill="#FFFFFF"/>
    </svg>`;
  };

  // 7. Bastelblatt Templates
  const SHEET_META = {
    armband: {
      title: "Wissenschaftler-Armband mit Strichcode (4 Stück)",
      orientation: "landscape",
    },
    tisch: {
      title: "Tisch-Namensschild zum Ausschneiden & Falten",
      orientation: "portrait",
    },
    badges: {
      title: "Ansteck- & Lanyard-Namensschilder (6 Stück)",
      orientation: "portrait",
    },
    halter: {
      title: "Ausweis-Halter zum Basteln (Tasche für das Schild)",
      orientation: "portrait",
    },
    lanyard: {
      title: "Umhängeband (Lanyard) & Halter-Clip zum Basteln",
      orientation: "portrait",
    },
    mitarbeiterkarte: {
      title: "ehoser labs Mitarbeiter-Karte (2× doppelseitig zum Falten)",
      orientation: "portrait",
    },
  };

  const buildSheetHtml = (sheetKey) => {
    const displayName = escapeHtml(account.name.trim() || "Gast");
    const barcodeText = getBarcodePayload();
    const barcodeSvg = renderBarcodeSvg(barcodeText, 24);
    const sheetHeaderHtml = (title, sub) => `
      <div class="sheet-top-header">
        <div class="sheet-top-brand">
          ${hexLogoSvg(18)}
          <span class="sheet-top-brand-name">ehoser labs</span>
          <span class="sheet-top-brand-sep">·</span>
          <span class="sheet-top-user">${displayName}</span>
        </div>
        <h2 class="sheet-top-title">${title}</h2>
        <p class="sheet-top-sub">${sub}</p>
      </div>
    `;

    if (sheetKey === "armband") {
      const bandVariant = (cls) => `
        <div class="web-band ${cls}">
          <div class="web-band-top"></div>
          <div class="web-band-bottom"></div>
          <div class="wb-left">
            <span>Klebefläche</span>
            <span style="font-size:5.2pt;font-weight:400;margin-top:0.5mm;">hier fixieren</span>
          </div>
          <div class="wb-center">
            <div class="wb-identity">
              <div class="wb-brand">
                ${hexLogoSvg(20, cls === "dark")}
                <span>ehoser labs</span>
              </div>
              <span class="wb-dot"></span>
              <span class="wb-name">${displayName}</span>
            </div>
            <div class="wb-barcode-box">
              ${barcodeSvg}
              <span class="wb-barcode-label">${escapeHtml(barcodeText)}</span>
            </div>
          </div>
          <div class="wb-right">
            <div class="wb-size"><div class="wb-size-line"></div><span>S</span></div>
            <div class="wb-size"><div class="wb-size-line"></div><span>M</span></div>
            <div class="wb-size"><div class="wb-size-line"></div><span>L</span></div>
          </div>
        </div>
      `;

      return `
        <div class="a4-sheet landscape">
          ${sheetHeaderHtml(
            `Wissenschaftler-Armbänder (4 Stück)`,
            `1. Entlang der grauen Linien ausschneiden &nbsp;·&nbsp; 2. Locker ums Handgelenk legen &amp; Größe (S/M/L) wählen &nbsp;·&nbsp; 3. Mit Klebestift oder Klebeband schließen · Strichcode dient zur Verifizierung`
          )}
          <div class="web-bands-stack">
            ${bandVariant("")}
            ${bandVariant("")}
            ${bandVariant("dark")}
            ${bandVariant("cyan-light")}
          </div>
          <div class="sheet-bottom-tip">
            <span>Tipp: Auf festerem Papier (120–160 g/m²) drucken. Der Strichcode weist dich als verifizierten ehoser labs Wissenschaftler aus.</span>
            <span>Format je Armband: ca. 262 × 29 mm</span>
          </div>
        </div>
      `;
    }

    if (sheetKey === "tisch") {
      return `
        <div class="a4-sheet portrait">
          ${sheetHeaderHtml(
            `Tisch-Namensschild zum Ausschneiden &amp; Falten`,
            `1. Entlang der grauen Linie ausschneiden &nbsp;·&nbsp; 2. In der Mitte (gestrichelt) falten &nbsp;·&nbsp; 3. Hinstellen`
          )}
          <div class="web-tisch-card">
            <div class="web-tisch-half flipped">
              <div class="web-tisch-brand">${hexLogoSvg(24)}<span>ehoser labs</span></div>
              <div class="web-tisch-name">${displayName}</div>
            </div>
            <div class="web-tisch-fold"></div>
            <div class="web-tisch-half">
              <div class="web-tisch-brand">${hexLogoSvg(24)}<span>ehoser labs</span></div>
              <div class="web-tisch-name">${displayName}</div>
            </div>
          </div>
          <div class="sheet-bottom-tip">
            <span>Tipp: Auf etwas festerem Papier (160–250 g/m²) drucken oder auf Karton kleben.</span>
            <span>A4 Hochformat</span>
          </div>
        </div>
      `;
    }

    if (sheetKey === "halter") {
      return `
        <div class="a4-sheet portrait">
          ${sheetHeaderHtml(
            `Ausweis-Halter zum Basteln (Tasche)`,
            `Ausschneiden, Sichtfenster heraustrennen, falten und an den schraffierten Laschen zusammenkleben.`
          )}
          <div class="web-halter-wrap">
            <div class="web-halter-top-row">
              <div class="web-halter-tab"><span>KLEBEN</span></div>
              <div class="web-halter-back">
                <div class="web-halter-slot"></div>
                <strong>RÜCKSEITE (Halter-Innenseite)</strong>
                <span style="font-size:7.5pt;color:#64748b;margin-top:2mm;">Schlitz oben für Umhängeband ausschneiden</span>
              </div>
              <div class="web-halter-tab"><span>KLEBEN</span></div>
            </div>
            <div class="web-halter-fold-line">FALTEN (nach oben klappen)</div>
            <div class="web-halter-front">
              <div class="web-halter-window">
                <strong>SICHTFENSTER AUSSCHNEIDEN</strong>
                <span>Aussparung für das Namensschild (${displayName})</span>
              </div>
            </div>
          </div>
          <div class="sheet-bottom-tip">
            <span>1. Äußere Form inkl. KLEBEN-Laschen ausschneiden · 2. Sichtfenster &amp; Schlitz ausschneiden · 3. Laschen innen festkleben</span>
            <span>A4 Hochformat</span>
          </div>
        </div>
      `;
    }

    if (sheetKey === "lanyard") {
      const logoUnit = `<div class="web-lanyard-logo-item">${hexLogoSvg(12)}<span>ehoser labs</span></div>`;
      const stripCol = (num) => `
        <div class="web-lanyard-col">
          <span class="web-lanyard-label">Band ${num}</span>
          <div class="web-lanyard-strip">
            <div class="web-lanyard-logos">${logoUnit.repeat(5)}</div>
            <div class="web-lanyard-glue">KLEBEN</div>
          </div>
        </div>
      `;
      return `
        <div class="a4-sheet portrait">
          ${sheetHeaderHtml(
            `Umhängeband (Lanyard) &amp; Halter-Clip`,
            `Streifen ausschneiden und an den schraffierten KLEBEN-Laschen zu einem langen Band zusammenkleben.`
          )}
          <div class="web-lanyard-grid">
            ${stripCol(1)}${stripCol(2)}${stripCol(3)}${stripCol(4)}
            <div class="web-lanyard-col">
              <span class="web-lanyard-label">Clip</span>
              <div class="web-lanyard-clip">
                <div style="flex:1;"></div>
                <div class="web-lanyard-glue">KLEBEN</div>
              </div>
            </div>
          </div>
          <div class="sheet-bottom-tip">
            <span>Alle 4 Band-Streifen an den KLEBEN-Enden zu einem Ring kleben. Clip durch den Schlitz vom Ausweis-Halter fädeln.</span>
            <span>A4 Hochformat</span>
          </div>
        </div>
      `;
    }

    if (sheetKey === "mitarbeiterkarte") {
      const roleText = escapeHtml(account.focus || "Wissenschaftler · ehoser labs");
      const sciIdText = escapeHtml(account.scientistId || "EL-01");
      const contactText = escapeHtml(account.contact || "ehoser labs");
      const portraitContent = account.photoDataUrl
        ? `<img src="${account.photoDataUrl}" alt="Foto ${displayName}" />`
        : `<svg viewBox="0 0 48 56" width="32" height="38" aria-hidden="true">
             <circle cx="24" cy="18" r="8.5" fill="#CBD5E1"/>
             <path d="M9 48c0-8.5 6.5-14 15-14s15 5.5 15 14" fill="#CBD5E1"/>
           </svg>`;

      const cardPair = `
        <div class="web-idcard-pair-wrap">
          <div class="web-idcard-crop tl"></div>
          <div class="web-idcard-crop tr"></div>
          <div class="web-idcard-crop bl"></div>
          <div class="web-idcard-crop br"></div>
          <div class="web-idcard-pair">
            <div class="web-idcard-face front">
              <div class="web-idcard-topbar"></div>
              <div class="web-idcard-head">
                <div class="web-idcard-brand">
                  ${hexLogoSvg(15)}
                  <span>ehoser labs</span>
                </div>
                <span class="web-idcard-type">Mitarbeiter-Karte</span>
              </div>
              <div class="web-idcard-body">
                <div class="web-idcard-photo">${portraitContent}</div>
                <div class="web-idcard-details">
                  <span class="web-idcard-name">${displayName}</span>
                  <span class="web-idcard-role">${roleText}</span>
                  <span class="web-idcard-id">ID: ${sciIdText}</span>
                </div>
              </div>
              <div class="web-idcard-foot">
                <span>${contactText}</span>
                <span class="mono">EL-01</span>
              </div>
            </div>
            <div class="web-idcard-face back">
              <div class="web-idcard-topbar"></div>
              <div class="web-idcard-head">
                <div class="web-idcard-brand">
                  ${hexLogoSvg(15)}
                  <span>ehoser labs</span>
                </div>
                <span class="web-idcard-type">Rückseite</span>
              </div>
              <div class="web-idcard-back-center">
                <span class="web-idcard-back-note">${displayName} · Verifizierter Mitarbeiter</span>
                <div class="web-idcard-back-barcode">
                  ${barcodeSvg}
                  <span class="wb-barcode-label">${escapeHtml(barcodeText)}</span>
                </div>
              </div>
              <div class="web-idcard-foot">
                <span>An der Mittellinie falten &amp; kleben</span>
                <span>85,6 × 54 mm</span>
              </div>
            </div>
          </div>
        </div>
      `;
      return `
        <div class="a4-sheet portrait">
          ${sheetHeaderHtml(
            `Mitarbeiter-Karte (2 Stück)`,
            `1. Entlang der grauen Linie ausschneiden · 2. An der gestrichelten Mittellinie falten · 3. Rückseiten zusammenkleben`
          )}
          <div class="web-idcards-stack">
            ${cardPair}
            ${cardPair}
          </div>
          <div class="sheet-bottom-tip">
            <span>Tipp: Auf etwas festerem Papier (160–250 g/m²) drucken oder ein Foto in den Einstellungen hinterlegen.</span>
            <span>A4 Hochformat · 2 Stück</span>
          </div>
        </div>
      `;
    }

    // badges
    const badgeCard = `
      <div class="web-badge-item">
        <div class="web-badge-bar"></div>
        <div class="web-badge-slot"></div>
        <div class="web-badge-brand">${hexLogoSvg(16)}<span>ehoser labs</span></div>
        <div class="web-badge-name">${displayName}</div>
      </div>
    `;
    return `
      <div class="a4-sheet portrait">
        ${sheetHeaderHtml(
          `Ansteck- &amp; Lanyard-Namensschilder (6 Stück)`,
          `Entlang der grauen Linien ausschneiden. Oben ist eine Loch-Markierung für ein Schlüsselband.`
        )}
        <div class="web-badges-grid">
          ${badgeCard.repeat(6)}
        </div>
        <div class="sheet-bottom-tip">
          <span>Format je Schild: ca. 90 × 58 mm (passend für den Ausweis-Halter).</span>
          <span>A4 Hochformat</span>
        </div>
      </div>
    `;
  };

  // Scale mini previews & modal preview cleanly
  const renderMiniPreviews = () => {
    const map = [
      { id: "miniPreviewArmband", key: "armband", scale: 0.214 },
      { id: "miniPreviewTisch", key: "tisch", scale: 0.156 },
      { id: "miniPreviewBadges", key: "badges", scale: 0.156 },
      { id: "miniPreviewHalter", key: "halter", scale: 0.156 },
      { id: "miniPreviewLanyard", key: "lanyard", scale: 0.156 },
      { id: "miniPreviewMitarbeiterkarte", key: "mitarbeiterkarte", scale: 0.156 },
    ];
    map.forEach(({ id, key, scale }) => {
      const mount = document.getElementById(id);
      if (!mount) return;
      mount.innerHTML = `<div style="transform:scale(${scale});transform-origin:top left;">${buildSheetHtml(key)}</div>`;
    });
  };

  const syncAccountUI = () => {
    const rawName = account.name.trim();
    const cleanName = rawName || "Gast";
    const headerLabel = document.getElementById("headerAccountLabel");
    const statusDot = document.getElementById("accountStatusDot");
    const quickInput = document.getElementById("quickNameInput");
    const settingsName = document.getElementById("settingsNameInput");
    const settingsContact = document.getElementById("settingsContactInput");
    const settingsId = document.getElementById("settingsScientistId");
    const settingsState = document.getElementById("settingsVerifiedState");
    const currentCodeEl = document.getElementById("currentBarcodeCode");

    if (headerLabel) {
      headerLabel.textContent = account.joined ? `${cleanName} · Konto` : "Einstellungen";
    }
    if (statusDot) {
      statusDot.classList.toggle("online", Boolean(account.joined));
    }
    if (quickInput && document.activeElement !== quickInput) {
      quickInput.value = rawName;
    }
    if (settingsName && document.activeElement !== settingsName) {
      settingsName.value = rawName;
    }
    if (settingsContact && document.activeElement !== settingsContact) {
      settingsContact.value = account.contact || "";
    }
    if (settingsId) {
      settingsId.textContent = account.scientistId || "—";
    }
    if (settingsState) {
      settingsState.textContent = account.joined
        ? "Verifizierter Wissenschaftler"
        : "Gast (noch nicht beigetreten)";
    }
    if (currentCodeEl) {
      currentCodeEl.textContent = getBarcodePayload();
    }

    renderMiniPreviews();
  };

  // Live Name Input in Labs Artikel
  const quickNameInput = document.getElementById("quickNameInput");
  quickNameInput?.addEventListener("input", () => {
    account.name = quickNameInput.value;
    saveAccount();
    syncAccountUI();
  });

  // 8. Sheet Preview & Print Modal
  const sheetModal = document.getElementById("sheetModal");
  const sheetModalTitle = document.getElementById("sheetModalTitle");
  const sheetPreviewMount = document.getElementById("sheetPreviewMount");
  const printArea = document.getElementById("printArea");
  let activeSheetKey = "armband";

  const fitSheetPreview = () => {
    if (!sheetPreviewMount) return;
    const isLandscape = SHEET_META[activeSheetKey]?.orientation === "landscape";
    const sheetPxW = isLandscape ? 1122 : 794;
    const availW = Math.min(window.innerWidth * 0.84, 920);
    const scale = Math.min(0.82, availW / sheetPxW);
    sheetPreviewMount.style.width = `${Math.round(sheetPxW * scale)}px`;
    const sheetPxH = isLandscape ? 794 : 1122;
    sheetPreviewMount.style.height = `${Math.round(sheetPxH * scale)}px`;
    const inner = sheetPreviewMount.firstElementChild;
    if (inner) {
      inner.style.transform = `scale(${scale})`;
      inner.style.transformOrigin = "top left";
    }
  };

  const openSheetModal = (sheetKey) => {
    if (!sheetModal || !sheetPreviewMount || !SHEET_META[sheetKey]) return;
    activeSheetKey = sheetKey;
    if (sheetModalTitle) sheetModalTitle.textContent = SHEET_META[sheetKey].title;
    sheetPreviewMount.innerHTML = buildSheetHtml(sheetKey);
    sheetModal.hidden = false;
    fitSheetPreview();
  };

  const printSheet = (sheetKey) => {
    if (!printArea || !SHEET_META[sheetKey]) return;
    const orientation = SHEET_META[sheetKey].orientation;
    let pageStyle = document.getElementById("dynamicPrintPageStyle");
    if (!pageStyle) {
      pageStyle = document.createElement("style");
      pageStyle.id = "dynamicPrintPageStyle";
      document.head.appendChild(pageStyle);
    }
    pageStyle.textContent = `@media print { @page { size: A4 ${orientation}; margin: 0; } }`;
    printArea.innerHTML = buildSheetHtml(sheetKey);
    window.print();
  };

  document.querySelectorAll("[data-open-sheet]").forEach((el) => {
    el.addEventListener("click", () => {
      const key = el.getAttribute("data-open-sheet");
      if (key) openSheetModal(key);
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const key = el.getAttribute("data-open-sheet");
        if (key) openSheetModal(key);
      }
    });
  });

  document.getElementById("closeSheetBtn")?.addEventListener("click", () => {
    if (sheetModal) sheetModal.hidden = true;
  });

  document.getElementById("printSheetBtn")?.addEventListener("click", () => {
    printSheet(activeSheetKey);
  });

  sheetModal?.addEventListener("click", (e) => {
    if (e.target === sheetModal) sheetModal.hidden = true;
  });

  window.addEventListener("resize", () => {
    if (sheetModal && !sheetModal.hidden) fitSheetPreview();
  });

  // 9. Real-Time 3D Bastel-Tutorial Engine (3D Tisch, 3D Schere, Werkzeuge & Papier)
  const tutorialModal = document.getElementById("tutorialModal");
  const tutorialModalTitle = document.getElementById("tutorialModalTitle");
  const tutorialCanvas = document.getElementById("tutorial3dCanvas");
  const tutorialViewport = document.getElementById("tutorialViewport");
  const tutorialStepDesc = document.getElementById("tutorialStepDesc");
  const tutorialAutoPlayBtn = document.getElementById("tutorialAutoPlayBtn");
  let activeTutorialKey = "armband";
  let activeTutorialStep = 0;
  let tutorialAutoPlay = true;
  let tutRafId = null;
  let tutStartTime = 0;
  let tutStepSwitchTime = 0;

  // Interactive 3D camera orbit state
  let camYaw = -0.42;
  let camPitch = 0.50;
  let isDragging3D = false;
  let dragLastX = 0;
  let dragLastY = 0;

  const TUTORIAL_DATA = {
    armband: {
      title: "3D-Tutorial: Wissenschaftler-Armband",
      steps: {
        0: "Schritt 0 — Vorbereiten: Lege das gedruckte A4-Blatt auf die Schneidematte. Bereite Schere, Klebestift (oder Klebeband) und Lineal auf dem Tisch vor.",
        1: "Schritt 1 — Ausschneiden: Schneide mit der Schere sauber entlang der grauen Außenlinien eines Armband-Streifens.",
        2: "Schritt 2 — Kleben & Biegen: Trage Kleber auf die linke Klebefläche auf, lege das Band ums Handgelenk und wähle Größe S, M oder L.",
        3: "Schritt 3 — Fertig & Scannen: Das geschlossene Armband sitzt am Handgelenk. Der Strichcode zeigt nach außen und kann gescannt werden!",
      },
    },
    tisch: {
      title: "3D-Tutorial: Tisch-Namensschild",
      steps: {
        0: "Schritt 0 — Vorbereiten: Lege das A4-Blatt (am besten 160–250 g/m² Papier), Schere und Lineal auf die Werkbank.",
        1: "Schritt 1 — Ausschneiden: Schneide das große Rechteck mit der Schere entlang der äußeren grauen Linie aus.",
        2: "Schritt 2 — Falten: Knicke das Schild entlang der gestrichelten Mittellinie mit Hilfe des Lineals sauber nach hinten.",
        3: "Schritt 3 — Fertig: Stelle das dreieckige Namensschild auf den Tisch — dein Name ist nun von vorne und hinten lesbar.",
      },
    },
    badges: {
      title: "3D-Tutorial: Ansteck- & Lanyard-Badges",
      steps: {
        0: "Schritt 0 — Vorbereiten: Lege den 6er-Bogen auf die Schneidematte und halte Schere, Stift, Kleber und Locher auf dem 3D-Tisch bereit.",
        1: "Schritt 1 — Ausschneiden: Schneide eines der 6 Namensschilder entlang der grauen Trennlinien mit der 3D-Schere aus.",
        2: "Schritt 2 — Lochen & Einlegen: Stanze oben die markierte Öffnung für den Clip oder stecke das Schild in den Ausweis-Halter.",
        3: "Schritt 3 — Fertig: Dein ehoser labs Badge ist einsatzbereit am Schlüsselband oder Anstecker.",
      },
    },
    halter: {
      title: "3D-Tutorial: Ausweis-Halter (Tasche)",
      steps: {
        0: "Schritt 0 — Vorbereiten: Lege den Halter-Bogen auf den Tisch und bereite 3D-Schere, 3D-Stift, 3D-Kleber und Lineal vor.",
        1: "Schritt 1 — Ausschneiden: Schneide die äußere Form inkl. der beiden KLEBEN-Laschen sowie das Sichtfenster aus.",
        2: "Schritt 2 — Kleben & Falten: Trage mit dem 3D-Klebestift Kleber auf beide seitlichen Laschen auf und klappe die Vorderseite nach oben.",
        3: "Schritt 3 — Fertig: Dein Ausweis-Halter ist zusammengeklebt! Schiebe oben dein Namensschild hinein.",
      },
    },
    lanyard: {
      title: "3D-Tutorial: Umhängeband (Lanyard) & Clip",
      steps: {
        0: "Schritt 0 — Vorbereiten: Lege die 4 Band-Streifen und den Clip auf die Schneidematte. Schere, Stift und Klebestift liegen bereit.",
        1: "Schritt 1 — Ausschneiden: Schneide alle 4 ehoser labs Streifen und den schmalen Halter-Clip sauber aus.",
        2: "Schritt 2 — Zusammenkleben: Trage mit dem 3D-Kleber auf den KLEBEN-Enden Klebstoff auf und verbinde alle 4 Streifen zu einem langen Band.",
        3: "Schritt 3 — Fertig: Fädle den Clip durch den Ausweis-Halter und klebe ihn um das Umhängeband!",
      },
    },
    mitarbeiterkarte: {
      title: "3D-Tutorial: Mitarbeiter-Karte",
      steps: {
        0: "Schritt 0 — Vorbereiten: Lege den Bogen auf die 3D-Werkbank. Halte Schere, Klebestift, Stift und Lineal bereit.",
        1: "Schritt 1 — Ausschneiden: Schneide das doppelte Karten-Rechteck (Vorder- und Rückseite zusammen) sauber entlang der Außenlinie aus.",
        2: "Schritt 2 — Kleben & Falten: Trage mit dem 3D-Klebestift Kleber auf die Rückseite auf und falte die Karte an der Mittellinie exakt zusammen.",
        3: "Schritt 3 — Fertig & Scannen: Deine stabile Mitarbeiter-Karte ist einsatzbereit — inklusive Strichcode auf der Rückseite!",
      },
    },
  };

  // 3D Math & Painter Renderer
  const v3 = (x, y, z) => ({ x, y, z });

  const project3D = (p, w, h, yaw, pitch) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    // Rotate around Y (yaw)
    const x1 = p.x * cy - p.z * sy;
    const z1 = p.x * sy + p.z * cy;
    // Rotate around X (pitch)
    const y2 = p.y * cp - z1 * sp;
    const z2 = p.y * sp + z1 * cp;
    const camDist = 470;
    const fov = 560;
    const denom = Math.max(80, camDist + z2);
    const scale = fov / denom;
    return {
      sx: w * 0.5 + x1 * scale,
      sy: h * 0.53 + y2 * scale,
      z: z2,
      scale,
    };
  };

  const shadeHex = (hex, factor) => {
    const clean = hex.replace("#", "");
    const num = parseInt(clean, 16);
    const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
    const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  };

  const render3DScene = (now) => {
    if (!tutorialCanvas || !tutorialModal || tutorialModal.hidden) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = tutorialCanvas.getBoundingClientRect();
    const cssW = Math.max(320, rect.width || 760);
    const cssH = Math.max(240, rect.height || 360);
    if (tutorialCanvas.width !== Math.round(cssW * dpr) || tutorialCanvas.height !== Math.round(cssH * dpr)) {
      tutorialCanvas.width = Math.round(cssW * dpr);
      tutorialCanvas.height = Math.round(cssH * dpr);
    }

    const ctx = tutorialCanvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const t = (now - tutStartTime) / 1000;
    const stepElapsed = (now - tutStepSwitchTime) / 1000;

    // Auto-advance every 4.2s when enabled
    if (tutorialAutoPlay && stepElapsed > 4.2) {
      activeTutorialStep = (activeTutorialStep + 1) % 4;
      tutStepSwitchTime = now;
      updateTutorialUI();
    }

    const yaw = camYaw + (isDragging3D ? 0 : Math.sin(t * 0.45) * 0.08);
    const pitch = camPitch;

    const faces = [];
    const proj = (p) => project3D(p, cssW, cssH, yaw, pitch);

    const addQuad = (pts, color, stroke = null, label = null, labelColor = "#0F172A") => {
      const p2 = pts.map(proj);
      const avgZ = (p2[0].z + p2[1].z + p2[2].z + p2[3].z) / 4;
      // Compute simple lighting from 3D normal
      const ax = pts[1].x - pts[0].x, ay = pts[1].y - pts[0].y, az = pts[1].z - pts[0].z;
      const bx = pts[3].x - pts[0].x, by = pts[3].y - pts[0].y, bz = pts[3].z - pts[0].z;
      const nx = ay * bz - az * by;
      const ny = az * bx - ax * bz;
      const nz = ax * by - ay * bx;
      const len = Math.hypot(nx, ny, nz) || 1;
      const dot = (-0.35 * nx - 0.85 * ny - 0.38 * nz) / len;
      const light = 0.78 + Math.max(-0.22, Math.min(0.24, dot * 0.25));
      faces.push({
        z: avgZ,
        draw: () => {
          ctx.beginPath();
          ctx.moveTo(p2[0].sx, p2[0].sy);
          ctx.lineTo(p2[1].sx, p2[1].sy);
          ctx.lineTo(p2[2].sx, p2[2].sy);
          ctx.lineTo(p2[3].sx, p2[3].sy);
          ctx.closePath();
          ctx.fillStyle = shadeHex(color, light);
          ctx.fill();
          if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          if (label) {
            const cx = (p2[0].sx + p2[1].sx + p2[2].sx + p2[3].sx) / 4;
            const cy = (p2[0].sy + p2[1].sy + p2[2].sy + p2[3].sy) / 4;
            ctx.fillStyle = labelColor;
            ctx.font = `700 ${Math.max(9, Math.round(12 * p2[0].scale))}px "Segoe UI", sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(label, cx, cy);
          }
        },
      });
    };

    const addBox = (cx, cy, cz, w, h, d, colorTop, colorSide, stroke = null) => {
      const hw = w / 2, hh = h / 2, hd = d / 2;
      const p = [
        v3(cx - hw, cy - hh, cz - hd), v3(cx + hw, cy - hh, cz - hd),
        v3(cx + hw, cy - hh, cz + hd), v3(cx - hw, cy - hh, cz + hd),
        v3(cx - hw, cy + hh, cz - hd), v3(cx + hw, cy + hh, cz - hd),
        v3(cx + hw, cy + hh, cz + hd), v3(cx - hw, cy + hh, cz + hd),
      ];
      addQuad([p[0], p[1], p[2], p[3]], colorTop, stroke); // top
      addQuad([p[4], p[5], p[6], p[7]], colorSide, stroke); // bottom
      addQuad([p[0], p[1], p[5], p[4]], colorSide, stroke); // front
      addQuad([p[2], p[3], p[7], p[6]], colorSide, stroke); // back
      addQuad([p[1], p[2], p[6], p[5]], colorSide, stroke); // right
      addQuad([p[3], p[0], p[4], p[7]], colorSide, stroke); // left
    };

    const addLine3D = (a, b, color, width = 1.6, dash = []) => {
      const pa = proj(a), pb = proj(b);
      faces.push({
        z: (pa.z + pb.z) / 2 - 0.5,
        draw: () => {
          ctx.save();
          ctx.beginPath();
          ctx.setLineDash(dash);
          ctx.moveTo(pa.sx, pa.sy);
          ctx.lineTo(pb.sx, pb.sy);
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.stroke();
          ctx.restore();
        },
      });
    };

    // 1. 3D Lab Workbench Table & Cutting Mat
    addBox(0, 8, 0, 360, 14, 230, "#E2C6A6", "#B6916D", "#9C7856"); // Oak tabletop
    addBox(-155, 62, -92, 16, 94, 16, "#1E293B", "#0F172A"); // Table legs
    addBox(155, 62, -92, 16, 94, 16, "#1E293B", "#0F172A");
    addBox(-155, 62, 92, 16, 94, 16, "#1E293B", "#0F172A");
    addBox(155, 62, 92, 16, 94, 16, "#1E293B", "#0F172A");

    // Cutting mat on table (y = 0)
    addQuad(
      [v3(-135, -0.5, -86), v3(135, -0.5, -86), v3(135, -0.5, 86), v3(-135, -0.5, 86)],
      "#0F172A",
      "#06B6D4"
    );
    for (let gx = -120; gx <= 120; gx += 30) {
      addLine3D(v3(gx, -0.8, -82), v3(gx, -0.8, 82), "rgba(6,182,212,0.22)", 1);
    }
    for (let gz = -60; gz <= 60; gz += 30) {
      addLine3D(v3(-130, -0.8, gz), v3(130, -0.8, gz), "rgba(6,182,212,0.22)", 1);
    }

    // Helper: 3D Scissors (two pivoting blades + two handles)
    const draw3DScissors = (sx, sy, sz, rotY, openRad) => {
      const rotPt = (lx, ly, lz) => {
        const c = Math.cos(rotY), s = Math.sin(rotY);
        return v3(sx + lx * c - lz * s, sy + ly, sz + lx * s + lz * c);
      };
      const drawBlade = (ang, handleCol) => {
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const bp = (bx, bz) => rotPt(bx * ca - bz * sa, 0, bx * sa + bz * ca);
        // Metallic blade
        addQuad([bp(0, -2), bp(38, -0.8), bp(38, 1.2), bp(0, 2.5)], "#E2E8F0", "#64748B");
        // Handle arm + ring box
        addQuad([bp(-28, -3), bp(0, -2), bp(0, 2), bp(-28, 3)], handleCol, "#0F172A");
        addQuad([bp(-42, -8), bp(-26, -8), bp(-26, 8), bp(-42, 8)], handleCol, "#0F172A");
      };
      drawBlade(openRad, "#0F172A");
      drawBlade(-openRad, "#06B6D4");
    };

    // Helper: 3D Glue Stick (Klebestift) + optional active glue streak
    const draw3DGlueStick = (gx, gy, gz, upright = false) => {
      if (upright) {
        addBox(gx, gy - 14, gz, 14, 28, 14, "#FFFFFF", "#E2E8F0", "#94A3B8");
        addBox(gx, gy - 30, gz, 15, 7, 15, "#06B6D4", "#0891B2", "#0F172A");
        addBox(gx, gy - 2, gz, 10, 4, 10, "#BAE6FD", "#7DD3FC", "#06B6D4");
      } else {
        addBox(gx, gy - 6, gz, 34, 12, 12, "#FFFFFF", "#CBD5E1", "#94A3B8");
        addBox(gx + 19, gy - 6, gz, 10, 13, 13, "#06B6D4", "#0891B2", "#0F172A");
      }
    };

    // Helper: 3D Pen / Marker (Stift)
    const draw3DPen = (px, py, pz, upright = false) => {
      if (upright) {
        addBox(px, py - 24, pz, 7, 42, 7, "#0F172A", "#1E293B", "#06B6D4");
        addBox(px, py - 4, pz, 4, 6, 4, "#06B6D4", "#0891B2", "#0F172A");
      } else {
        addBox(px, py - 3.5, pz, 48, 6, 6, "#0F172A", "#1E293B", "#334155");
        addBox(px + 26, py - 3.5, pz, 8, 5, 5, "#06B6D4", "#0891B2", "#0F172A");
      }
    };

    // Helper: 3D Ruler (Lineal)
    const draw3DRuler = (rx, ry, rz) => {
      addBox(rx, ry - 1.5, rz, 14, 2.5, 110, "#94A3B8", "#64748B", "#0F172A");
      addLine3D(v3(rx + 4, ry - 3, rz - 50), v3(rx + 4, ry - 3, rz + 50), "#06B6D4", 1.5);
    };

    // Always keep prep tools visible on table corner when not actively in hand
    const userName = (account.name || "Gast").trim() || "Gast";
    const s = activeTutorialStep;

    // 2. Render Sheet-Specific 3D Craft Animation
    if (activeTutorialKey === "armband") {
      if (s === 0) {
        // Prep: Flat A4 sheet + 3D tools (Schere, Kleber, Stift, Lineal) on the 3D table
        addQuad([v3(-95, -1.6, -55), v3(95, -1.6, -55), v3(95, -1.6, 55), v3(-95, -1.6, 55)], "#FFFFFF", "#94A3B8", `ehoser labs · ${userName}`);
        for (let bz = -36; bz <= 36; bz += 24) {
          addLine3D(v3(-85, -2.0, bz), v3(85, -2.0, bz), "#06B6D4", 1.5, [4, 3]);
        }
        draw3DRuler(-115, 0, 0);
        draw3DScissors(95, -6 + Math.sin(t * 2.5) * 2, 55, -0.5, 0.22);
        draw3DGlueStick(-80, 0, 72, false);
        draw3DPen(20 + Math.sin(t * 2) * 14, -1, 70, false);
      } else if (s === 1) {
        // Cut: 3D scissors glide and snip along the band edge
        const cutProg = (t * 0.45) % 1;
        const cutX = -85 + cutProg * 170;
        const snip = 0.08 + Math.abs(Math.sin(t * 9)) * 0.28;
        addQuad([v3(-90, -1.6, -24), v3(90, -1.6, -24), v3(90, -1.6, 24), v3(-90, -1.6, 24)], "#FFFFFF", "#94A3B8", `ehoser labs · ${userName}`);
        addLine3D(v3(-90, -2.1, -16), v3(cutX, -2.1, -16), "#0F172A", 2);
        addLine3D(v3(cutX, -2.1, -16), v3(90, -2.1, -16), "#94A3B8", 1.2, [4, 4]);
        draw3DScissors(cutX - 18, -7, -16, 0.05, snip);
        draw3DGlueStick(-110, 0, 62, false);
        draw3DPen(90, 0, 68, false);
      } else if (s === 2) {
        // Glue & Bend in 3D: strip curves into an arc while glue stick applies glue
        const bend = 0.5 + 0.45 * Math.sin(t * 1.8);
        const segs = 14;
        const radius = 120 - bend * 78;
        for (let i = 0; i < segs; i++) {
          const a0 = -Math.PI * (0.45 * bend) + (i / segs) * Math.PI * (0.9 * bend);
          const a1 = -Math.PI * (0.45 * bend) + ((i + 1) / segs) * Math.PI * (0.9 * bend);
          const x0 = Math.sin(a0) * radius, y0 = -18 - (1 - Math.cos(a0)) * radius * 0.55;
          const x1 = Math.sin(a1) * radius, y1 = -18 - (1 - Math.cos(a1)) * radius * 0.55;
          const col = i === 0 ? "#BAE6FD" : i % 2 === 0 ? "#FFFFFF" : "#F8FAFC";
          addQuad(
            [v3(x0, y0, -14), v3(x1, y1, -14), v3(x1, y1, 14), v3(x0, y0, 14)],
            col,
            "#06B6D4",
            i === Math.floor(segs / 2) ? userName : null
          );
        }
        draw3DGlueStick(-75 + Math.sin(t * 3) * 10, -8, 42, true);
        draw3DPen(95, 0, 68, false);
      } else {
        // Finished 3D closed ring + laser barcode scan
        const segs = 20;
        const R = 44;
        const spin = t * 0.7;
        for (let i = 0; i < segs; i++) {
          const a0 = spin + (i / segs) * Math.PI * 2;
          const a1 = spin + ((i + 1) / segs) * Math.PI * 2;
          const p0 = v3(Math.cos(a0) * R, -32, Math.sin(a0) * R);
          const p1 = v3(Math.cos(a1) * R, -32, Math.sin(a1) * R);
          const p2 = v3(Math.cos(a1) * R, -12, Math.sin(a1) * R);
          const p3 = v3(Math.cos(a0) * R, -12, Math.sin(a0) * R);
          const isFront = i === 0 || i === 1;
          addQuad([p0, p1, p2, p3], isFront ? "#FFFFFF" : "#0F172A", "#06B6D4", i === 0 ? userName : null);
        }
        const scanY = -30 + ((Math.sin(t * 4) + 1) * 0.5) * 16;
        addLine3D(v3(-52, scanY, -54), v3(52, scanY, -54), "#22D3EE", 2.5);
        draw3DGlueStick(-110, 0, 65, false);
        draw3DPen(95, 0, 65, false);
      }
    } else if (activeTutorialKey === "tisch") {
      if (s === 0) {
        addQuad([v3(-65, -1.6, -65), v3(65, -1.6, -65), v3(65, -1.6, 65), v3(-65, -1.6, 65)], "#FFFFFF", "#94A3B8", userName);
        addLine3D(v3(-65, -2, 0), v3(65, -2, 0), "#06B6D4", 2, [5, 4]);
        draw3DRuler(-98, 0, 0);
        draw3DScissors(90, -5, 45, -0.4, 0.22);
        draw3DPen(15 + Math.sin(t * 2.5) * 28, -2, 0, true);
        draw3DGlueStick(-95, 0, 68, false);
      } else if (s === 1) {
        const prog = (t * 0.45) % 1;
        const cutX = -65 + prog * 130;
        const snip = 0.08 + Math.abs(Math.sin(t * 9)) * 0.28;
        addQuad([v3(-65, -1.6, -65), v3(65, -1.6, -65), v3(65, -1.6, 65), v3(-65, -1.6, 65)], "#FFFFFF", "#94A3B8", userName);
        addLine3D(v3(-65, -2.1, -65), v3(cutX, -2.1, -65), "#0F172A", 2.2);
        draw3DScissors(cutX - 16, -7, -65, 0, snip);
        draw3DPen(95, 0, 68, false);
      } else {
        const fold = s === 2 ? (0.3 + 0.65 * Math.abs(Math.sin(t * 1.4))) : 1.05;
        const halfH = 56;
        const topY = -Math.sin(fold) * halfH;
        const spanZ = Math.cos(fold) * halfH;
        addQuad([v3(-60, topY, 0), v3(60, topY, 0), v3(60, -1.5, -spanZ), v3(-60, -1.5, -spanZ)], "#FFFFFF", "#94A3B8", `ehoser labs · ${userName}`);
        addQuad([v3(-60, topY, 0), v3(60, topY, 0), v3(60, -1.5, spanZ), v3(-60, -1.5, spanZ)], "#F1F5F9", "#94A3B8", userName);
        addLine3D(v3(-60, topY - 0.5, 0), v3(60, topY - 0.5, 0), "#06B6D4", 3);
        draw3DRuler(-115, 0, 0);
        draw3DPen(95, 0, 68, false);
      }
    } else if (activeTutorialKey === "halter") {
      if (s === 0) {
        addQuad([v3(-65, -1.6, -68), v3(65, -1.6, -68), v3(65, -1.6, 68), v3(-65, -1.6, 68)], "#FFFFFF", "#94A3B8", "AUSWEIS-HALTER");
        addQuad([v3(-42, -2.0, 12), v3(42, -2.0, 12), v3(42, -2.0, 54), v3(-42, -2.0, 54)], "#E2E8F0", "#64748B", "SICHTFENSTER");
        draw3DRuler(-112, 0, 0);
        draw3DScissors(92, -5, 40, -0.5, 0.22);
        draw3DGlueStick(-85, 0, 72, false);
        draw3DPen(85, 0, 72, false);
      } else if (s === 1) {
        const prog = (t * 0.45) % 1;
        const cutX = -42 + prog * 84;
        addQuad([v3(-60, -1.6, -64), v3(60, -1.6, -64), v3(60, -1.6, 64), v3(-60, -1.6, 64)], "#FFFFFF", "#94A3B8");
        addQuad([v3(-42, -2.0, 10), v3(42, -2.0, 10), v3(42, -2.0, 50), v3(-42, -2.0, 50)], "#0F172A", "#06B6D4");
        draw3DScissors(cutX - 14, -7, 10, 0, 0.1 + Math.abs(Math.sin(t * 9)) * 0.26);
        draw3DGlueStick(-95, 0, 70, false);
      } else if (s === 2) {
        // Glue stick applying glue on left/right tabs + folding front up
        const fold = 0.35 + 0.55 * Math.abs(Math.sin(t * 1.4));
        addQuad([v3(-52, -1.6, -55), v3(52, -1.6, -55), v3(52, -1.6, 0), v3(-52, -1.6, 0)], "#FFFFFF", "#94A3B8", "RÜCKSEITE");
        addQuad([v3(-64, -1.6, -55), v3(-52, -1.6, -55), v3(-52, -1.6, 0), v3(-64, -1.6, 0)], "#BAE6FD", "#06B6D4");
        addQuad([v3(52, -1.6, -55), v3(64, -1.6, -55), v3(64, -1.6, 0), v3(52, -1.6, 0)], "#BAE6FD", "#06B6D4");
        const fy = -Math.sin(fold) * 52;
        const fz = Math.cos(fold) * 52;
        addQuad([v3(-52, -1.6, 0), v3(52, -1.6, 0), v3(52, fy, fz), v3(-52, fy, fz)], "#F8FAFC", "#06B6D4", "FENSTER");
        draw3DGlueStick(-58, -6, -28 + Math.sin(t * 3) * 16, true);
      } else {
        // Finished holder with badge sliding in
        const slideY = -36 + Math.sin(t * 2) * 8;
        addBox(0, -28, 0, 92, 56, 6, "#FFFFFF", "#E2E8F0", "#06B6D4");
        addQuad([v3(-38, slideY - 22, -4), v3(38, slideY - 22, -4), v3(38, slideY + 12, -4), v3(-38, slideY + 12, -4)], "#ECFEFF", "#0F172A", userName);
      }
    } else if (activeTutorialKey === "lanyard") {
      if (s === 0) {
        for (let i = -1.5; i <= 1.5; i += 1) {
          addQuad([v3(i * 34 - 8, -1.6, -65), v3(i * 34 + 8, -1.6, -65), v3(i * 34 + 8, -1.6, 65), v3(i * 34 - 8, -1.6, 65)], "#FFFFFF", "#06B6D4");
        }
        draw3DScissors(95, -5, 45, -0.5, 0.22);
        draw3DGlueStick(-95, 0, 68, false);
        draw3DPen(95, 0, 72, false);
      } else if (s === 1) {
        const cutZ = -65 + ((t * 0.45) % 1) * 130;
        addQuad([v3(-10, -1.6, -65), v3(10, -1.6, -65), v3(10, -1.6, 65), v3(-10, -1.6, 65)], "#FFFFFF", "#06B6D4", "BAND");
        draw3DScissors(-12, -7, cutZ, 1.55, 0.1 + Math.abs(Math.sin(t * 9)) * 0.25);
      } else if (s === 2) {
        addQuad([v3(-75, -1.6, -10), v3(0, -1.6, -10), v3(0, -1.6, 10), v3(-75, -1.6, 10)], "#FFFFFF", "#06B6D4", "BAND 1");
        addQuad([v3(-12, -2.0, -10), v3(75, -2.0, -10), v3(75, -2.0, 10), v3(-12, -2.0, 10)], "#ECFEFF", "#0F172A", "BAND 2");
        draw3DGlueStick(-6, -6, Math.sin(t * 3) * 8, true);
      } else {
        // Finished Lanyard loop + Holder
        addLine3D(v3(-36, -98, 0), v3(0, -38, 0), "#0F172A", 4);
        addLine3D(v3(36, -98, 0), v3(0, -38, 0), "#06B6D4", 4);
        addBox(0, -18, 0, 68, 42, 5, "#FFFFFF", "#E2E8F0", "#06B6D4");
        addQuad([v3(-28, -32, -3.2), v3(28, -32, -3.2), v3(28, -4, -3.2), v3(-28, -4, -3.2)], "#FFFFFF", "#0F172A", userName);
      }
    } else if (activeTutorialKey === "mitarbeiterkarte") {
      if (s === 0) {
        addQuad([v3(-84, -1.6, -34), v3(0, -1.6, -34), v3(0, -1.6, 34), v3(-84, -1.6, 34)], "#FFFFFF", "#94A3B8", userName);
        addQuad([v3(0, -1.6, -34), v3(84, -1.6, -34), v3(84, -1.6, 34), v3(0, -1.6, 34)], "#F1F5F9", "#94A3B8", "STRICHCODE");
        addLine3D(v3(0, -2.0, -34), v3(0, -2.0, 34), "#06B6D4", 2, [4, 3]);
        draw3DRuler(-112, 0, 0);
        draw3DScissors(95, -5, 45, -0.5, 0.22);
        draw3DGlueStick(-95, 0, 68, false);
        draw3DPen(90, 0, 70, false);
      } else if (s === 1) {
        const prog = (t * 0.45) % 1;
        const cutX = -84 + prog * 168;
        addQuad([v3(-84, -1.6, -34), v3(84, -1.6, -34), v3(84, -1.6, 34), v3(-84, -1.6, 34)], "#FFFFFF", "#94A3B8", userName);
        addLine3D(v3(-84, -2.1, -34), v3(cutX, -2.1, -34), "#0F172A", 2.2);
        draw3DScissors(cutX - 16, -7, -34, 0, 0.1 + Math.abs(Math.sin(t * 9)) * 0.26);
        draw3DGlueStick(-95, 0, 68, false);
      } else if (s === 2) {
        const fold = 0.2 + 0.85 * Math.abs(Math.sin(t * 1.3));
        const ang = fold * Math.PI;
        const rx = Math.cos(ang) * 76;
        const ry = -2 - Math.sin(ang) * 76;
        addQuad([v3(-76, -1.6, -30), v3(0, -1.6, -30), v3(0, -1.6, 30), v3(-76, -1.6, 30)], "#FFFFFF", "#94A3B8", userName);
        addQuad([v3(0, -1.6, -30), v3(rx, ry, -30), v3(rx, ry, 30), v3(0, -1.6, 30)], "#BAE6FD", "#06B6D4", "KLEBEN");
        draw3DGlueStick(-38, -6, Math.sin(t * 3) * 14, true);
      } else {
        const spin = t * 0.9;
        const hw = 44 * Math.cos(spin);
        const hz = 44 * Math.sin(spin);
        addQuad(
          [v3(-hw, -66, -hz), v3(hw, -66, hz), v3(hw, -16, hz), v3(-hw, -16, -hz)],
          Math.cos(spin) >= 0 ? "#FFFFFF" : "#0F172A",
          "#06B6D4",
          Math.cos(spin) >= 0 ? `ehoser labs · ${userName}` : "VERIFIZIERT",
          Math.cos(spin) >= 0 ? "#0F172A" : "#22D3EE"
        );
        const scanY = -58 + ((Math.sin(t * 4) + 1) * 0.5) * 34;
        addLine3D(v3(-54, scanY, -48), v3(54, scanY, -48), "#22D3EE", 2.5);
        draw3DGlueStick(-110, 0, 65, false);
        draw3DPen(95, 0, 65, false);
      }
    } else {
      // Badges 3D
      if (s === 0) {
        addQuad([v3(-70, -1.6, -65), v3(70, -1.6, -65), v3(70, -1.6, 65), v3(-70, -1.6, 65)], "#FFFFFF", "#94A3B8", `6× ${userName}`);
        draw3DScissors(95, -5, 45, -0.5, 0.22);
        draw3DGlueStick(-95, 0, 70, false);
        draw3DPen(95, 0, 72, false);
        addBox(-95, -10, 34, 26, 18, 22, "#0F172A", "#334155", "#06B6D4"); // Hole punch
      } else if (s === 1) {
        const prog = (t * 0.45) % 1;
        const cutX = -45 + prog * 90;
        addQuad([v3(-45, -1.6, -28), v3(45, -1.6, -28), v3(45, -1.6, 28), v3(-45, -1.6, 28)], "#FFFFFF", "#94A3B8", userName);
        draw3DScissors(cutX - 15, -7, -28, 0, 0.1 + Math.abs(Math.sin(t * 9)) * 0.26);
      } else if (s === 2) {
        addQuad([v3(-45, -1.6, -28), v3(45, -1.6, -28), v3(45, -1.6, 28), v3(-45, -1.6, 28)], "#FFFFFF", "#06B6D4", userName);
        const punchY = -18 + Math.abs(Math.sin(t * 3)) * 12;
        addBox(0, punchY, -20, 28, 16, 22, "#0F172A", "#1E293B", "#06B6D4"); // Pressing hole punch
        draw3DPen(95, 0, 68, false);
      } else {
        const swing = Math.sin(t * 2) * 5;
        addQuad(
          [v3(-45 + swing, -68, -4), v3(45 + swing, -68, -4), v3(45 + swing, -14, 4), v3(-45 + swing, -14, 4)],
          "#FFFFFF",
          "#06B6D4",
          `ehoser labs · ${userName}`
        );
        addLine3D(v3(swing, -68, -2), v3(0, -105, 0), "#0F172A", 3);
      }
    }

    // Painter's sort back-to-front
    faces.sort((a, b) => b.z - a.z);
    for (const f of faces) f.draw();

    tutRafId = requestAnimationFrame(render3DScene);
  };

  const updateTutorialUI = () => {
    const info = TUTORIAL_DATA[activeTutorialKey];
    if (tutorialModalTitle) tutorialModalTitle.textContent = info.title;
    if (tutorialStepDesc) tutorialStepDesc.textContent = info.steps[activeTutorialStep];
    document.querySelectorAll("[data-tut-step]").forEach((btn) => {
      const s = Number(btn.getAttribute("data-tut-step"));
      btn.classList.toggle("active", s === activeTutorialStep);
    });
  };

  const stopTutorialLoop = () => {
    if (tutRafId) {
      cancelAnimationFrame(tutRafId);
      tutRafId = null;
    }
  };

  const startTutorialLoop = () => {
    stopTutorialLoop();
    tutStartTime = performance.now();
    tutStepSwitchTime = tutStartTime;
    tutRafId = requestAnimationFrame(render3DScene);
  };

  const openTutorialModal = (sheetKey) => {
    if (!tutorialModal || !TUTORIAL_DATA[sheetKey]) return;
    activeTutorialKey = sheetKey;
    activeTutorialStep = 0;
    tutorialModal.hidden = false;
    updateTutorialUI();
    startTutorialLoop();
  };

  // Drag-to-orbit 3D camera
  tutorialViewport?.addEventListener("pointerdown", (e) => {
    isDragging3D = true;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!isDragging3D) return;
    const dx = e.clientX - dragLastX;
    const dy = e.clientY - dragLastY;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
    camYaw += dx * 0.008;
    camPitch = Math.max(0.15, Math.min(1.15, camPitch + dy * 0.008));
  });
  window.addEventListener("pointerup", () => {
    isDragging3D = false;
  });

  document.querySelectorAll("[data-open-tutorial]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-open-tutorial");
      if (key) openTutorialModal(key);
    });
  });

  document.getElementById("sheetToTutorialBtn")?.addEventListener("click", () => {
    if (sheetModal) sheetModal.hidden = true;
    openTutorialModal(activeSheetKey);
  });

  document.getElementById("tutorialPrintFromHereBtn")?.addEventListener("click", () => {
    if (tutorialModal) tutorialModal.hidden = true;
    stopTutorialLoop();
    openSheetModal(activeTutorialKey);
  });

  document.querySelectorAll("[data-tut-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTutorialStep = Number(btn.getAttribute("data-tut-step")) || 0;
      tutStepSwitchTime = performance.now();
      updateTutorialUI();
    });
  });

  tutorialAutoPlayBtn?.addEventListener("click", () => {
    tutorialAutoPlay = !tutorialAutoPlay;
    tutorialAutoPlayBtn.textContent = `Auto-Animation: ${tutorialAutoPlay ? "An" : "Aus"}`;
    tutStepSwitchTime = performance.now();
  });

  document.getElementById("closeTutorialBtn")?.addEventListener("click", () => {
    if (tutorialModal) tutorialModal.hidden = true;
    stopTutorialLoop();
  });

  tutorialModal?.addEventListener("click", (e) => {
    if (e.target === tutorialModal) {
      tutorialModal.hidden = true;
      stopTutorialLoop();
    }
  });

  // 10. Settings Modal & JSON Export/Import
  const settingsModal = document.getElementById("settingsModal");
  const openSettings = () => {
    if (!settingsModal) return;
    syncAccountUI();
    settingsModal.hidden = false;
  };

  document.getElementById("openSettingsBtn")?.addEventListener("click", openSettings);
  document.getElementById("openSettingsFromCatalogBtn")?.addEventListener("click", openSettings);
  document.getElementById("closeSettingsBtn")?.addEventListener("click", () => {
    if (settingsModal) settingsModal.hidden = true;
  });
  settingsModal?.addEventListener("click", (e) => {
    if (e.target === settingsModal) settingsModal.hidden = true;
  });

  document.getElementById("openCatalogFromSettingsBtn")?.addEventListener("click", () => {
    if (settingsModal) settingsModal.hidden = true;
    document.getElementById("labs-artikel")?.scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("saveSettingsBtn")?.addEventListener("click", () => {
    const nameVal = document.getElementById("settingsNameInput")?.value.trim() || "";
    const contactVal = document.getElementById("settingsContactInput")?.value.trim() || "";
    const feedback = document.getElementById("settingsFeedback");
    if (!nameVal) {
      if (feedback) {
        feedback.textContent = "Bitte gib einen Namen ein.";
        feedback.classList.add("error");
      }
      return;
    }
    account.name = nameVal;
    account.contact = contactVal;
    saveAccount();
    syncAccountUI();
    if (feedback) {
      feedback.classList.remove("error");
      feedback.textContent = `Gespeichert! Alle Bastelblätter zeigen jetzt „${nameVal}“.`;
    }
  });

  document.getElementById("settingsPhotoInput")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    const feedback = document.getElementById("settingsFeedback");
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 280;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        const ctx = c.getContext("2d");
        ctx?.drawImage(img, 0, 0, c.width, c.height);
        account.photoDataUrl = c.toDataURL("image/jpeg", 0.85);
        saveAccount();
        syncAccountUI();
        if (feedback) {
          feedback.classList.remove("error");
          feedback.textContent = "Passfoto gespeichert und auf der Mitarbeiter-Karte übernommen.";
        }
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  });

  document.getElementById("clearPhotoBtn")?.addEventListener("click", () => {
    account.photoDataUrl = "";
    saveAccount();
    syncAccountUI();
    const feedback = document.getElementById("settingsFeedback");
    if (feedback) {
      feedback.classList.remove("error");
      feedback.textContent = "Passfoto entfernt.";
    }
  });

  document.getElementById("exportJsonBtn")?.addEventListener("click", () => {
    const payload = {
      ...account,
      barcodePayload: getBarcodePayload(),
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = sanitizeBarcodeToken(account.name).toLowerCase();
    a.href = url;
    a.download = `ehoser-labs-account-${slug}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    const jsonFeedback = document.getElementById("jsonFeedback");
    if (jsonFeedback) {
      jsonFeedback.classList.remove("error");
      jsonFeedback.textContent = "Account-JSON heruntergeladen.";
    }
  });

  document.getElementById("importJsonInput")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    const jsonFeedback = document.getElementById("jsonFeedback");
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed.name !== "string") {
        throw new Error("Ungültiges Format");
      }
      account = { ...defaultAccount(), ...parsed };
      saveAccount();
      syncAccountUI();
      if (jsonFeedback) {
        jsonFeedback.classList.remove("error");
        jsonFeedback.textContent = `Account für „${account.name}“ (${account.scientistId}) erfolgreich geladen!`;
      }
    } catch {
      if (jsonFeedback) {
        jsonFeedback.classList.add("error");
        jsonFeedback.textContent = "JSON-Datei konnte nicht gelesen werden.";
      }
    }
    e.target.value = "";
  });

  document.getElementById("logoutResetBtn")?.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    account = defaultAccount();
    syncAccountUI();
    const jsonFeedback = document.getElementById("jsonFeedback");
    if (jsonFeedback) {
      jsonFeedback.classList.remove("error");
      jsonFeedback.textContent = "Lokale Daten zurückgesetzt.";
    }
  });

  // 11. Barcode Scanner / Verification Simulation
  const runVerification = (rawCode) => {
    const code = rawCode.trim().toUpperCase();
    const resultEl = document.getElementById("scanResult");
    const zones = document.querySelectorAll("#accessZonesList li");
    if (!resultEl) return;

    const match = /^EL-SCI-([A-Z0-9]+)-([A-Z0-9.\-]+)$/.exec(code);
    if (match) {
      const [, sciId, sciName] = match;
      resultEl.classList.remove("invalid");
      resultEl.classList.add("verified");
      resultEl.innerHTML = `
        <span class="scan-status-pill">Verifiziert · ehoser labs Wissenschaftler</span>
        <p class="scan-detail"><strong>${escapeHtml(sciName)}</strong> (ID: <span class="mono">${escapeHtml(sciId)}</span>) wurde erfolgreich bestätigt. Zugang zu Standorten &amp; internen Seiten freigeschaltet.</p>
      `;
      zones.forEach((li) => {
        li.classList.add("unlocked");
        const state = li.querySelector(".zone-state");
        if (state) state.textContent = "Freigeschaltet";
      });
    } else {
      resultEl.classList.remove("verified");
      resultEl.classList.add("invalid");
      resultEl.innerHTML = `
        <span class="scan-status-pill">Ungültiger Code</span>
        <p class="scan-detail">Kein gültiger ehoser labs Wissenschaftler-Strichcode erkannt (erwartet: EL-SCI-...).</p>
      `;
      zones.forEach((li) => {
        li.classList.remove("unlocked");
        const state = li.querySelector(".zone-state");
        if (state) state.textContent = "Gesperrt";
      });
    }
  };

  document.getElementById("verifyScanBtn")?.addEventListener("click", () => {
    const val = document.getElementById("scannerInput")?.value || "";
    runVerification(val);
  });

  document.getElementById("fillOwnCodeBtn")?.addEventListener("click", () => {
    const code = getBarcodePayload();
    const input = document.getElementById("scannerInput");
    if (input) input.value = code;
    runVerification(code);
  });

  // 12. Join Modal ("Beitreten")
  const modal = document.getElementById("joinModal");
  const openBtns = [
    document.getElementById("openJoinBtn"),
    document.getElementById("heroJoinBtn"),
    document.getElementById("bannerJoinBtn"),
  ];
  const closeBtn = document.getElementById("closeJoinBtn");
  const joinForm = document.getElementById("joinForm");
  const joinFeedback = document.getElementById("joinFeedback");

  const openModal = () => {
    if (!modal) return;
    const nameInput = document.getElementById("joinName");
    if (nameInput && !nameInput.value && account.name) {
      nameInput.value = account.name;
    }
    modal.hidden = false;
    nameInput?.focus();
  };

  const closeModal = () => {
    if (!modal) return;
    modal.hidden = true;
  };

  openBtns.forEach((btn) => btn?.addEventListener("click", openModal));
  closeBtn?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (modal && !modal.hidden) closeModal();
      if (sheetModal && !sheetModal.hidden) sheetModal.hidden = true;
      if (settingsModal && !settingsModal.hidden) settingsModal.hidden = true;
      if (tutorialModal && !tutorialModal.hidden) {
        tutorialModal.hidden = true;
        stopTutorialLoop();
      }
    }
  });

  joinForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!joinFeedback) return;

    const name = document.getElementById("joinName")?.value.trim() || "";
    const contact = document.getElementById("joinContact")?.value.trim() || "";
    const reason = document.getElementById("joinReason")?.value.trim() || "";
    const focusChecked = joinForm.querySelector('input[name="joinFocus"]:checked');
    const confirmed = document.getElementById("joinConfirm")?.checked;

    if (!name || !contact || !focusChecked || !reason || !confirmed) {
      joinFeedback.textContent = "Bitte alle Pflichtfelder ausfüllen und bestätigen.";
      joinFeedback.classList.add("error");
      return;
    }

    const refId = account.scientistId || `EL-${Math.floor(1000 + Math.random() * 9000)}`;
    account = {
      ...account,
      name,
      contact,
      focus: focusChecked.value,
      reason,
      scientistId: refId,
      joined: true,
      verified: true,
      joinedAt: new Date().toISOString(),
    };
    saveAccount();
    syncAccountUI();

    joinFeedback.classList.remove("error");
    joinFeedback.textContent = `Willkommen, ${name}! Dein Wissenschaftler-Konto (${refId}) wurde gespeichert. Alle Bastelblätter wurden aktualisiert.`;
  });

  // Initial render
  syncAccountUI();

  const urlSheet = new URLSearchParams(window.location.search).get("blatt");
  if (urlSheet && SHEET_META[urlSheet]) {
    openSheetModal(urlSheet);
  }
})();
