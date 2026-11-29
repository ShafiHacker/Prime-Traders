import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, getFirestore, collection, getDocs, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCRkKoE48FjYIjYfUNFEYzcxNueKUm6YOM",
    authDomain: "prime-traders-f3eec.firebaseapp.com",
    projectId: "prime-traders-f3eec",
    storageBucket: "prime-traders-f3eec.firebasestorage.app",
    messagingSenderId: "499740236001",
    appId: "1:499740236001:web:e623dfe11f6f96df22ffa0",
    measurementId: "G-6CGVKBZFJK"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

let db;
try {
    db = initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    });
} catch (e) {
    db = getFirestore(app);
}

const productsGrid = document.getElementById('dropshipProductsGrid');
const totalItemsBadge = document.getElementById('totalItemsBadge');
const categoryList = document.getElementById('categoryList');

let allProducts = [];
let selectedOrderProduct = null;

function showToast(message) {
    let existingToast = document.getElementById('customToastNotification');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.id = 'customToastNotification';
    toast.innerText = message;
    toast.style.cssText = `
        position: fixed; bottom: 30px; right: 30px; background: #10b981; color: #ffffff;
        padding: 12px 20px; border-radius: 8px; font-weight: 700; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.3);
        z-index: 99999; font-family: sans-serif; font-size: 13px; transition: opacity 0.3s ease;
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

async function fetchDropshipCatalog() {
    if (!productsGrid) return;
    productsGrid.innerHTML = '<p style="grid-column: 1/-1; text-align:center; padding: 40px; color:#64748b;">Loading Dropship Catalog...</p>';

    try {
        const querySnapshot = await getDocs(collection(db, "products"));
        allProducts = [];

        querySnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (data.status !== 'Inactive') {
                allProducts.push({ id: docSnap.id, ...data });
            }
        });

        renderProducts(allProducts);
        updateCategoryCounts(allProducts);

    } catch (error) {
        console.error("Error fetching dropship products:", error);
        productsGrid.innerHTML = `<p style="grid-column: 1/-1; text-align:center; color:#ef4444;">Error: ${error.message}</p>`;
    }
}

function renderProducts(productsArray) {
    if (totalItemsBadge) {
        totalItemsBadge.innerText = `Total: ${productsArray.length} Items`;
    }

    if (productsArray.length === 0) {
        productsGrid.innerHTML = '<p style="grid-column: 1/-1; text-align:center; padding: 40px; color:#64748b;">No products available.</p>';
        return;
    }

    let cardsHTML = '';
    productsArray.forEach(item => {
        const mainRate = item.price || item.wholesaleRate || item.wholesalePrice || 0;
        const hhcVal = item.hhcPrice !== undefined ? item.hhcPrice : mainRate;
        const oshiVal = item.oshiPrice !== undefined ? item.oshiPrice : mainRate;
        const markazVal = item.markazPrice !== undefined ? item.markazPrice : mainRate;
        const primeVal = item.primePrice !== undefined ? item.primePrice : mainRate;

        const imgUrl = (item.images && item.images.length > 0) ? item.images[0] : (item.image || 'logo.png');
        const safeTitle = (item.title || 'Product').replace(/'/g, "\\'");

        cardsHTML += `
            <div class="product-card">
                <div class="product-img-box">
                    <span class="badge-tag">Wholesale</span>
                    <img src="${imgUrl}" alt="${item.title}" onerror="this.src='logo.png'">
                </div>
                <div class="product-info">
                    <div style="font-size:10px; color:#64748b; font-weight:700; text-transform:uppercase; margin-bottom:3px;">
                        ${item.category || 'General'}
                    </div>
                    <div class="product-title">${item.title || 'Untitled'}</div>
                    
                    <div style="background: #0f172a; padding: 8px; border-radius: 8px; margin: 8px 0; border: 1px solid #1e293b; font-size: 11px;">
                        <div style="display: flex; justify-content: space-between; color: #94a3b8; padding: 2px 0;">
                            <span>HHC Dropshipping:</span> <strong style="color: #f59e0b;">PKR ${hhcVal}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; color: #94a3b8; padding: 2px 0;">
                            <span>Oshi Dropshipping:</span> <strong style="color: #38bdf8;">PKR ${oshiVal}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; color: #94a3b8; padding: 2px 0;">
                            <span>Markaz Dropshipping:</span> <strong style="color: #10b981;">PKR ${markazVal}</strong>
                        </div>
                    </div>

                    <div style="background: #2e1065; padding: 8px 10px; border-radius: 8px; margin-bottom: 8px; border: 1px solid #7c3aed; display: flex; justify-content: space-between; align-items: center; font-size: 12px;">
                        <span style="color: #e9d5ff; font-weight: 700;">PRIME RATE:</span>
                        <strong style="color: #c084fc; font-size: 14px;">PKR ${primeVal}</strong>
                    </div>
                    
                    <div class="product-footer">
                        <div class="card-buttons" style="width: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
                            <button class="btn-cart-sm" onclick="addToDropshipCart('${item.id}', '${safeTitle}', ${primeVal})">
                                <i class="fas fa-shopping-cart"></i> Cart
                            </button>
                            <button class="btn-buynow-sm" onclick="openCheckoutModal('${safeTitle}', ${primeVal})">
                                <i class="fas fa-bolt"></i> Buy Now
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });

    productsGrid.innerHTML = cardsHTML;
}

// Open Checkout Modal
window.openCheckoutModal = function(title, price) {
    selectedOrderProduct = { title, price };
    
    document.getElementById('modalProductTitle').innerText = title;
    document.getElementById('modalSubtotalText').innerText = 'PKR ' + price.toLocaleString();
    document.getElementById('modalDeliveryText').innerText = 'PKR 200';
    document.getElementById('modalTotalText').innerText = 'PKR ' + (price + 200).toLocaleString();
    
    // Clear inputs
    document.getElementById('modalCustName').value = '';
    document.getElementById('modalCustPhone').value = '';
    document.getElementById('modalCustCity').value = '';
    document.getElementById('modalCustAddress').value = '';

    document.getElementById('dropshipCheckoutModal').style.display = 'flex';
};

window.closeCheckoutModal = function() {
    document.getElementById('dropshipCheckoutModal').style.display = 'none';
};

// Submit Order to Firestore
window.submitDropshipOrder = async function(e) {
    e.preventDefault();
    if (!selectedOrderProduct) return;

    const name = document.getElementById('modalCustName').value.trim();
    const phone = document.getElementById('modalCustPhone').value.trim();
    const city = document.getElementById('modalCustCity').value.trim();
    const address = document.getElementById('modalCustAddress').value.trim();
    
    const deliveryCharges = 200;
    const totalAmount = selectedOrderProduct.price + deliveryCharges;
    const trackingId = 'PT-' + Math.floor(1000 + Math.random() * 9000);

    const submitBtn = document.getElementById('modalSubmitBtn');
    submitBtn.innerText = "Placing Order...";
    submitBtn.disabled = true;

    try {
        await addDoc(collection(db, "orders"), {
            customTrackId: trackingId,
            custName: name,
            custPhone: phone,
            custCity: city,
            custAddress: address,
            prodDesc: selectedOrderProduct.title,
            parcelWeight: "0.5",
            prodAmount: selectedOrderProduct.price,
            delCharges: deliveryCharges,
            totalAmount: totalAmount,
            status: "Pending",
            source: "Dropshipping Hub",
            createdAt: serverTimestamp()
        });

        showToast(`Order Placed! Tracking ID: ${trackingId}`);
        alert(`Order successfully placed!\nTracking ID: ${trackingId}\nAdmin dashboard ke Shipments mein order add ho gaya hai.`);
        closeCheckoutModal();

    } catch (error) {
        console.error("Error submitting order:", error);
        alert("Order submit karne mein masla aaya. Dobara koshish karein!");
    } finally {
        submitBtn.innerText = "SUBMIT ORDER TO MAIN DASHBOARD";
        submitBtn.disabled = false;
    }
};

function updateCategoryCounts(products) {
    const countAllEl = document.getElementById('count-all');
    if (countAllEl) countAllEl.innerText = products.length;

    const categoryItems = document.querySelectorAll('.category-item');
    categoryItems.forEach(li => {
        const catName = li.getAttribute('data-category');
        if (catName && catName !== 'all') {
            const count = products.filter(p => p.category === catName).length;
            const badge = li.querySelector('.cat-count');
            if (badge) badge.innerText = count;
        }
    });
}

if (categoryList) {
    categoryList.addEventListener('click', (e) => {
        const item = e.target.closest('.category-item');
        if (!item) return;

        document.querySelectorAll('.category-item').forEach(el => el.classList.remove('active'));
        item.classList.add('active');

        const selectedCat = item.getAttribute('data-category');
        if (selectedCat === 'all') {
            renderProducts(allProducts);
        } else {
            const filtered = allProducts.filter(p => p.category === selectedCat);
            renderProducts(filtered);
        }
    });
}

let cartCount = 0;
window.addToDropshipCart = function(id, title, price) {
    cartCount++;
    const badge = document.getElementById('cartCount');
    if (badge) badge.innerText = cartCount;
    showToast(`"${title}" (PKR ${price}) Cart mein add ho gaya hai!`);
};

document.addEventListener('DOMContentLoaded', fetchDropshipCatalog);
// ==========================================
// PRODUCTS JSON BACKUP (EXPORT) & RESTORE (IMPORT)
// ==========================================

function mountProductsBackupBar() {
    if (document.getElementById('saProductsBackupBar')) return;

    const bar = document.createElement('div');
    bar.id = 'saProductsBackupBar';
    bar.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 20px;
        z-index: 9998;
        display: flex;
        align-items: center;
        gap: 8px;
        background: #0b132b;
        border: 1px solid #334155;
        padding: 8px 12px;
        border-radius: 10px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.35);
        font-family: 'Inter', sans-serif;
    `;

    const label = document.createElement('span');
    label.innerText = 'Products Backup:';
    label.style.cssText = 'color:#cbd5e1;font-size:11px;font-weight:700;margin-right:2px;';

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.innerHTML = '<i class="fas fa-download"></i> Export JSON';
    exportBtn.style.cssText = `
        background:#0284c7;color:#ffffff;border:none;padding:6px 10px;
        border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;
    `;
    exportBtn.addEventListener('click', exportProductsToJson);

    const importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.innerHTML = '<i class="fas fa-upload"></i> Import JSON';
    importBtn.style.cssText = `
        background:#f59e0b;color:#0b132b;border:none;padding:6px 10px;
        border-radius:6px;font-size:11px;font-weight:800;cursor:pointer;
    `;

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json,application/json';
    fileInput.style.display = 'none';

    importBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
            await importProductsFromJsonFile(file);
            fileInput.value = '';
        }
    });

    bar.appendChild(label);
    bar.appendChild(exportBtn);
    bar.appendChild(importBtn);
    bar.appendChild(fileInput);
    document.body.appendChild(bar);
}

window.exportProductsToJson = async function () {
    try {
        let itemsToExport = Array.isArray(allProducts) && allProducts.length > 0 ? allProducts : [];

        if (itemsToExport.length === 0) {
            const snap = await getDocs(collection(db, "products"));
            itemsToExport = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        }

        if (!itemsToExport.length) {
            showToast("Export karne ke liye koi product mojood nahi hai.");
            return;
        }

        // Firestore 'id' field alag rakhein taake clean data export ho
        const cleanProducts = itemsToExport.map(({ id, ...rest }) => rest);

        const payload = {
            exportedAt: new Date().toISOString(),
            collection: "products",
            totalProducts: cleanProducts.length,
            products: cleanProducts
        };

        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const dateStr = new Date().toISOString().slice(0, 10);

        const a = document.createElement("a");
        a.href = url;
        a.download = `sa-dropshipping-products-${dateStr}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);

        showToast(`Export complete: ${cleanProducts.length} products save ho gaye!`);
    } catch (err) {
        console.error("Export error:", err);
        alert("JSON export mein masla aaya: " + err.message);
    }
};

window.importProductsFromJsonFile = async function (file) {
    try {
        const rawText = await file.text();
        const parsed = JSON.parse(rawText);

        // Dono formats support karein: { products: [...] } ya direct [...]
        const rawList = Array.isArray(parsed)
            ? parsed
            : (Array.isArray(parsed.products) ? parsed.products : []);

        if (!rawList.length) {
            alert("Is JSON file mein koi valid products array nahi mila.");
            return;
        }

        const confirmRestore = confirm(
            `${rawList.length} products ko Firestore ke "products" collection mein restore karna hai?`
        );
        if (!confirmRestore) return;

        showToast(`Restoring ${rawList.length} products...`);

        let restoredCount = 0;
        for (const prod of rawList) {
            if (!prod || typeof prod !== "object") continue;

            const { id, createdAt, updatedAt, ...docData } = prod;
            const normalized = {
                ...docData,
                status: docData.status || "Active",
                restoredAt: serverTimestamp()
            };

            await addDoc(collection(db, "products"), normalized);
            restoredCount++;
        }

        showToast(`${restoredCount} products restore ho gaye!`);
        alert(`Restore complete! ${restoredCount} products Firestore mein add ho gaye hain.`);

        if (typeof fetchDropshipCatalog === "function") {
            await fetchDropshipCatalog();
        }
    } catch (err) {
        console.error("Import error:", err);
        alert("JSON import/restore mein masla aaya: " + err.message);
    }
};

document.addEventListener("DOMContentLoaded", mountProductsBackupBar);
if (document.readyState !== "loading") {
    mountProductsBackupBar();
}
