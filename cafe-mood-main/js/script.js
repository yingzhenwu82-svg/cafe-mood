let cafes = [];
let moodCafes = null;

let favorites = JSON.parse(
    localStorage.getItem("cafeFavorites") || "[]"
).map(Number);

let currentArea = "all";
let currentKeyword = "";
let currentMood = "";
let currentModalCafeId = null;

function hasValidInfo(value) {
    return typeof value === "string" &&
        value.trim() !== "" &&
        value.trim() !== "未標示";
}

function cleanDisplayText(text) {
    if (typeof text !== "string") return "";

    let cleaned = text.replace(/(\.\.\.|…)+$/g, "").trim();

    if (cleaned && !/[。！？!）)」』]$/.test(cleaned)) {
        const lastPunct = Math.max(
            cleaned.lastIndexOf("，"),
            cleaned.lastIndexOf("。"),
            cleaned.lastIndexOf("！"),
            cleaned.lastIndexOf("？"),
            cleaned.lastIndexOf("、")
        );

        if (lastPunct >= 15) {
            cleaned = cleaned.slice(0, lastPunct);
        }
    }

    if (cleaned && !/[。！？!]$/.test(cleaned)) {
        cleaned += "。";
    }

    return cleaned;
}

function getCafeTags(cafe) {
    const tags = [];

    if (hasValidInfo(cafe.area)) tags.push(cafe.area.trim());
    if (hasValidInfo(cafe.time_limit)) tags.push(cafe.time_limit.trim());
    if (hasValidInfo(cafe.outlet)) tags.push(cafe.outlet.trim());

    return tags;
}

function getCafeImages(cafe) {
    if (Array.isArray(cafe.images) && cafe.images.length > 0) {
        return [...new Set(cafe.images.filter(Boolean))];
    }

    return cafe.image ? [cafe.image] : [];
}

function renderCafes() {
    const cafeList = document.getElementById("cafeList");
    if (!cafeList) return;

    const sourceCafes = moodCafes !== null ? moodCafes : cafes;

    const filteredCafes = sourceCafes.filter(cafe => {
        const matchArea =
            currentArea === "all" || cafe.area === currentArea;

        const matchKeyword =
            (cafe.name && cafe.name.includes(currentKeyword)) ||
            (cafe.area && cafe.area.includes(currentKeyword));

        return matchArea && matchKeyword;
    });

    if (filteredCafes.length === 0) {
        cafeList.innerHTML = "<p>找不到符合條件的咖啡廳。</p>";
        return;
    }

    cafeList.innerHTML = filteredCafes.map(cafe => {
        const tagsText = getCafeTags(cafe).join("・");

        return `
            <article class="cafe-card" data-id="${cafe.id}">
                <img src="${cafe.image || ""}" alt="${cafe.name || ""}">

                <div class="cafe-info">
                    <p class="cafe-area">${tagsText}</p>
                    <h3>${cafe.name || ""}</h3>
                    <p>${cleanDisplayText(cafe.description || "")}</p>

                    <div class="cafe-actions">
                        <button class="favorite-btn" data-id="${cafe.id}">
                            ${favorites.includes(cafe.id) ? "♥ 已收藏" : "♡ 收藏"}
                        </button>

                        <button class="detail-btn" data-id="${cafe.id}">
                            查看詳情 →
                        </button>
                    </div>
                </div>
            </article>
        `;
    }).join("");
}

const filterButtons = document.querySelectorAll(".filter-btn");

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        filterButtons.forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");

        currentArea = button.dataset.area;
        renderCafes();
    });
});

const searchButton = document.getElementById("searchButton");
const searchInput = document.getElementById("searchInput");

if (searchButton && searchInput) {
    searchButton.addEventListener("click", () => {
        currentKeyword = searchInput.value.trim();
        renderCafes();
    });

    searchInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            currentKeyword = searchInput.value.trim();
            renderCafes();
        }
    });
}

function toggleFavorite(cafeId) {
    if (favorites.includes(cafeId)) {
        favorites = favorites.filter(id => id !== cafeId);
    } else {
        favorites.push(cafeId);
    }

    localStorage.setItem("cafeFavorites", JSON.stringify(favorites));

    renderCafes();
    renderFavorites();
    updateModalFavorite(cafeId);
}

const cafeListEl = document.getElementById("cafeList");

if (cafeListEl) {
    cafeListEl.addEventListener("click", event => {
        const favoriteButton = event.target.closest(".favorite-btn");
        const detailButton = event.target.closest(".detail-btn");
        const card = event.target.closest(".cafe-card");

        if (favoriteButton) {
            toggleFavorite(Number(favoriteButton.dataset.id));
            return;
        }

        if (detailButton) {
            openCafeModal(Number(detailButton.dataset.id));
            return;
        }

        if (card) {
            openCafeModal(Number(card.dataset.id));
        }
    });
}

function renderFavorites() {
    const favoriteList = document.getElementById("favoriteList");
    if (!favoriteList) return;

    const favoriteCafes = cafes.filter(cafe =>
        favorites.includes(cafe.id)
    );

    if (favoriteCafes.length === 0) {
        favoriteList.innerHTML = `
            <div class="fav-empty">
                <p>目前還沒有收藏的咖啡廳，去探索區挑幾間喜歡的店吧 ☕</p>
            </div>
        `;
        return;
    }

    favoriteList.innerHTML = favoriteCafes.map(cafe => {
        const badges = getCafeTags(cafe)
            .map(tag => `<span class="fav-badge">${tag}</span>`)
            .join("");

        return `
            <div class="fav-row" data-id="${cafe.id}">
                <img
                    src="${cafe.image || ""}"
                    alt="${cafe.name || ""}"
                    class="fav-thumb"
                >

                <div class="fav-main">
                    <div class="fav-title-line">
                        <h4 class="fav-name">${cafe.name || ""}</h4>
                        <div class="fav-badges">${badges}</div>
                    </div>
                </div>

                <div class="fav-actions">
                    <button type="button" class="fav-detail-btn" data-id="${cafe.id}">
                        完整資訊
                    </button>

                    <button type="button" class="fav-remove-btn" data-id="${cafe.id}">
                        移除
                    </button>
                </div>
            </div>
        `;
    }).join("");
}

const favoriteListEl = document.getElementById("favoriteList");

if (favoriteListEl) {
    favoriteListEl.addEventListener("click", event => {
        const removeButton = event.target.closest(".fav-remove-btn");
        const detailButton = event.target.closest(".fav-detail-btn");
        const row = event.target.closest(".fav-row");

        if (removeButton) {
            event.stopPropagation();
            toggleFavorite(Number(removeButton.dataset.id));
            return;
        }

        if (detailButton) {
            event.stopPropagation();
            openCafeModal(Number(detailButton.dataset.id));
            return;
        }

        if (row) {
            openCafeModal(Number(row.dataset.id));
        }
    });
}

const cafeModal = document.getElementById("cafeModal");
const closeModalButton = document.getElementById("closeModal");

function setModalOptionalRow(spanId, value) {
    const spanEl = document.getElementById(spanId);
    if (!spanEl) return;

    const rowEl = spanEl.closest("p") || spanEl;

    if (hasValidInfo(value)) {
        spanEl.textContent = value.trim();
        rowEl.style.display = "";
    } else {
        spanEl.textContent = "";
        rowEl.style.display = "none";
    }
}

function renderModalGallery(cafe) {
    const modalImage = document.getElementById("modalImage");
    const galleryStrip = document.getElementById("modalGallery");
    const imgs = getCafeImages(cafe);

    if (modalImage) {
        modalImage.src = imgs[0] || "";
        modalImage.alt = cafe.name || "";
    }

    if (!galleryStrip) return;

    if (imgs.length <= 1) {
        galleryStrip.innerHTML = "";
        galleryStrip.style.display = "none";
        return;
    }

    galleryStrip.style.display = "flex";

    galleryStrip.innerHTML = imgs.map((url, idx) => `
        <button
            type="button"
            class="modal-thumb-btn ${idx === 0 ? "active" : ""}"
            data-src="${url}"
            aria-label="查看第 ${idx + 1} 張照片">
            <img src="${url}" alt="${cafe.name || ""} 照片 ${idx + 1}">
        </button>
    `).join("");
}

function renderModalHighlights(cafe) {
    const container = document.getElementById("modalHighlightsSection");
    const listEl = document.getElementById("modalHighlightsList");

    if (!container || !listEl) return;

    const rawHighlights = Array.isArray(cafe.highlights)
        ? cafe.highlights.filter(hasValidInfo).map(t => t.trim())
        : [];

    const highlights = [...new Set(rawHighlights)];

    if (highlights.length === 0) {
        container.style.display = "none";
        listEl.innerHTML = "";
        return;
    }

    container.style.display = "";
    listEl.innerHTML = highlights
        .map(tag => `<span class="modal-chip">${tag}</span>`)
        .join("");
}

function renderModalMenuHighlights(cafe) {
    const container = document.getElementById("modalMenuSection");
    const listEl = document.getElementById("modalMenuList");

    if (!container || !listEl) return;

    const highlightSet = new Set(
        Array.isArray(cafe.highlights) ? cafe.highlights.map(t => t.trim()) : []
    );

    const seenNames = new Set();
    const menuItems = [];

    if (Array.isArray(cafe.menu_highlights)) {
        for (const m of cafe.menu_highlights) {
            if (!m || !hasValidInfo(m.item)) continue;

            const itemName = m.item.trim();
            if (seenNames.has(itemName)) continue;

            const rawNote = hasValidInfo(m.note) ? m.note.trim() : "";

            const cleanNote = (
                rawNote === "文章提及特色" ||
                rawNote === "內文推薦" ||
                rawNote === itemName
            ) ? "" : rawNote;

            if (highlightSet.has(itemName) && !cleanNote) continue;

            seenNames.add(itemName);
            menuItems.push({ item: itemName, note: cleanNote });
        }
    }

    if (menuItems.length === 0) {
        container.style.display = "none";
        listEl.innerHTML = "";
        return;
    }

    container.style.display = "";

    listEl.innerHTML = menuItems.map(m => `
        <li class="modal-menu-item">
            <span class="modal-menu-name">${m.item}</span>
            ${m.note ? `<span class="modal-menu-note">${m.note}</span>` : ""}
        </li>
    `).join("");
}

const modalGalleryEl = document.getElementById("modalGallery");

if (modalGalleryEl) {
    modalGalleryEl.addEventListener("click", event => {
        const btn = event.target.closest(".modal-thumb-btn");
        if (!btn) return;

        const nextSrc = btn.dataset.src;
        const modalImage = document.getElementById("modalImage");

        if (modalImage && nextSrc) {
            modalImage.src = nextSrc;
        }

        modalGalleryEl.querySelectorAll(".modal-thumb-btn").forEach(b => {
            b.classList.toggle("active", b === btn);
        });
    });
}

function openCafeModal(cafeId) {
    const cafe = cafes.find(item => item.id === cafeId);
    if (!cafe || !cafeModal) return;

    currentModalCafeId = cafeId;

    renderModalGallery(cafe);

    document.getElementById("modalArea").textContent = cafe.area || "";
    document.getElementById("modalName").textContent = cafe.name || "";

    document.getElementById("modalDescription").textContent =
        cleanDisplayText(cafe.full_description || cafe.description || "");

    document.getElementById("modalAddress").textContent = cafe.address || "";
    document.getElementById("modalHours").textContent = cafe.hours || "";

    document.getElementById("modalMood").textContent =
        Array.isArray(cafe.moods) ? cafe.moods.join("、") : "";

    setModalOptionalRow("modalTimeLimit", cafe.time_limit);
    setModalOptionalRow("modalOutlet", cafe.outlet);

    renderModalHighlights(cafe);
    renderModalMenuHighlights(cafe);

    updateModalFavorite(cafeId);

    cafeModal.classList.add("show");
    document.body.style.overflow = "hidden";
}

function closeCafeModal() {
    if (!cafeModal) return;

    cafeModal.classList.remove("show");
    document.body.style.overflow = "";
    currentModalCafeId = null;
}

function updateModalFavorite(cafeId) {
    const button = document.getElementById("modalFavorite");
    if (!button) return;

    button.textContent = favorites.includes(cafeId)
        ? "♥ 已收藏"
        : "♡ 收藏咖啡廳";
}

if (closeModalButton) {
    closeModalButton.addEventListener("click", closeCafeModal);
}

if (cafeModal) {
    cafeModal.addEventListener("click", event => {
        if (event.target === cafeModal) {
            closeCafeModal();
        }
    });
}

document.addEventListener("keydown", event => {
    if (
        event.key === "Escape" &&
        cafeModal &&
        cafeModal.classList.contains("show")
    ) {
        closeCafeModal();
    }
});

const modalFavoriteBtn = document.getElementById("modalFavorite");

if (modalFavoriteBtn) {
    modalFavoriteBtn.addEventListener("click", () => {
        if (currentModalCafeId !== null) {
            toggleFavorite(currentModalCafeId);
        }
    });
}

// 使用 Flask API 取得心情推薦資料
const moodCards = document.querySelectorAll(".mood-card");

async function loadMoodCafes(mood) {
    const cafeList = document.getElementById("cafeList");

    try {
        const response = await fetch(
            `/api/moods?type=${encodeURIComponent(mood)}`
        );

        if (!response.ok) {
            throw new Error(`HTTP 狀態碼：${response.status}`);
        }

        moodCafes = await response.json();
        currentMood = mood;
        currentArea = "all";
        currentKeyword = "";

        if (searchInput) {
            searchInput.value = "";
        }

        filterButtons.forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.area === "all"
            );
        });

        renderCafes();

        const exploreSection = document.getElementById("explore");

        if (exploreSection) {
            exploreSection.scrollIntoView({
                behavior: "smooth"
            });
        }

    } catch (error) {
        console.error("心情推薦載入失敗：", error);

        if (cafeList) {
            cafeList.innerHTML =
                "<p>推薦資料載入失敗，請稍後再試。</p>";
        }
    }
}

moodCards.forEach(card => {
    card.addEventListener("click", () => {
        const heading = card.querySelector("h3");
        const mood = heading ? heading.textContent.trim() : "";

        loadMoodCafes(mood);
    });
});

// 從 Flask API 載入全部咖啡廳資料
async function initCafes() {
    const cafeList = document.getElementById("cafeList");

    try {
        const response = await fetch("/api/cafes");

        if (!response.ok) {
            throw new Error(`HTTP 狀態碼：${response.status}`);
        }

        cafes = await response.json();

        renderCafes();
        renderFavorites();

    } catch (error) {
        console.error("載入 Flask API 失敗：", error);

        if (cafeList) {
            cafeList.innerHTML =
                "<p>無法載入咖啡廳資料，請確認 Flask 伺服器是否正常運作。</p>";
        }
    }
}

initCafes();