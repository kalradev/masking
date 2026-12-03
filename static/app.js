const form = document.getElementById("mask-form");
const fileInput = document.getElementById("file");
const dropzone = document.getElementById("dropzone");
const fileName = document.getElementById("file-name");
const statusEl = document.getElementById("status");
const submitBtn = document.getElementById("submit-btn");
const result = document.getElementById("result");
const preview = document.getElementById("preview");
const downloadLink = document.getElementById("download-link");
const downloadAll = document.getElementById("download-all");
const fileResults = document.getElementById("file-results");
const stats = document.getElementById("stats");
const selectPreview = document.getElementById("select-preview");
const pagesEl = document.getElementById("pages");
const selectDownload = document.getElementById("select-download");
const clearBoxes = document.getElementById("clear-boxes");
const undoBox = document.getElementById("undo-box");
const redoBox = document.getElementById("redo-box");
const clearPdf = document.getElementById("clear-pdf");
const uploadStep = document.getElementById("upload-step");
const methodStep = document.getElementById("method-step");
const formatHint = document.getElementById("format-hint");
const pageMasking = document.getElementById("page-masking");
const pageConvert = document.getElementById("page-convert");
const pageMerge = document.getElementById("page-merge");
const pageJpgBulk = document.getElementById("page-jpgbulk");
const jpgBulkForm = document.getElementById("jpgbulk-form");
const jpgBulkFileInput = document.getElementById("jpgbulk-file");
const jpgBulkDropzone = document.getElementById("jpgbulk-dropzone");
const jpgBulkFileName = document.getElementById("jpgbulk-file-name");
const jpgBulkBtn = document.getElementById("jpgbulk-btn");
const jpgBulkClear = document.getElementById("jpgbulk-clear");
const jpgBulkStatus = document.getElementById("jpgbulk-status");
const jpgBulkResult = document.getElementById("jpgbulk-result");
const jpgBulkStats = document.getElementById("jpgbulk-stats");
const jpgBulkDownloadAll = document.getElementById("jpgbulk-download-all");
const jpgBulkFileResults = document.getElementById("jpgbulk-file-results");
let jpgBulkFiles = [];
const convertForm = document.getElementById("convert-form");
const convertFileInput = document.getElementById("convert-file");
const convertDropzone = document.getElementById("convert-dropzone");
const convertFileName = document.getElementById("convert-file-name");
const convertUploadStep = document.getElementById("convert-upload-step");
const convertBtn = document.getElementById("convert-btn");
const convertClear = document.getElementById("convert-clear");
const convertStatus = document.getElementById("convert-status");
const convertResult = document.getElementById("convert-result");
const convertStats = document.getElementById("convert-stats");
const convertDownloadAll = document.getElementById("convert-download-all");
const convertFileResults = document.getElementById("convert-file-results");
const convertDropTitle = document.getElementById("convert-drop-title");
const convertDropHint = document.getElementById("convert-drop-hint");
const jpgOrderStep = document.getElementById("jpg-order-step");
const jpgOrderList = document.getElementById("jpg-order-list");
let jpgDragIndex = null;
const mergeForm = document.getElementById("merge-form");
const mergeFileInput = document.getElementById("merge-file");
const mergeDropzone = document.getElementById("merge-dropzone");
const mergeFileName = document.getElementById("merge-file-name");
const mergeOrderStep = document.getElementById("merge-order-step");
const mergeList = document.getElementById("merge-list");
const mergeBtn = document.getElementById("merge-btn");
const mergeClear = document.getElementById("merge-clear");
const mergeStatus = document.getElementById("merge-status");
const mergeResult = document.getElementById("merge-result");
const mergeStats = document.getElementById("merge-stats");
const mergeDownload = document.getElementById("merge-download");
let convertFiles = [];
let mergeFiles = [];
let mergeDragIndex = null;

const FORMAT_HINTS = {
  airtel:
    "Airtel auto detect masks: total purchase order value, value in words, unit price, line total, CGST, SGST, total line value, and payment terms. (INR) stays visible.",
  beetal:
    "Beetal auto detect masks: unit price, delivery date, amount, rate, total amount, total value with GST, PO value in words, and payment terms.",
};

const MAX_FILES = 25;

let selectedFiles = [];
let selectJobId = null;
let regions = [];
let drawing = null;
let nextRegionId = 1;
let undoStack = [];
let redoStack = [];
let maskTimer = null;
let maskPromise = null;
let selectDownloadUrl = null;
let maskGeneration = 0;

function currentVendor() {
  return form.querySelector('input[name="vendor"]:checked')?.value || null;
}

function currentMode() {
  return form.querySelector('input[name="mode"]:checked')?.value || null;
}

function syncMode() {
  const vendor = currentVendor();
  const mode = currentMode();
  methodStep.classList.toggle("hidden", !vendor);
  formatHint.textContent = vendor ? FORMAT_HINTS[vendor] || "" : "";
  uploadStep.classList.toggle("hidden", !(vendor && mode));
  submitBtn.classList.toggle("hidden", !(vendor && mode));
  if (mode === "select") {
    submitBtn.textContent = "Open preview";
  } else if (selectedFiles.length > 1) {
    submitBtn.textContent = `Mask ${selectedFiles.length} PDFs`;
  } else {
    submitBtn.textContent = "Mask PDF";
  }
}

function showPage(page) {
  pageMasking.classList.toggle("hidden", page !== "masking");
  pageConvert.classList.toggle("hidden", page !== "convert");
  pageMerge.classList.toggle("hidden", page !== "merge");
  pageJpgBulk.classList.toggle("hidden", page !== "jpgbulk");
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === page);
  });
  if (page !== "masking") {
    clearSelectedPdf();
  }
  if (page !== "convert") {
    clearConvertFiles();
    convertResult.classList.add("hidden");
  }
  if (page !== "merge") {
    clearMergeFiles();
    mergeResult.classList.add("hidden");
  }
  if (page !== "jpgbulk") {
    clearJpgBulk();
  }
}

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => showPage(btn.dataset.page));
});

form.querySelectorAll('input[name="vendor"]').forEach((input) => {
  input.addEventListener("change", () => {
    const autoInput = form.querySelector('input[name="mode"][value="auto"]');
    if (autoInput && !currentMode()) {
      autoInput.checked = true;
    }
    syncMode();
    clearSelectedPdf();
  });
});

form.querySelectorAll('input[name="mode"]').forEach((input) => {
  input.addEventListener("change", () => {
    syncMode();
    clearSelectedPdf();
  });
});
syncMode();

function setSelectedFile(file) {
  setSelectedFiles(file ? [file] : []);
}

function setSelectedFiles(files) {
  selectedFiles = files;
  const transfer = new DataTransfer();
  selectedFiles.forEach((file) => transfer.items.add(file));
  fileInput.files = transfer.files;
  if (!selectedFiles.length) {
    fileName.textContent = "No file selected";
  } else if (selectedFiles.length === 1) {
    fileName.textContent = selectedFiles[0].name;
  } else {
    fileName.textContent = `${selectedFiles.length} PDFs selected`;
  }
  clearPdf.classList.toggle("hidden", !selectedFiles.length);
  syncMode();
}

function clearSelectedPdf() {
  selectedFiles = [];
  fileInput.value = "";
  setSelectedFiles([]);
  selectJobId = null;
  regions = [];
  drawing = null;
  nextRegionId = 1;
  undoStack = [];
  redoStack = [];
  clearTimeout(maskTimer);
  maskTimer = null;
  maskPromise = null;
  selectDownloadUrl = null;
  if (selectDownload) {
    selectDownload.href = "#";
  }
  syncHistoryButtons();
  pagesEl.innerHTML = "";
  preview.src = "";
  downloadLink.href = "#";
  downloadAll.href = "#";
  downloadAll.classList.add("hidden");
  fileResults.innerHTML = "";
  fileResults.classList.add("hidden");
  stats.textContent = "";
  statusEl.textContent = "";
  result.classList.add("hidden");
  selectPreview.classList.add("hidden");
}

fileInput.addEventListener("change", () => {
  takePdfs(fileInput.files);
});

clearPdf.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  clearSelectedPdf();
});

function isPdf(file) {
  return Boolean(
    file && (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"))
  );
}

function takePdfs(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) {
    setSelectedFiles([]);
    return;
  }

  const pdfs = files.filter(isPdf);
  if (!pdfs.length) {
    fileInput.value = "";
    setSelectedFiles([]);
    statusEl.textContent = "Only PDF files are allowed.";
    return;
  }

  if (pdfs.length > MAX_FILES) {
    fileInput.value = "";
    setSelectedFiles([]);
    statusEl.textContent = `Upload up to ${MAX_FILES} PDFs at once.`;
    return;
  }

  setSelectedFiles(pdfs);
  statusEl.textContent = "";
}

["dragenter", "dragover"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove("dragover");
  });
});

dropzone.addEventListener("drop", (event) => {
  takePdfs(event.dataTransfer.files);
});

function showMasked(data) {
  const files = data.files || [
    {
      original_name: data.original_name || "masked.pdf",
      preview_url: data.preview_url,
      download_url: data.download_url,
      redactions: data.redactions,
      pages_masked: data.pages_masked,
      pages: data.pages,
    },
  ];
  const first = files[0];
  preview.src = first.preview_url;
  downloadLink.href = first.download_url;
  downloadLink.download = (first.original_name || "masked").replace(/\.pdf$/i, "") + "_masked.pdf";
  if (data.zip_url && files.length > 1) {
    downloadAll.href = data.zip_url;
    downloadAll.classList.remove("hidden");
    downloadLink.classList.add("hidden");
  } else {
    downloadAll.classList.add("hidden");
    downloadLink.classList.remove("hidden");
  }
  if (files.length > 1) {
    fileResults.innerHTML = files
      .map(
        (item) =>
          `<li><span>${item.original_name}</span><a href="${item.download_url}" download>Download</a></li>`
      )
      .join("");
    fileResults.classList.remove("hidden");
  } else {
    fileResults.innerHTML = "";
    fileResults.classList.add("hidden");
  }
  const vendorLabel = data.vendor === "beetal" ? "Beetal" : data.vendor === "airtel" ? "Airtel" : "Auto detect";
  const totalRedactions = files.reduce((sum, item) => sum + (item.redactions || 0), 0);
  stats.textContent = `${vendorLabel} auto detect: ${files.length} file${files.length > 1 ? "s" : ""}, ${totalRedactions} redactions.`;
  if (data.note) {
    stats.textContent += ` ${data.note}`;
  }
  selectPreview.classList.add("hidden");
  result.classList.remove("hidden");
  statusEl.textContent = files.length > 1 ? "Done. Download all files below." : "Done. Preview is below.";
}

function pointOnLayer(event, layer) {
  const img = layer.previousElementSibling;
  const rect = (img && img.getBoundingClientRect().height
    ? img
    : layer
  ).getBoundingClientRect();
  const width = Math.max(rect.width, 1);
  const height = Math.max(rect.height, 1);
  return {
    x: Math.min(1, Math.max(0, (event.clientX - rect.left) / width)),
    y: Math.min(1, Math.max(0, (event.clientY - rect.top) / height)),
  };
}

function boxStyle(region) {
  return `left:${region.x * 100}%;top:${region.y * 100}%;width:${region.width * 100}%;height:${region.height * 100}%;`;
}

function copyRegions() {
  return regions.map((region) => ({ ...region }));
}

function syncHistoryButtons() {
  undoBox.disabled = undoStack.length === 0;
  redoBox.disabled = redoStack.length === 0;
}

function rememberState() {
  undoStack.push(copyRegions());
  redoStack = [];
  syncHistoryButtons();
}

function regionsPayload() {
  return regions.map(({ page, x, y, width, height }) => ({ page, x, y, width, height }));
}

async function applyMaskNow() {
  if (!selectJobId) {
    return null;
  }
  const generation = (maskGeneration += 1);
  statusEl.textContent = "Updating mask...";
  const response = await fetch("/api/mask-regions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ job_id: selectJobId, regions: regionsPayload() }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Masking failed.");
  }
  if (generation !== maskGeneration) {
    return selectDownloadUrl;
  }
  selectDownloadUrl = `${data.download_url}?t=${Date.now()}`;
  selectDownload.href = selectDownloadUrl;
  statusEl.textContent = "Mask applied. You can download the PDF.";
  return selectDownloadUrl;
}

function scheduleAutoMask() {
  if (!selectJobId) {
    return;
  }
  clearTimeout(maskTimer);
  statusEl.textContent = "Updating mask...";
  maskTimer = setTimeout(() => {
    maskPromise = applyMaskNow().catch((error) => {
      statusEl.textContent = error.message;
    });
  }, 400);
}

async function flushAutoMask() {
  clearTimeout(maskTimer);
  maskTimer = null;
  maskPromise = applyMaskNow();
  await maskPromise;
}

function redrawRegions() {
  pagesEl.querySelectorAll(".mask-box").forEach((box) => box.remove());
  regions.forEach((region) => {
    const layer = document.querySelector(`.draw-layer[data-page="${region.page}"]`);
    if (layer) {
      addBox(layer, region, false);
    }
  });
}

function undoSelection() {
  if (!undoStack.length || drawing) {
    return;
  }
  redoStack.push(copyRegions());
  regions = undoStack.pop();
  redrawRegions();
  syncHistoryButtons();
  scheduleAutoMask();
}

function redoSelection() {
  if (!redoStack.length || drawing) {
    return;
  }
  undoStack.push(copyRegions());
  regions = redoStack.pop();
  redrawRegions();
  syncHistoryButtons();
  scheduleAutoMask();
}

function addBox(layer, region, live) {
  const box = document.createElement("div");
  box.className = live ? "mask-box live" : "mask-box";
  box.style.cssText = boxStyle(region);
  if (!live) {
    box.title = "Click to remove";
    box.addEventListener("mousedown", (event) => event.stopPropagation());
    box.addEventListener("click", (event) => {
      event.stopPropagation();
      rememberState();
      regions = regions.filter((item) => item.id !== region.id);
      box.remove();
      scheduleAutoMask();
    });
  }
  layer.appendChild(box);
  return box;
}

function renderSelectPages(pages) {
  pagesEl.innerHTML = "";
  regions = [];
  nextRegionId = 1;
  undoStack = [];
  redoStack = [];
  syncHistoryButtons();
  pages.forEach((page) => {
    const stage = document.createElement("div");
    stage.className = "page-stage";
    const img = document.createElement("img");
    img.src = page.url;
    img.alt = `Page ${page.index + 1}`;
    const layer = document.createElement("div");
    layer.className = "draw-layer";
    layer.dataset.page = String(page.index);

    layer.addEventListener("mousedown", (event) => {
      event.preventDefault();
      const start = pointOnLayer(event, layer);
      const liveRegion = { page: page.index, x: start.x, y: start.y, width: 0, height: 0 };
      drawing = {
        layer,
        start,
        region: liveRegion,
        box: addBox(layer, liveRegion, true),
      };
    });

    stage.append(img, layer);
    pagesEl.appendChild(stage);
  });
  scheduleAutoMask();
}

document.addEventListener("mousemove", (event) => {
  if (!drawing) {
    return;
  }
  const current = pointOnLayer(event, drawing.layer);
  drawing.region.x = Math.min(drawing.start.x, current.x);
  drawing.region.y = Math.min(drawing.start.y, current.y);
  drawing.region.width = Math.abs(current.x - drawing.start.x);
  drawing.region.height = Math.abs(current.y - drawing.start.y);
  drawing.box.style.cssText = boxStyle(drawing.region);
});

document.addEventListener("mouseup", () => {
  if (!drawing) {
    return;
  }
  const { region, box } = drawing;
  drawing = null;
  if (region.width < 0.01 || region.height < 0.01) {
    box.remove();
    return;
  }
  box.remove();
  rememberState();
  const saved = { ...region, id: nextRegionId };
  nextRegionId += 1;
  regions.push(saved);
  addBox(document.querySelector(`.draw-layer[data-page="${saved.page}"]`), saved, false);
  scheduleAutoMask();
});

undoBox.addEventListener("click", undoSelection);
redoBox.addEventListener("click", redoSelection);

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (!(event.ctrlKey || event.metaKey) || selectPreview.classList.contains("hidden")) {
    return;
  }
  if (key === "z" && !event.shiftKey) {
    event.preventDefault();
    undoSelection();
  } else if (key === "y" || (key === "z" && event.shiftKey)) {
    event.preventDefault();
    redoSelection();
  }
});

clearBoxes.addEventListener("click", () => {
  if (!regions.length) {
    return;
  }
  rememberState();
  regions = [];
  pagesEl.querySelectorAll(".mask-box").forEach((box) => box.remove());
  scheduleAutoMask();
});

selectDownload.addEventListener("click", async (event) => {
  event.preventDefault();
  if (!selectJobId) {
    return;
  }
  try {
    await flushAutoMask();
    if (!selectDownloadUrl) {
      return;
    }
    const link = document.createElement("a");
    link.href = selectDownloadUrl;
    link.download = "masked.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (error) {
    statusEl.textContent = error.message;
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentVendor()) {
    statusEl.textContent = "Select Airtel or Beetal first.";
    return;
  }
  if (!currentMode()) {
    statusEl.textContent = "Select a method first.";
    return;
  }
  if (!selectedFiles.length) {
    statusEl.textContent = "Choose a PDF first.";
    return;
  }

  submitBtn.disabled = true;
  result.classList.add("hidden");
  selectPreview.classList.add("hidden");

  try {
    if (currentMode() === "select") {
      if (selectedFiles.length > 1) {
        throw new Error("Select on preview works with one PDF. Use Auto detect to mask several files.");
      }
      statusEl.textContent = "Opening PDF preview...";
      const body = new FormData();
      body.append("file", selectedFiles[0]);
      const response = await fetch("/api/upload", {
        method: "POST",
        body,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Upload failed.");
      }
      selectJobId = data.job_id;
      renderSelectPages(data.pages);
      selectPreview.classList.remove("hidden");
      statusEl.textContent = "Draw boxes to mask. Download when you are ready.";
      return;
    }

    statusEl.textContent =
      selectedFiles.length > 1 ? `Masking ${selectedFiles.length} PDFs...` : "Masking PDF...";
    const body = new FormData();
    body.append("vendor", currentVendor());
    body.append("mode", "auto");
    selectedFiles.forEach((file) => body.append("files", file));
    const response = await fetch("/api/mask-batch", {
      method: "POST",
      body,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Masking failed.");
    }
    showMasked(data);
  } catch (error) {
    statusEl.textContent = error.message;
  } finally {
    submitBtn.disabled = false;
  }
});

function currentConvertDir() {
  return convertForm.querySelector('input[name="convert-dir"]:checked')?.value || null;
}

function syncConvert() {
  const dir = currentConvertDir();
  convertUploadStep.classList.toggle("hidden", !dir);
  convertBtn.classList.toggle("hidden", !dir);
  if (dir === "pdf-to-word") {
    convertFileInput.accept = ".pdf,application/pdf";
    convertDropTitle.textContent = "Drop PDFs here";
    convertDropHint.textContent = "or click to choose one or more PDF files";
    convertBtn.textContent =
      convertFiles.length > 1 ? `Convert ${convertFiles.length} PDFs` : "Convert to Word";
  } else if (dir === "word-to-pdf") {
    convertFileInput.accept =
      ".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    convertDropTitle.textContent = "Drop Word files here";
    convertDropHint.textContent = "or click to choose one or more Word files";
    convertBtn.textContent =
      convertFiles.length > 1 ? `Convert ${convertFiles.length} files` : "Convert to PDF";
  } else if (dir === "jpg-to-pdf") {
    convertFileInput.accept = ".jpg,.jpeg,image/jpeg";
    convertDropTitle.textContent = "Drop JPG files here";
    convertDropHint.textContent = "or click to choose one or more JPG files";
    convertBtn.textContent =
      convertFiles.length > 1 ? `Convert ${convertFiles.length} JPGs to PDF` : "Convert to PDF";
  }
  const showOrder = dir === "jpg-to-pdf" && convertFiles.length > 0;
  jpgOrderStep.classList.toggle("hidden", !showOrder);
  if (showOrder) {
    renderJpgOrder();
  } else {
    jpgOrderList.innerHTML = "";
  }
}

function setConvertFiles(files) {
  convertFiles = files;
  const transfer = new DataTransfer();
  convertFiles.forEach((file) => transfer.items.add(file));
  convertFileInput.files = transfer.files;
  if (!convertFiles.length) {
    convertFileName.textContent = "No file selected";
  } else if (convertFiles.length === 1) {
    convertFileName.textContent = convertFiles[0].name;
  } else {
    convertFileName.textContent = `${convertFiles.length} files selected`;
  }
  convertClear.classList.toggle("hidden", !convertFiles.length);
  syncConvert();
}

function clearConvertFiles() {
  convertFiles = [];
  convertFileInput.value = "";
  setConvertFiles([]);
  convertStatus.textContent = "";
  convertResult.classList.add("hidden");
  convertDownloadAll.classList.add("hidden");
  convertDownloadAll.href = "#";
  convertFileResults.innerHTML = "";
  convertStats.textContent = "";
}

function isPdfFile(file) {
  return Boolean(
    file && (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"))
  );
}

function isJpgFile(file) {
  const name = (file?.name || "").toLowerCase();
  return Boolean(file && (name.endsWith(".jpg") || name.endsWith(".jpeg") || file.type === "image/jpeg"));
}

function isWordFile(file) {
  const name = (file?.name || "").toLowerCase();
  return Boolean(
    file &&
      (name.endsWith(".docx") ||
        name.endsWith(".doc") ||
        file.type === "application/msword" ||
        file.type ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document")
  );
}

function takeConvertFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) {
    setConvertFiles([]);
    return;
  }
  const dir = currentConvertDir();
  const filtered =
    dir === "word-to-pdf"
      ? files.filter(isWordFile)
      : dir === "jpg-to-pdf"
        ? files.filter(isJpgFile)
        : files.filter(isPdfFile);
  if (!filtered.length) {
    convertFileInput.value = "";
    setConvertFiles([]);
    convertStatus.textContent =
      dir === "word-to-pdf"
        ? "Only Word files (.doc / .docx) are allowed."
        : dir === "jpg-to-pdf"
          ? "Only JPG files (.jpg / .jpeg) are allowed."
          : "Only PDF files are allowed.";
    return;
  }
  if (filtered.length > MAX_FILES) {
    convertFileInput.value = "";
    setConvertFiles([]);
    convertStatus.textContent = `Upload up to ${MAX_FILES} files at once.`;
    return;
  }
  setConvertFiles(filtered);
  convertStatus.textContent = "";
}

convertForm.querySelectorAll('input[name="convert-dir"]').forEach((input) => {
  input.addEventListener("change", () => {
    clearConvertFiles();
    syncConvert();
  });
});
syncConvert();

convertFileInput.addEventListener("change", () => {
  takeConvertFiles(convertFileInput.files);
});

convertClear.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  clearConvertFiles();
});

["dragenter", "dragover"].forEach((eventName) => {
  convertDropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    convertDropzone.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  convertDropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    convertDropzone.classList.remove("dragover");
  });
});

convertDropzone.addEventListener("drop", (event) => {
  takeConvertFiles(event.dataTransfer.files);
});

function moveConvertFile(from, to) {
  if (from < 0 || to < 0 || from >= convertFiles.length || to >= convertFiles.length || from === to) {
    return;
  }
  const [item] = convertFiles.splice(from, 1);
  convertFiles.splice(to, 0, item);
  setConvertFiles(convertFiles);
}

function renderJpgOrder() {
  jpgOrderList.innerHTML = convertFiles
    .map(
      (file, index) => `
      <li class="merge-item" draggable="true" data-index="${index}">
        <span class="merge-handle" aria-hidden="true">⋮⋮</span>
        <span class="merge-index">${index + 1}</span>
        <span class="merge-name" title="${file.name}">${file.name}</span>
        <div class="merge-controls">
          <button type="button" class="jpg-up" data-index="${index}" ${index === 0 ? "disabled" : ""} title="Move up">↑</button>
          <button type="button" class="jpg-down" data-index="${index}" ${index === convertFiles.length - 1 ? "disabled" : ""} title="Move down">↓</button>
        </div>
      </li>`
    )
    .join("");
}

jpgOrderList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-index]");
  if (!button) {
    return;
  }
  event.preventDefault();
  const index = Number(button.dataset.index);
  if (Number.isNaN(index)) {
    return;
  }
  if (button.classList.contains("jpg-up")) {
    moveConvertFile(index, index - 1);
  } else if (button.classList.contains("jpg-down")) {
    moveConvertFile(index, index + 1);
  }
});

jpgOrderList.addEventListener("dragstart", (event) => {
  const item = event.target.closest(".merge-item");
  if (!item) {
    return;
  }
  jpgDragIndex = Number(item.dataset.index);
  item.classList.add("dragging");
  event.dataTransfer.effectAllowed = "move";
  try {
    event.dataTransfer.setData("text/plain", String(jpgDragIndex));
  } catch (_error) {
    // Some browsers reject setData during certain drag starts.
  }
});

jpgOrderList.addEventListener("dragend", () => {
  jpgDragIndex = null;
  jpgOrderList.querySelectorAll(".merge-item").forEach((item) => {
    item.classList.remove("dragging", "drag-over");
  });
});

jpgOrderList.addEventListener("dragover", (event) => {
  event.preventDefault();
  const item = event.target.closest(".merge-item");
  if (!item) {
    return;
  }
  jpgOrderList.querySelectorAll(".merge-item").forEach((row) => {
    row.classList.toggle("drag-over", row === item);
  });
});

jpgOrderList.addEventListener("drop", (event) => {
  event.preventDefault();
  const item = event.target.closest(".merge-item");
  if (!item || jpgDragIndex === null) {
    return;
  }
  moveConvertFile(jpgDragIndex, Number(item.dataset.index));
  jpgDragIndex = null;
});

function showConvertResult(data) {
  const files = data.files || [];
  convertFileResults.innerHTML = files
    .map(
      (item) =>
        `<li><span>${item.original_name} → ${item.output_name}</span><a href="${item.download_url}" download>Download</a></li>`
    )
    .join("");
  if (data.zip_url && files.length > 1) {
    convertDownloadAll.href = data.zip_url;
    convertDownloadAll.classList.remove("hidden");
  } else {
    convertDownloadAll.classList.add("hidden");
  }
  if (data.page_count) {
    convertStats.textContent = `Combined ${data.file_count} JPG${data.file_count > 1 ? "s" : ""} into ${data.page_count} page${data.page_count > 1 ? "s" : ""}.`;
  } else {
    convertStats.textContent = `Converted ${files.length} file${files.length > 1 ? "s" : ""}.`;
  }
  convertResult.classList.remove("hidden");
  convertStatus.textContent = files.length > 1 ? "Done. Download all below." : "Done.";
}

convertForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentConvertDir()) {
    convertStatus.textContent = "Choose a conversion first.";
    return;
  }
  if (!convertFiles.length) {
    convertStatus.textContent = "Choose files first.";
    return;
  }

  convertBtn.disabled = true;
  convertResult.classList.add("hidden");
  convertStatus.textContent =
    convertFiles.length > 1 ? `Converting ${convertFiles.length} files...` : "Converting...";

  try {
    const body = new FormData();
    body.append("direction", currentConvertDir());
    convertFiles.forEach((file) => body.append("files", file));
    const response = await fetch("/api/convert", {
      method: "POST",
      body,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Conversion failed.");
    }
    showConvertResult(data);
  } catch (error) {
    convertStatus.textContent = error.message;
  } finally {
    convertBtn.disabled = false;
  }
});

function syncMerge() {
  const count = mergeFiles.length;
  mergeOrderStep.classList.toggle("hidden", count < 1);
  mergeClear.classList.toggle("hidden", count < 1);
  mergeBtn.classList.toggle("hidden", count < 2);
  if (count < 1) {
    mergeFileName.textContent = "No file selected";
    mergeBtn.textContent = "Merge PDFs";
  } else if (count === 1) {
    mergeFileName.textContent = "1 file selected — add at least one more";
    mergeBtn.textContent = "Merge PDFs";
  } else {
    mergeFileName.textContent = `${count} files selected`;
    mergeBtn.textContent = `Merge ${count} PDFs`;
  }
  renderMergeList();
}

function clearMergeFiles() {
  mergeFiles = [];
  mergeDragIndex = null;
  mergeFileInput.value = "";
  mergeList.innerHTML = "";
  mergeStatus.textContent = "";
  syncMerge();
}

function moveMergeFile(from, to) {
  if (from < 0 || to < 0 || from >= mergeFiles.length || to >= mergeFiles.length || from === to) {
    return;
  }
  const [item] = mergeFiles.splice(from, 1);
  mergeFiles.splice(to, 0, item);
  syncMerge();
}

function renderMergeList() {
  mergeList.innerHTML = mergeFiles
    .map(
      (file, index) => `
      <li class="merge-item" draggable="true" data-index="${index}">
        <span class="merge-handle" aria-hidden="true">⋮⋮</span>
        <span class="merge-index">${index + 1}</span>
        <span class="merge-name" title="${file.name}">${file.name}</span>
        <div class="merge-controls">
          <button type="button" class="merge-up" data-index="${index}" ${index === 0 ? "disabled" : ""} title="Move up">↑</button>
          <button type="button" class="merge-down" data-index="${index}" ${index === mergeFiles.length - 1 ? "disabled" : ""} title="Move down">↓</button>
          <button type="button" class="merge-remove" data-index="${index}" title="Remove">✕</button>
        </div>
      </li>`
    )
    .join("");
}

function takeMergeFiles(fileList, append = true) {
  const files = Array.from(fileList || []).filter(isPdfFile);
  if (!files.length) {
    if (!append || !mergeFiles.length) {
      mergeFileInput.value = "";
      clearMergeFiles();
    }
    mergeStatus.textContent = "Only PDF files are allowed.";
    return;
  }
  const next = append ? mergeFiles.concat(files) : files;
  if (next.length > MAX_FILES) {
    mergeStatus.textContent = `Upload up to ${MAX_FILES} PDFs at once.`;
    return;
  }
  mergeFiles = next;
  mergeStatus.textContent = "";
  mergeResult.classList.add("hidden");
  syncMerge();
}

mergeFileInput.addEventListener("change", () => {
  takeMergeFiles(mergeFileInput.files, true);
  mergeFileInput.value = "";
});

mergeClear.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  clearMergeFiles();
  mergeResult.classList.add("hidden");
});

["dragenter", "dragover"].forEach((eventName) => {
  mergeDropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    mergeDropzone.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  mergeDropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    mergeDropzone.classList.remove("dragover");
  });
});

mergeDropzone.addEventListener("drop", (event) => {
  takeMergeFiles(event.dataTransfer.files, true);
});

mergeList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-index]");
  if (!button) {
    return;
  }
  const index = Number(button.dataset.index);
  if (Number.isNaN(index)) {
    return;
  }
  if (button.classList.contains("merge-up")) {
    moveMergeFile(index, index - 1);
  } else if (button.classList.contains("merge-down")) {
    moveMergeFile(index, index + 1);
  } else if (button.classList.contains("merge-remove")) {
    mergeFiles.splice(index, 1);
    syncMerge();
    if (!mergeFiles.length) {
      mergeResult.classList.add("hidden");
    }
  }
});

mergeList.addEventListener("dragstart", (event) => {
  const item = event.target.closest(".merge-item");
  if (!item) {
    return;
  }
  mergeDragIndex = Number(item.dataset.index);
  item.classList.add("dragging");
  event.dataTransfer.effectAllowed = "move";
  try {
    event.dataTransfer.setData("text/plain", String(mergeDragIndex));
  } catch (_error) {
    // Some browsers reject setData during certain drag starts; ignore.
  }
});

mergeList.addEventListener("dragend", () => {
  mergeDragIndex = null;
  mergeList.querySelectorAll(".merge-item").forEach((item) => {
    item.classList.remove("dragging", "drag-over");
  });
});

mergeList.addEventListener("dragover", (event) => {
  event.preventDefault();
  const item = event.target.closest(".merge-item");
  if (!item) {
    return;
  }
  mergeList.querySelectorAll(".merge-item").forEach((row) => {
    row.classList.toggle("drag-over", row === item);
  });
});

mergeList.addEventListener("drop", (event) => {
  event.preventDefault();
  const item = event.target.closest(".merge-item");
  if (!item || mergeDragIndex === null) {
    return;
  }
  const to = Number(item.dataset.index);
  moveMergeFile(mergeDragIndex, to);
  mergeDragIndex = null;
});

mergeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (mergeFiles.length < 2) {
    mergeStatus.textContent = "Upload at least 2 PDFs to merge.";
    return;
  }

  mergeBtn.disabled = true;
  mergeResult.classList.add("hidden");
  mergeStatus.textContent = `Merging ${mergeFiles.length} PDFs...`;

  try {
    const body = new FormData();
    mergeFiles.forEach((file) => body.append("files", file));
    const response = await fetch("/api/merge", {
      method: "POST",
      body,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Merge failed.");
    }
    mergeDownload.href = data.download_url;
    mergeDownload.download = data.output_name || "merged.pdf";
    mergeStats.textContent = `Merged ${data.file_count} files into ${data.page_count} pages.`;
    mergeResult.classList.remove("hidden");
    mergeStatus.textContent = "Done.";
  } catch (error) {
    mergeStatus.textContent = error.message;
  } finally {
    mergeBtn.disabled = false;
  }
});

syncMerge();

function syncJpgBulk() {
  const count = jpgBulkFiles.length;
  jpgBulkClear.classList.toggle("hidden", count < 1);
  jpgBulkBtn.classList.toggle("hidden", count < 1);
  if (count < 1) {
    jpgBulkFileName.textContent = "No file selected";
    jpgBulkBtn.textContent = "Convert to PDFs";
  } else if (count === 1) {
    jpgBulkFileName.textContent = jpgBulkFiles[0].name;
    jpgBulkBtn.textContent = "Convert to PDF";
  } else {
    jpgBulkFileName.textContent = `${count} files selected`;
    jpgBulkBtn.textContent = `Convert ${count} JPGs to separate PDFs`;
  }
}

function clearJpgBulk() {
  jpgBulkFiles = [];
  jpgBulkFileInput.value = "";
  jpgBulkStatus.textContent = "";
  jpgBulkResult.classList.add("hidden");
  jpgBulkDownloadAll.classList.add("hidden");
  jpgBulkDownloadAll.href = "#";
  jpgBulkFileResults.innerHTML = "";
  jpgBulkStats.textContent = "";
  syncJpgBulk();
}

function takeJpgBulkFiles(fileList) {
  const files = Array.from(fileList || []).filter(isJpgFile);
  if (!files.length) {
    jpgBulkStatus.textContent = "Only JPG files (.jpg / .jpeg) are allowed.";
    return;
  }
  const next = jpgBulkFiles.concat(files);
  if (next.length > MAX_FILES) {
    jpgBulkStatus.textContent = `Upload up to ${MAX_FILES} JPGs at once.`;
    return;
  }
  jpgBulkFiles = next;
  jpgBulkStatus.textContent = "";
  jpgBulkResult.classList.add("hidden");
  syncJpgBulk();
}

jpgBulkFileInput.addEventListener("change", () => {
  takeJpgBulkFiles(jpgBulkFileInput.files);
  jpgBulkFileInput.value = "";
});

jpgBulkClear.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  clearJpgBulk();
});

["dragenter", "dragover"].forEach((eventName) => {
  jpgBulkDropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    jpgBulkDropzone.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  jpgBulkDropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    jpgBulkDropzone.classList.remove("dragover");
  });
});

jpgBulkDropzone.addEventListener("drop", (event) => {
  takeJpgBulkFiles(event.dataTransfer.files);
});

jpgBulkForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!jpgBulkFiles.length) {
    jpgBulkStatus.textContent = "Choose JPG files first.";
    return;
  }

  jpgBulkBtn.disabled = true;
  jpgBulkResult.classList.add("hidden");
  jpgBulkStatus.textContent =
    jpgBulkFiles.length > 1 ? `Converting ${jpgBulkFiles.length} JPGs...` : "Converting...";

  try {
    const body = new FormData();
    jpgBulkFiles.forEach((file) => body.append("files", file));
    const response = await fetch("/api/jpg-bulk", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Conversion failed.");
    }
    const files = data.files || [];
    jpgBulkFileResults.innerHTML = files
      .map(
        (item) =>
          `<li><span>${item.original_name} → ${item.output_name}</span><a href="${item.download_url}" download>Download</a></li>`
      )
      .join("");
    if (data.zip_url && files.length > 1) {
      jpgBulkDownloadAll.href = data.zip_url;
      jpgBulkDownloadAll.classList.remove("hidden");
    } else {
      jpgBulkDownloadAll.classList.add("hidden");
    }
    jpgBulkStats.textContent = `Created ${files.length} separate PDF${files.length > 1 ? "s" : ""}.`;
    jpgBulkResult.classList.remove("hidden");
    jpgBulkStatus.textContent = files.length > 1 ? "Done. Download all below." : "Done.";
  } catch (error) {
    jpgBulkStatus.textContent = error.message;
  } finally {
    jpgBulkBtn.disabled = false;
  }
});

syncJpgBulk();
