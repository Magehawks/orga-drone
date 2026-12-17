/**
 * Persist browse scroll position when opening a media detail link, and restore
 * it when returning to the same browse URL (filters included).
 * Also enables the current-page Studio bulk-add control.
 */
(function () {
  const KEY = "orga-drone:browse-scroll";
  const pathKey = () => window.location.pathname + window.location.search;

  function isDetailLink(href) {
    if (!href) return false;
    try {
      const url = new URL(href, window.location.origin);
      return /^\/media\/\d+$/.test(url.pathname);
    } catch (_) {
      return false;
    }
  }

  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && data.path === pathKey() && typeof data.y === "number" && data.y > 0) {
        sessionStorage.removeItem(KEY);
        const y = data.y;
        const restore = () => window.scrollTo(0, y);
        restore();
        window.requestAnimationFrame(restore);
        window.setTimeout(restore, 50);
      }
    }
  } catch (_) {
    /* ignore quota / private mode */
  }

  document.addEventListener("click", (event) => {
    const anchor = event.target && event.target.closest
      ? event.target.closest("a[href]")
      : null;
    if (!anchor || !isDetailLink(anchor.getAttribute("href"))) return;
    try {
      sessionStorage.setItem(
        KEY,
        JSON.stringify({
          path: pathKey(),
          y: window.scrollY || window.pageYOffset || 0,
        })
      );
    } catch (_) {
      /* ignore */
    }
  });

  const bulkForm = document.getElementById("browse-bulk-studio");
  const bulkSubmit = document.getElementById("browse-bulk-submit");
  const bulkAlbumBtn = document.getElementById("browse-bulk-album");
  const bulkAlbumForm = document.getElementById("browse-bulk-album-form");
  const bulkCount = document.getElementById("browse-bulk-count");
  const browseMain = document.querySelector(".browse-main");
  const projectDialog = document.getElementById("browse-studio-project-dialog");
  const projectList = document.getElementById("browse-studio-project-list");
  const projectEmpty = document.getElementById("browse-studio-project-empty");
  const projectMode = document.getElementById("browse-bulk-project-mode");
  const projectIdInput = document.getElementById("browse-bulk-project-id");
  const projectTitleInput = document.getElementById("browse-bulk-project-title");
  const openStudioInput = document.getElementById("browse-bulk-open-studio");
  const seedInput = document.getElementById("browse-bulk-seed");
  const newTitleInput = document.getElementById("browse-studio-new-title");
  const albumDialog = document.getElementById("browse-album-dialog");
  const albumList = document.getElementById("browse-album-list");
  const albumEmpty = document.getElementById("browse-album-empty");
  const albumIdInput = document.getElementById("browse-bulk-album-id");
  const albumTitleInput = document.getElementById("browse-bulk-album-title");
  const albumNewTitleInput = document.getElementById("browse-album-new-title");
  if (bulkForm && bulkSubmit) {
    let chooserReady = false;
    const selectedBoxes = () =>
      document.querySelectorAll(
        'input.browse-select-input[name="media_ids"][form="browse-bulk-studio"]:checked:not(:disabled)'
      );
    const syncBulk = () => {
      const selected = selectedBoxes();
      const n = selected.length;
      bulkSubmit.disabled = n === 0;
      if (bulkAlbumBtn) bulkAlbumBtn.disabled = n === 0;
      if (browseMain) browseMain.classList.toggle("has-selection", n > 0);
      if (bulkCount) {
        if (n > 0) {
          bulkCount.hidden = false;
          bulkCount.textContent = String(n);
        } else {
          bulkCount.hidden = true;
          bulkCount.textContent = "";
        }
      }
    };
    const copySelectionInto = (form) => {
      if (!form) return;
      form.querySelectorAll('input[name="media_ids"]').forEach((el) => el.remove());
      selectedBoxes().forEach((box) => {
        const hidden = document.createElement("input");
        hidden.type = "hidden";
        hidden.name = "media_ids";
        hidden.value = box.value;
        form.appendChild(hidden);
      });
    };
    const resetChooserFields = () => {
      if (projectMode) projectMode.value = "";
      if (projectIdInput) projectIdInput.value = "";
      if (projectTitleInput) projectTitleInput.value = "";
      if (openStudioInput) openStudioInput.value = "";
      if (seedInput) seedInput.value = "";
      chooserReady = false;
    };
    const submitChooser = ({ mode, projectId, seed }) => {
      if (projectMode) projectMode.value = mode || "";
      if (projectIdInput) projectIdInput.value = projectId ? String(projectId) : "";
      if (seedInput) seedInput.value = seed || "";
      if (openStudioInput) openStudioInput.value = "1";
      chooserReady = true;
      if (typeof projectDialog?.close === "function") projectDialog.close();
      bulkForm.requestSubmit();
    };
    const renderProjects = (projects) => {
      if (!projectList) return;
      projectList.replaceChildren();
      const rows = Array.isArray(projects) ? projects : [];
      if (projectEmpty) projectEmpty.hidden = rows.length > 0;
      for (const row of rows) {
        const li = document.createElement("li");
        li.className = "browse-studio-project-row";
        const title = row.title || `Project ${row.id}`;
        const appendBtn = document.createElement("button");
        appendBtn.type = "button";
        appendBtn.className = "button secondary browse-studio-project-pick";
        appendBtn.textContent = title;
        appendBtn.dataset.projectId = String(row.id);
        appendBtn.addEventListener("click", () => {
          submitChooser({ mode: "existing", projectId: row.id, seed: "" });
        });
        const collageBtn = document.createElement("button");
        collageBtn.type = "button";
        collageBtn.className = "button ghost browse-studio-project-collage";
        collageBtn.textContent =
          (projectDialog && projectDialog.getAttribute("data-collage-label")) || "Collage";
        collageBtn.dataset.projectId = String(row.id);
        collageBtn.addEventListener("click", () => {
          submitChooser({ mode: "existing", projectId: row.id, seed: "collage" });
        });
        li.appendChild(appendBtn);
        li.appendChild(collageBtn);
        projectList.appendChild(li);
      }
    };
    const openChooser = async () => {
      if (!projectDialog || typeof projectDialog.showModal !== "function") {
        return false;
      }
      try {
        const res = await fetch("/api/studio/projects", {
          headers: { Accept: "application/json" },
        });
        if (res.ok) {
          const data = await res.json();
          renderProjects(data.projects || []);
        } else {
          renderProjects([]);
        }
      } catch {
        renderProjects([]);
      }
      projectDialog.showModal();
      return true;
    };
    document.addEventListener("change", (event) => {
      const t = event.target;
      if (
        t &&
        t.classList &&
        t.classList.contains("browse-select-input") &&
        t.getAttribute("form") === "browse-bulk-studio"
      ) {
        syncBulk();
      }
    });
    bulkForm.addEventListener("submit", (event) => {
      const n = document.querySelectorAll(
        'input.browse-select-input[name="media_ids"][form="browse-bulk-studio"]:checked:not(:disabled)'
      ).length;
      if (n === 0) {
        event.preventDefault();
        syncBulk();
        return;
      }
      if (chooserReady) {
        return;
      }
      event.preventDefault();
      void openChooser();
    });
    document.getElementById("browse-studio-new")?.addEventListener("click", () => {
      if (projectTitleInput) {
        projectTitleInput.value = (newTitleInput && newTitleInput.value.trim()) || "Your story";
      }
      submitChooser({ mode: "new", seed: "" });
    });
    document.getElementById("browse-studio-new-collage")?.addEventListener("click", () => {
      if (projectTitleInput) {
        projectTitleInput.value = (newTitleInput && newTitleInput.value.trim()) || "Your story";
      }
      submitChooser({ mode: "new", seed: "collage" });
    });
    document.getElementById("browse-studio-cancel")?.addEventListener("click", () => {
      resetChooserFields();
      if (typeof projectDialog?.close === "function") projectDialog.close();
    });
    projectDialog?.addEventListener("cancel", () => {
      resetChooserFields();
    });

    const submitAlbum = ({ albumId, albumTitle }) => {
      if (!bulkAlbumForm) return;
      if (albumIdInput) albumIdInput.value = albumId ? String(albumId) : "";
      if (albumTitleInput) albumTitleInput.value = albumTitle ? String(albumTitle) : "";
      copySelectionInto(bulkAlbumForm);
      if (typeof albumDialog?.close === "function") albumDialog.close();
      bulkAlbumForm.requestSubmit();
    };
    const renderAlbums = (albums) => {
      if (!albumList) return;
      albumList.replaceChildren();
      const rows = Array.isArray(albums) ? albums : [];
      if (albumEmpty) albumEmpty.hidden = rows.length > 0;
      for (const row of rows) {
        const li = document.createElement("li");
        li.className = "browse-studio-project-row";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "button secondary browse-album-pick";
        btn.textContent = row.title || `Album ${row.id}`;
        btn.dataset.albumId = String(row.id);
        btn.addEventListener("click", () => {
          submitAlbum({ albumId: row.id, albumTitle: "" });
        });
        li.appendChild(btn);
        albumList.appendChild(li);
      }
    };
    const openAlbumChooser = async () => {
      if (!albumDialog || typeof albumDialog.showModal !== "function") {
        return false;
      }
      try {
        const res = await fetch("/api/albums", {
          headers: { Accept: "application/json" },
        });
        if (res.ok) {
          const data = await res.json();
          renderAlbums(data.albums || []);
        } else {
          renderAlbums([]);
        }
      } catch {
        renderAlbums([]);
      }
      albumDialog.showModal();
      return true;
    };
    bulkAlbumBtn?.addEventListener("click", () => {
      if (selectedBoxes().length === 0) {
        syncBulk();
        return;
      }
      void openAlbumChooser();
    });
    document.getElementById("browse-album-new")?.addEventListener("click", () => {
      const title = (albumNewTitleInput && albumNewTitleInput.value.trim()) || "";
      if (!title) {
        albumNewTitleInput?.focus();
        return;
      }
      submitAlbum({ albumId: "", albumTitle: title });
    });
    document.getElementById("browse-album-cancel")?.addEventListener("click", () => {
      if (typeof albumDialog?.close === "function") albumDialog.close();
    });

    syncBulk();
    // After a missing/invalid project redirect, selection is restored via
    // checked checkboxes; reopen the chooser so the user can retry.
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("msg") === "studio_choose_project") {
        const n = selectedBoxes().length;
        if (n > 0) {
          void openChooser();
        }
      }
    } catch {
      /* ignore */
    }
  }

  const FILTER_KEY = "orga-drone:browse-filters";
  const FILTER_NAMES = ["drone", "kind", "source", "gps", "sessions", "flows", "favorite", "q", "date_from", "date_to", "ask", "tl"];
  try {
    if (window.location.pathname === "/browse" || window.location.pathname.startsWith("/media")) {
      const params = new URLSearchParams(window.location.search);
      const active = FILTER_NAMES.some((name) => params.get(name));
      if (active) sessionStorage.setItem(FILTER_KEY, window.location.pathname + window.location.search);
      else if (window.location.pathname === "/browse") sessionStorage.removeItem(FILTER_KEY);
    }
  } catch (_) {
    /* ignore quota / private mode */
  }
})();
