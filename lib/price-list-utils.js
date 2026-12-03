"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_ADMIN_PIN = exports.ADMIN_SESSION_KEY = exports.PRICE_STORAGE_KEY = void 0;
exports.formatRupiah = formatRupiah;
exports.formatNumberId = formatNumberId;
exports.formatUpdatedAt = formatUpdatedAt;
exports.normalizeText = normalizeText;
exports.makeProductKey = makeProductKey;
exports.createProductId = createProductId;
exports.sortAndDedupeTiers = sortAndDedupeTiers;
exports.hydrateSeedCatalog = hydrateSeedCatalog;
exports.getLowestPrice = getLowestPrice;
exports.getNetPrice = getNetPrice;
exports.groupRawRows = groupRawRows;
exports.loadCatalogFromStorage = loadCatalogFromStorage;
exports.saveCatalogToStorage = saveCatalogToStorage;
exports.resetCatalogStorage = resetCatalogStorage;
exports.parseCatalogImportFile = parseCatalogImportFile;
exports.exportCatalogToCsv = exportCatalogToCsv;
const price_list_seed_1 = require("./price-list-seed");
exports.PRICE_STORAGE_KEY = "indofrozenfood:price-catalog:v1";
exports.ADMIN_SESSION_KEY = "indofrozenfood:price-admin-unlocked:v1";
exports.DEFAULT_ADMIN_PIN = process.env.NEXT_PUBLIC_PRICE_ADMIN_PIN || "1234";
function formatRupiah(value) {
    if (value === null || Number.isNaN(value)) {
        return "Hubungi Admin";
    }
    const rounded = Math.round(value);
    return `Rp ${rounded.toLocaleString("id-ID")}`;
}
function formatNumberId(value) {
    return Math.round(value).toLocaleString("id-ID");
}
function formatUpdatedAt(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
        return "-";
    }
    return (new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
    }).format(date) + " WIB");
}
function normalizeText(value) {
    return value.replace(/\s+/g, " ").trim();
}
function makeProductKey(supplier, namaProduk) {
    return `${normalizeText(supplier).toUpperCase()}:::${normalizeText(namaProduk).toUpperCase()}`;
}
function createProductId(supplier, namaProduk, index) {
    const slug = `${supplier}-${namaProduk}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
        .slice(0, 48);
    return index !== undefined ? `prd-${index}-${slug}` : `prd-${Date.now()}-${slug}`;
}
function sortAndDedupeTiers(tiers) {
    const byQty = new Map();
    for (const tier of tiers) {
        const minQty = Math.max(1, Math.round(tier.minQty));
        const harga = tier.harga === null || Number.isNaN(tier.harga)
            ? null
            : Math.max(0, Math.round(tier.harga));
        const discount = tier.discount && !Number.isNaN(tier.discount)
            ? Math.max(0, Math.round(tier.discount))
            : 0;
        const prev = byQty.get(minQty);
        byQty.set(minQty, {
            minQty,
            harga: harga === null && prev?.harga !== undefined ? prev.harga : harga,
            discount,
        });
    }
    return Array.from(byQty.values()).sort((a, b) => a.minQty - b.minQty);
}
function hydrateSeedCatalog() {
    const products = price_list_seed_1.INITIAL_PRICE_SEED.map(([supplier, namaProduk, rawTiers], idx) => ({
        id: createProductId(supplier, namaProduk, idx),
        supplier,
        namaProduk,
        tiers: rawTiers.map(([minQty, harga, discount]) => ({
            minQty,
            harga,
            discount,
        })),
    }));
    return {
        products,
        lastUpdated: price_list_seed_1.INITIAL_SEED_UPDATED_AT,
    };
}
function getLowestPrice(product) {
    let lowest = null;
    for (const tier of product.tiers) {
        if (tier.harga === null)
            continue;
        const netPrice = Math.max(0, tier.harga - (tier.discount || 0));
        if (lowest === null || netPrice < lowest) {
            lowest = netPrice;
        }
    }
    return lowest;
}
function getNetPrice(tier) {
    if (tier.harga === null)
        return null;
    return Math.max(0, tier.harga - (tier.discount || 0));
}
function groupRawRows(rows, existingProducts = [], mode = "replace") {
    const map = new Map();
    if (mode === "merge") {
        for (const existing of existingProducts) {
            const key = makeProductKey(existing.supplier, existing.namaProduk);
            map.set(key, {
                ...existing,
                tiers: [...existing.tiers],
            });
        }
    }
    let seq = existingProducts.length;
    for (const row of rows) {
        const supplier = normalizeText(row.supplier);
        const namaProduk = normalizeText(row.namaProduk);
        if (!supplier || !namaProduk)
            continue;
        const key = makeProductKey(supplier, namaProduk);
        const existing = map.get(key);
        const nextTier = {
            minQty: Math.max(1, Math.round(row.minQty || 1)),
            harga: row.harga,
            discount: Math.max(0, Math.round(row.discount || 0)),
        };
        if (existing) {
            existing.tiers = sortAndDedupeTiers([...existing.tiers, nextTier]);
        }
        else {
            map.set(key, {
                id: createProductId(supplier, namaProduk, seq++),
                supplier,
                namaProduk,
                tiers: [nextTier],
            });
        }
    }
    return Array.from(map.values()).map((product) => ({
        ...product,
        tiers: sortAndDedupeTiers(product.tiers),
    }));
}
function loadCatalogFromStorage() {
    if (typeof window === "undefined") {
        return { catalog: hydrateSeedCatalog(), storageError: null };
    }
    try {
        const raw = window.localStorage.getItem(exports.PRICE_STORAGE_KEY);
        if (!raw) {
            const initial = hydrateSeedCatalog();
            window.localStorage.setItem(exports.PRICE_STORAGE_KEY, JSON.stringify(initial));
            return { catalog: initial, storageError: null };
        }
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed.products)) {
            throw new Error("Format data tersimpan tidak valid.");
        }
        const validated = parsed.products
            .filter((item) => Boolean(item) &&
            typeof item.id === "string" &&
            typeof item.supplier === "string" &&
            typeof item.namaProduk === "string" &&
            Array.isArray(item.tiers) &&
            item.tiers.length > 0)
            .map((item) => ({
            ...item,
            supplier: normalizeText(item.supplier),
            namaProduk: normalizeText(item.namaProduk),
            tiers: sortAndDedupeTiers(item.tiers),
        }));
        return {
            catalog: {
                products: validated,
                lastUpdated: typeof parsed.lastUpdated === "string"
                    ? parsed.lastUpdated
                    : price_list_seed_1.INITIAL_SEED_UPDATED_AT,
            },
            storageError: null,
        };
    }
    catch (error) {
        const message = error instanceof Error
            ? error.message
            : "Gagal membaca data harga dari penyimpanan lokal.";
        return {
            catalog: hydrateSeedCatalog(),
            storageError: `${message} Data awal ditampilkan sementara.`,
        };
    }
}
function saveCatalogToStorage(catalog) {
    if (typeof window === "undefined")
        return null;
    try {
        window.localStorage.setItem(exports.PRICE_STORAGE_KEY, JSON.stringify(catalog));
        return null;
    }
    catch {
        return "Gagal menyimpan ke browser (kapasitas localStorage penuh). Perubahan tetap aktif pada sesi ini.";
    }
}
function resetCatalogStorage() {
    const initial = hydrateSeedCatalog();
    if (typeof window !== "undefined") {
        try {
            window.localStorage.setItem(exports.PRICE_STORAGE_KEY, JSON.stringify(initial));
        }
        catch {
            // Non-fatal; caller still gets initial catalog state
        }
    }
    return initial;
}
function parseLooseInteger(raw) {
    if (raw === null || raw === undefined)
        return null;
    if (typeof raw === "number") {
        return Number.isFinite(raw) ? Math.round(raw) : null;
    }
    const trimmed = String(raw).trim();
    if (!trimmed || trimmed === "-" || trimmed.toLowerCase() === "n/a") {
        return null;
    }
    const cleaned = trimmed.replace(/[,-]+$/, "");
    // Drop trailing decimal cents like .00 or ,00 before stripping thousand separators
    const withoutCents = cleaned.replace(/([.,]\d{1,2})$/, "");
    const digits = withoutCents.replace(/[^0-9]/g, "");
    if (!digits)
        return null;
    const num = Number.parseInt(digits, 10);
    return Number.isFinite(num) ? num : null;
}
function normalizeHeaderKey(key) {
    return key
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}
function extractRowFromRecord(record) {
    const normalized = {};
    for (const [k, v] of Object.entries(record)) {
        normalized[normalizeHeaderKey(k)] = v;
    }
    const supplierRaw = normalized.supplier ?? normalized.pemasok ?? normalized.vendor ?? normalized.brand;
    const produkRaw = normalized.namaproduk ?? normalized.produk ?? normalized.product ?? normalized.nama;
    const minQtyRaw = normalized.minqty ?? normalized.qty ?? normalized.minimalpembelian ?? normalized.minorder;
    const hargaRaw = normalized.harga ?? normalized.price ?? normalized.hargagrosir;
    const diskonRaw = normalized.diskon ?? normalized.discount ?? normalized.disc ?? 0;
    const supplier = normalizeText(String(supplierRaw ?? ""));
    const namaProduk = normalizeText(String(produkRaw ?? ""));
    if (!supplier || !namaProduk)
        return null;
    const minQty = parseLooseInteger(minQtyRaw) ?? 1;
    const harga = parseLooseInteger(hargaRaw);
    const discount = parseLooseInteger(diskonRaw) ?? 0;
    return {
        supplier,
        namaProduk,
        minQty: Math.max(1, minQty),
        harga: harga !== null ? Math.max(0, harga) : null,
        discount: Math.max(0, discount),
    };
}
function parseCsvLine(line, delimiter) {
    const result = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            }
            else {
                inQuotes = !inQuotes;
            }
        }
        else if (ch === delimiter && !inQuotes) {
            result.push(current.trim());
            current = "";
        }
        else {
            current += ch;
        }
    }
    result.push(current.trim());
    return result;
}
function parseCsvText(text) {
    const cleanText = text.replace(/^\uFEFF/, "");
    const lines = cleanText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
    if (lines.length < 2) {
        throw new Error("File CSV kosong atau tidak memiliki baris data.");
    }
    const headerLine = lines[0];
    const commaCount = (headerLine.match(/,/g) || []).length;
    const semiCount = (headerLine.match(/;/g) || []).length;
    const delimiter = semiCount > commaCount ? ";" : ",";
    const headers = parseCsvLine(headerLine, delimiter);
    const normHeaders = headers.map(normalizeHeaderKey);
    const hasSupplier = normHeaders.some((h) => ["supplier", "pemasok", "vendor", "brand"].includes(h));
    const hasProduk = normHeaders.some((h) => ["namaproduk", "produk", "product", "nama"].includes(h));
    if (!hasSupplier || !hasProduk) {
        throw new Error("Header CSV wajib memuat minimal kolom Supplier dan Nama Produk (plus Min. Qty, Harga, Diskon).");
    }
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
        const values = parseCsvLine(lines[i], delimiter);
        const record = {};
        headers.forEach((h, idx) => {
            record[h] = values[idx] ?? "";
        });
        const extracted = extractRowFromRecord(record);
        if (extracted)
            rows.push(extracted);
    }
    return rows;
}
async function parseCatalogImportFile(file) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (ext === "csv") {
        const text = await file.text();
        const rows = parseCsvText(text);
        if (rows.length === 0) {
            throw new Error("Tidak ada baris produk yang valid di file CSV.");
        }
        return rows;
    }
    if (ext === "json") {
        const text = await file.text();
        let parsed;
        try {
            parsed = JSON.parse(text);
        }
        catch {
            throw new Error("File JSON tidak valid.");
        }
        const items = Array.isArray(parsed)
            ? parsed
            : typeof parsed === "object" &&
                parsed !== null &&
                Array.isArray(parsed.products)
                ? parsed.products
                : null;
        if (!items) {
            throw new Error("JSON harus berupa array baris produk atau objek { products: [...] }.");
        }
        const rows = [];
        for (const item of items) {
            if (!item || typeof item !== "object")
                continue;
            const obj = item;
            // Support both flat row format and grouped { supplier, namaProduk, tiers } format
            if (Array.isArray(obj.tiers) && typeof obj.supplier === "string" && typeof obj.namaProduk === "string") {
                for (const t of obj.tiers) {
                    if (!t || typeof t !== "object")
                        continue;
                    const tier = t;
                    rows.push({
                        supplier: normalizeText(obj.supplier),
                        namaProduk: normalizeText(obj.namaProduk),
                        minQty: Math.max(1, parseLooseInteger(tier.minQty) ?? 1),
                        harga: parseLooseInteger(tier.harga),
                        discount: Math.max(0, parseLooseInteger(tier.discount) ?? 0),
                    });
                }
            }
            else {
                const extracted = extractRowFromRecord(obj);
                if (extracted)
                    rows.push(extracted);
            }
        }
        if (rows.length === 0) {
            throw new Error("Tidak ada baris produk yang valid di file JSON.");
        }
        return rows;
    }
    if (ext === "xlsx" || ext === "xls") {
        const XLSX = await Promise.resolve().then(() => __importStar(require("xlsx")));
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
            throw new Error("Workbook Excel tidak memiliki sheet.");
        }
        const worksheet = workbook.Sheets[firstSheetName];
        const records = XLSX.utils.sheet_to_json(worksheet, {
            defval: "",
        });
        if (records.length === 0) {
            throw new Error("Sheet Excel kosong.");
        }
        const firstKeys = Object.keys(records[0]).map(normalizeHeaderKey);
        const hasSupplier = firstKeys.some((h) => ["supplier", "pemasok", "vendor", "brand"].includes(h));
        const hasProduk = firstKeys.some((h) => ["namaproduk", "produk", "product", "nama"].includes(h));
        if (!hasSupplier || !hasProduk) {
            throw new Error("Kolom Excel wajib memuat Supplier dan Nama Produk (beserta Min. Qty, Harga, Diskon).");
        }
        const rows = [];
        for (const rec of records) {
            const extracted = extractRowFromRecord(rec);
            if (extracted)
                rows.push(extracted);
        }
        if (rows.length === 0) {
            throw new Error("Tidak ada baris produk valid di file Excel.");
        }
        return rows;
    }
    throw new Error("Format file belum didukung. Gunakan .csv, .xlsx, .xls, atau .json.");
}
function escapeCsvCell(value) {
    if (/[",\n\r]/.test(value)) {
        return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
}
function exportCatalogToCsv(products) {
    const header = "Supplier,Nama Produk,Min. Qty,Harga,Diskon";
    const lines = [header];
    for (const product of products) {
        for (const tier of product.tiers) {
            lines.push([
                escapeCsvCell(product.supplier),
                escapeCsvCell(product.namaProduk),
                String(tier.minQty),
                tier.harga === null ? "-" : String(tier.harga),
                String(tier.discount || 0),
            ].join(","));
        }
    }
    return `\uFEFF${lines.join("\r\n")}`;
}
