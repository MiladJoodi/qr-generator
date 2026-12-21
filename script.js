!function () {
    const QR_SIZE = 220;
    let mode = "image",
        currentText = "",
        uploadedImageUrl = "",
        previewObjectUrl = "",
        uploadRequestId = 0,
        hasQr = false,
        modeMenuOpen = false;

    const qrContainer = document.getElementById("qrcode"),
        qrBox = document.getElementById("qrContainer"),
        modalQrCode = document.getElementById("modalQrCode"),
        qrModal = document.getElementById("qrModal"),
        qrModalClose = document.getElementById("qrModalClose"),
        modalDownloadBtn = document.getElementById("modalDownloadBtn"),
        actionRow = document.getElementById("actionRow"),
        generateCol = document.getElementById("generateCol"),
        downloadCol = document.getElementById("downloadCol"),
        generateBtn = document.getElementById("generateBtn"),
        downloadBtn = document.getElementById("downloadBtn"),
        uploadArea = document.getElementById("uploadArea"),
        uploadIdle = document.getElementById("uploadIdle"),
        imageInput = document.getElementById("imageData"),
        imagePreviewWrap = document.getElementById("imagePreviewWrap"),
        imagePreview = document.getElementById("imagePreview"),
        uploadLoading = document.getElementById("uploadLoading"),
        imageUploadStatus = document.getElementById("imageUploadStatus"),
        modeSelect = document.getElementById("modeSelect"),
        modeTrigger = document.getElementById("modeTrigger"),
        modeCurrentIcon = document.getElementById("modeCurrentIcon"),
        modeCurrentLabel = document.getElementById("modeCurrentLabel"),
        themeToggle = document.getElementById("themeToggle"),
        modeOptions = document.querySelectorAll(".mode-option"),
        modeForms = {
            image: document.getElementById("imageModeForm"),
            text: document.getElementById("textModeForm"),
            url: document.getElementById("urlModeForm"),
            phone: document.getElementById("phoneModeForm"),
            whatsapp: document.getElementById("whatsappModeForm"),
            wifi: document.getElementById("wifiModeForm")
        };

    function setModeMenu(open) {
        modeMenuOpen = open;
        modeSelect.classList.toggle("open", open);
        modeTrigger.setAttribute("aria-expanded", open ? "true" : "false");
    }

    function getStoredTheme() {
        try {
            const stored = localStorage.getItem("qr-theme");
            if (stored === "dark" || stored === "light") {
                return stored;
            }
        } catch (error) {}
        return null;
    }

    function applyTheme(theme, persist) {
        const normalized = theme === "dark" ? "dark" : "light";
        document.documentElement.setAttribute("data-theme", normalized);
        const nextLabel = normalized === "dark" ? "تم روشن" : "تم تاریک";
        themeToggle.setAttribute("aria-label", nextLabel);
        themeToggle.setAttribute("title", nextLabel);
        const themeColorMeta = document.querySelector('meta[name="theme-color"]');
        if (themeColorMeta) {
            themeColorMeta.setAttribute("content", normalized === "dark" ? "#0b1220" : "#1f4e8c");
        }
        if (persist) {
            try {
                localStorage.setItem("qr-theme", normalized);
            } catch (error) {}
        }
    }

    function initTheme() {
        const stored = getStoredTheme();
        if (stored) {
            applyTheme(stored, false);
        } else {
            const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
            applyTheme(prefersDark ? "dark" : "light", false);
        }
        if (window.matchMedia) {
            const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
            const handleChange = function (event) {
                if (!getStoredTheme()) {
                    applyTheme(event.matches ? "dark" : "light", false);
                }
            };
            if (mediaQuery.addEventListener) {
                mediaQuery.addEventListener("change", handleChange);
            } else if (mediaQuery.addListener) {
                mediaQuery.addListener(handleChange);
            }
        }
    }

    function clearQr() {
        while (qrContainer.firstChild) {
            qrContainer.removeChild(qrContainer.firstChild);
        }
    }

    function clearModalQr() {
        while (modalQrCode.firstChild) {
            modalQrCode.removeChild(modalQrCode.firstChild);
        }
    }

    function openQrModal() {
        qrModal.classList.add("show");
        qrModal.setAttribute("aria-hidden", "false");
        document.body.classList.add("modal-open");
        qrModalClose.focus();
    }

    function closeQrModal() {
        if (!qrModal.classList.contains("show")) {
            return;
        }
        qrModal.classList.remove("show");
        qrModal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("modal-open");
    }

    function updateActionButtons() {
        const showGenerate = mode !== "image";
        if (generateCol) {
            generateCol.style.display = showGenerate ? "" : "none";
        }
        if (downloadCol) {
            downloadCol.style.display = hasQr ? "" : "none";
        }
        if (actionRow) {
            actionRow.style.display = showGenerate || hasQr ? "" : "none";
        }
        downloadBtn.disabled = !hasQr;
    }

    function hideQr() {
        hasQr = false;
        clearQr();
        qrBox.style.display = "none";
        updateActionButtons();
    }

    function renderQr(text) {
        if (!text || "" === text.trim()) {
            hideQr();
            return false;
        }
        clearQr();
        try {
            new QRCode(qrContainer, {
                text: text,
                width: QR_SIZE,
                height: QR_SIZE,
                colorDark: "#1a2c44",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.M
            });
            hasQr = true;
            qrBox.style.display = "block";
            updateActionButtons();
            return true;
        } catch (error) {
            hideQr();
            return false;
        }
    }

    function renderModalQr(text) {
        clearModalQr();
        if (!text) {
            return false;
        }
        try {
            new QRCode(modalQrCode, {
                text: text,
                width: QR_SIZE,
                height: QR_SIZE,
                colorDark: "#1a2c44",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.M
            });
            return true;
        } catch (error) {
            clearModalQr();
            return false;
        }
    }

    function getQrDataUrl(container) {
        const canvas = container.querySelector("canvas");
        if (canvas) {
            return canvas.toDataURL("image/png");
        }
        const image = container.querySelector("img");
        if (image && image.complete && image.naturalWidth > 0) {
            const tempCanvas = document.createElement("canvas");
            tempCanvas.width = image.naturalWidth;
            tempCanvas.height = image.naturalHeight;
            tempCanvas.getContext("2d").drawImage(image, 0, 0);
            return tempCanvas.toDataURL("image/png");
        }
        return null;
    }

    function triggerDownload(dataUrl) {
        const link = document.createElement("a");
        link.download = "QR_" + mode + "_" + QR_SIZE + "px_" + Date.now() + ".png";
        link.href = dataUrl;
        link.click();
    }

    function downloadQr() {
        const dataUrl = getQrDataUrl(qrContainer) || getQrDataUrl(modalQrCode);
        if (dataUrl) {
            triggerDownload(dataUrl);
        } else if (currentText) {
            renderQr(currentText);
            setTimeout(function () {
                const delayedDataUrl = getQrDataUrl(qrContainer) || getQrDataUrl(modalQrCode);
                if (delayedDataUrl) {
                    triggerDownload(delayedDataUrl);
                }
            }, 100);
        }
    }

    function setUploadStatus(message, type) {
        imageUploadStatus.textContent = message || "";
        imageUploadStatus.className = "upload-status" + (message ? " show text-" + (type || "muted") : "");
    }

    function setUploading(isUploading) {
        uploadLoading.style.display = isUploading ? "flex" : "none";
        uploadArea.classList.toggle("is-loading", isUploading);
    }

    function markInvalid(id) {
        const field = document.getElementById(id);
        if (field) {
            field.classList.add("is-invalid");
        }
    }

    function resetImageState() {
        uploadRequestId++;
        uploadedImageUrl = "";
        currentText = "";
        closeQrModal();
        clearModalQr();
        imageInput.value = "";
        imagePreview.removeAttribute("src");
        imagePreviewWrap.style.display = "none";
        uploadIdle.style.display = "flex";
        uploadLoading.style.display = "none";
        uploadArea.classList.remove("drag-over", "is-loading");
        setUploadStatus("", "");
        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = "";
        }
    }

    async function uploadImage(file) {
        const requestId = ++uploadRequestId;
        const config = window.APP_CONFIG || {};
        const cloudName = String(config.cloudinaryCloudName || "").trim();
        const uploadPreset = String(config.cloudinaryUploadPreset || "").trim();
        const folder = String(config.cloudinaryFolder || "").trim();

        uploadedImageUrl = "";
        currentText = "";
        hideQr();
        closeQrModal();
        clearModalQr();
        setUploadStatus("", "");
        setUploading(true);

        if (!cloudName || !uploadPreset) {
            setUploading(false);
            setUploadStatus("تنظیمات Cloudinary در config.js کامل نیست", "danger");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_preset", uploadPreset);
        if (folder) {
            formData.append("folder", folder);
        }

        try {
            const response = await fetch("https://api.cloudinary.com/v1_1/" + encodeURIComponent(cloudName) + "/image/upload", {
                method: "POST",
                body: formData
            });
            let data = null;
            try {
                data = await response.json();
            } catch (error) {
                data = null;
            }
            if (requestId !== uploadRequestId || mode !== "image") {
                return;
            }
            if (!response.ok || !data || !data.secure_url) {
                const message = data && data.error && data.error.message ? data.error.message : "خطا در آپلود تصویر";
                throw new Error(message);
            }
            setUploading(false);
            uploadedImageUrl = data.secure_url;
            currentText = uploadedImageUrl;
            renderQr(currentText);
            if (renderModalQr(currentText)) {
                openQrModal();
            }
        } catch (error) {
            if (requestId !== uploadRequestId || mode !== "image") {
                return;
            }
            setUploading(false);
            uploadedImageUrl = "";
            currentText = "";
            setUploadStatus("آپلود ناموفق بود" + (error && error.message ? ": " + error.message : ""), "danger");
            hideQr();
        }
    }

    function handleFile(file) {
        imageInput.value = "";
        imageInput.classList.remove("is-invalid");
        if (!file) {
            return;
        }

        if (file.type && !file.type.startsWith("image/")) {
            resetImageState();
            setUploadStatus("لطفاً فقط فایل تصویری انتخاب کنید", "danger");
            hideQr();
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            resetImageState();
            setUploadStatus("حجم تصویر نباید بیشتر از ۱۰ مگابایت باشد", "danger");
            hideQr();
            return;
        }

        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
        }
        previewObjectUrl = URL.createObjectURL(file);
        imagePreview.src = previewObjectUrl;
        uploadIdle.style.display = "none";
        imagePreviewWrap.style.display = "flex";
        setUploadStatus("", "");
        hideQr();
        uploadImage(file);
    }

    function switchMode(nextMode) {
        mode = nextMode;
        Object.keys(modeForms).forEach(function (key) {
            if (modeForms[key]) {
                modeForms[key].style.display = key === nextMode ? "block" : "none";
            }
        });
        modeOptions.forEach(function (option) {
            const isActive = option.dataset.mode === nextMode;
            option.classList.toggle("active", isActive);
            option.setAttribute("aria-selected", isActive ? "true" : "false");
            if (isActive) {
                modeCurrentIcon.textContent = option.dataset.icon || "";
                modeCurrentLabel.textContent = option.dataset.label || "";
            }
        });
        setModeMenu(false);
        document.querySelectorAll(".is-invalid").forEach(function (element) {
            element.classList.remove("is-invalid");
        });
        resetImageState();
        hideQr();
    }

    function buildQrValue() {
        let value = "";
        let valid = true;

        if (mode === "text") {
            const text = document.getElementById("textData").value.trim();
            if (text === "") {
                valid = false;
                markInvalid("textData");
            } else {
                value = text;
            }
        } else if (mode === "url") {
            let url = document.getElementById("urlData").value.trim();
            if (url === "") {
                valid = false;
                markInvalid("urlData");
            } else {
                if (!url.startsWith("http://") && !url.startsWith("https://")) {
                    url = "https://" + url;
                }
                value = url;
            }
        } else if (mode === "phone") {
            const phone = document.getElementById("phoneData").value.trim();
            if (phone === "") {
                valid = false;
                markInvalid("phoneData");
            } else {
                value = "tel:" + phone;
            }
        } else if (mode === "whatsapp") {
            const number = document.getElementById("whatsappNumber").value.trim();
            const message = document.getElementById("whatsappMessage").value.trim();
            if (number === "") {
                valid = false;
                markInvalid("whatsappNumber");
            } else {
                const digits = number.replace(/\D/g, "");
                if (digits.length === 0) {
                    valid = false;
                    markInvalid("whatsappNumber");
                } else {
                    let whatsappUrl = "https://wa.me/" + digits;
                    if (message !== "") {
                        whatsappUrl += "?text=" + encodeURIComponent(message);
                    }
                    value = whatsappUrl;
                }
            }
        } else if (mode === "wifi") {
            const ssid = document.getElementById("wifiSsid").value.trim();
            const password = document.getElementById("wifiPassword").value;
            const encryption = document.getElementById("wifiEncryption").value;
            if (ssid === "") {
                valid = false;
                markInvalid("wifiSsid");
            } else {
                value = encryption === "nopass"
                    ? "WIFI:S:" + ssid + ";T:nopass;;"
                    : "WIFI:S:" + ssid + ";T:" + encryption + ";P:" + password + ";;";
            }
        }

        return valid ? value : null;
    }

    generateBtn.addEventListener("click", function () {
        if (mode === "image") {
            return;
        }
        document.querySelectorAll(".is-invalid").forEach(function (element) {
            element.classList.remove("is-invalid");
        });
        const value = buildQrValue();
        if (value !== null) {
            currentText = value;
            renderQr(currentText);
        } else {
            currentText = "";
            hideQr();
        }
    });

    imageInput.addEventListener("change", function () {
        const file = imageInput.files && imageInput.files[0];
        if (file) {
            handleFile(file);
        }
    });

    ["dragenter", "dragover"].forEach(function (eventName) {
        uploadArea.addEventListener(eventName, function (event) {
            event.preventDefault();
            event.stopPropagation();
            uploadArea.classList.add("drag-over");
        });
    });

    ["dragleave", "drop"].forEach(function (eventName) {
        uploadArea.addEventListener(eventName, function (event) {
            event.preventDefault();
            event.stopPropagation();
            uploadArea.classList.remove("drag-over");
        });
    });

    uploadArea.addEventListener("drop", function (event) {
        const files = event.dataTransfer && event.dataTransfer.files;
        if (files && files.length > 0) {
            handleFile(files[0]);
        }
    });

    uploadArea.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            imageInput.click();
        }
    });

    downloadBtn.addEventListener("click", downloadQr);
    modalDownloadBtn.addEventListener("click", downloadQr);
    qrModalClose.addEventListener("click", closeQrModal);
    qrModal.addEventListener("click", function (event) {
        if (event.target === qrModal) {
            closeQrModal();
        }
    });

    modeTrigger.addEventListener("click", function (event) {
        event.stopPropagation();
        setModeMenu(!modeMenuOpen);
    });

    modeOptions.forEach(function (option) {
        option.addEventListener("click", function () {
            switchMode(option.dataset.mode);
        });
    });

    document.addEventListener("click", function (event) {
        if (modeMenuOpen && !modeSelect.contains(event.target)) {
            setModeMenu(false);
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key !== "Escape") {
            return;
        }
        if (qrModal.classList.contains("show")) {
            closeQrModal();
        } else if (modeMenuOpen) {
            setModeMenu(false);
            modeTrigger.focus();
        }
    });

    themeToggle.addEventListener("click", function () {
        const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
        applyTheme(current === "dark" ? "light" : "dark", true);
    });

    initTheme();
    switchMode("image");
}();
