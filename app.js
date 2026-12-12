
// =====================================================
// KLUBO ONLINE - MARKETPLACE HOMEPAGE
// =====================================================

// 1. SUPABASE CONFIGURATION

const SUPABASE_URL = "https://jvvikokdhjzhqvjvppig.supabase.co";
const SUPABASE_KEY = "sb_publishable_1cQH2bCWY3dS-fIksacosA_sm-U-v3e";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// 2. HTML ELEMENTS

const productGrid = document.getElementById("productGrid");
const productCount = document.getElementById("productCount");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");

let products = [];
let selectedCategory = "";


// 3. SELLER INFORMATION

function getSeller(product) {
    return product.sellers || {};
}


// 4. PRICE FORMATTING

function formatPrice(price, currency) {
    const amount = Number(price || 0);

    const selectedCurrency = String(currency || "LRD")
        .trim()
        .toUpperCase();

    const formattedAmount = amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    if (selectedCurrency === "USD" || selectedCurrency === "$") {
        return "$" + formattedAmount;
    }

    if (
        selectedCurrency === "LRD" ||
        selectedCurrency === "L$" ||
        selectedCurrency === ""
    ) {
        return "L$ " + formattedAmount;
    }

    return selectedCurrency + " " + formattedAmount;
}


// 5. STOCK INFORMATION

function getStockQuantity(product) {
    const inventoryType = String(
        product.inventory_type || ""
    ).toLowerCase();

    if (inventoryType === "standard") {
        return Number(product.stock_quantity || 0);
    }

    if (
        inventoryType === "sneakers" ||
        inventoryType === "clothing"
    ) {
        let sizes = product.size_stock || {};

        if (typeof sizes === "string") {
            try {
                sizes = JSON.parse(sizes);
            } catch {
                sizes = {};
            }
        }

        return Object.values(sizes).reduce(
            (total, quantity) => total + Number(quantity || 0),
            0
        );
    }

    return null;
}


function getStockStatus(product) {
    const stock = getStockQuantity(product);

    if (stock === null) {
        return {
            text: "Availability not specified",
            className: "stock-unknown"
        };
    }

    if (stock <= 0) {
        return {
            text: "Out of stock",
            className: "stock-out"
        };
    }

    if (stock <= 5) {
        return {
            text: "Only " + stock + " left",
            className: "stock-low"
        };
    }

    return {
        text: "In stock",
        className: "stock-available"
    };
}


// 6. LOAD PRODUCTS AND SELLER INFORMATION

async function loadProducts() {
    if (!productGrid) {
        console.error("Product grid not found.");
        return;
    }

    productGrid.innerHTML = `
        <div class="loading">
            <p>Loading products from Klubo Online...</p>
        </div>
    `;

    if (productCount) {
        productCount.textContent = "Please wait...";
    }

    try {
        // First, retrieve all publicly visible available products.
        const { data: productData, error: productError } = await db
            .from("products")
            .select(`
                id,
                name,
                price,
                currency,
                photo_url,
                description,
                category,
                location,
                available,
                seller_id,
                inventory_type,
                stock_quantity,
                size_stock,
                created_at
            `)
            .eq("available", true)
            .order("created_at", { ascending: false });

        if (productError) {
            throw productError;
        }

        const loadedProducts = productData || [];

        // Retrieve the seller profiles separately.
        const sellerIds = [
            ...new Set(
                loadedProducts
                    .map(product => product.seller_id)
                    .filter(Boolean)
            )
        ];

        let sellerMap = {};

        if (sellerIds.length > 0) {
            const { data: sellerData, error: sellerError } = await db
                .from("sellers")
                .select(`
                    id,
                    name,
                    shop_name,
                    shop_slug,
                    location
                `)
                .in("id", sellerIds);

            if (sellerError) {
                console.warn(
                    "Seller information could not be loaded:",
                    sellerError
                );
            } else {
                (sellerData || []).forEach(seller => {
                    sellerMap[seller.id] = seller;
                });
            }
        }

        // Attach the seller information to each product.
        products = loadedProducts.map(product => ({
            ...product,
            sellers: sellerMap[product.seller_id] || {}
        }));

        // Hide products with zero stock.
        // Products with legacy inventory remain visible.
        products = products.filter(product => {
            const stock = getStockQuantity(product);
            return stock === null || stock > 0;
        });

        displayProducts(products);

        console.log("Klubo marketplace loaded:", products.length, "products.");

    } catch (error) {
        console.error("Product loading error:", error);

        productGrid.innerHTML = `
            <div class="empty-message">
                <h3>Unable to load products</h3>
                <p>${escapeHTML(error.message || "Please try again.")}</p>
                <button id="retryProductsButton" type="button">
                    Try Again
                </button>
            </div>
        `;

        if (productCount) {
            productCount.textContent = "Products unavailable";
        }

        document
            .getElementById("retryProductsButton")
            ?.addEventListener("click", loadProducts);
    }
}


// 7. SAFE TEXT DISPLAY

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// 8. CREATE PRODUCT CARD

function createProductCard(product) {
    const seller = getSeller(product);

    const card = document.createElement("article");
    card.className = "product-card";

    // Product image
    const imageWrapper = document.createElement("div");
    imageWrapper.className = "product-image-wrap";

    const image = document.createElement("img");
    image.src = product.photo_url ||
        "https://placehold.co/500x500?text=Klubo+Online";

    image.alt = product.name || "Marketplace product";
    image.loading = "lazy";

    image.onerror = function () {
        this.onerror = null;
        this.src = "https://placehold.co/500x500?text=Klubo+Online";
    };

    imageWrapper.appendChild(image);

    // Product information
    const info = document.createElement("div");
    info.className = "product-info";

    const category = document.createElement("span");
    category.className = "product-category";
    category.textContent = product.category || "General";

    const name = document.createElement("h3");
    name.textContent = product.name || "Unnamed product";

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = formatPrice(product.price, product.currency);

    const stock = document.createElement("span");
    const stockStatus = getStockStatus(product);

    stock.className = "product-stock " + stockStatus.className;
    stock.textContent = stockStatus.text;

    const location = document.createElement("p");
    location.className = "product-location";
    location.textContent =
        product.location || seller.location || "Liberia";

    const sellerName = document.createElement("p");
    sellerName.className = "product-seller";
    sellerName.textContent =
        seller.shop_name || seller.name || "Local Seller";

    info.append(
        category,
        name,
        price,
        stock,
        location,
        sellerName
    );

    // Visit shop
    const actions = document.createElement("div");
    actions.className = "product-actions";

    const shopButton = document.createElement("button");
    shopButton.type = "button";
    shopButton.className = "visit-shop-button";
    shopButton.textContent = "Visit Shop →";

    shopButton.addEventListener("click", () => {
        if (seller.shop_slug) {
            window.location.href =
                "shop.html?slug=" +
                encodeURIComponent(seller.shop_slug);
        } else {
            alert(
                "This seller's shop page is not available yet."
            );
        }
    });

    actions.appendChild(shopButton);

    card.append(imageWrapper, info, actions);

    return card;
}


// 9. DISPLAY PRODUCTS

function displayProducts(items) {
    productGrid.innerHTML = "";

    if (productCount) {
        productCount.textContent =
            items.length +
            (items.length === 1 ? " product" : " products");
    }

    if (items.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-message";

        const heading = document.createElement("h3");
        heading.textContent = "No products found";

        const message = document.createElement("p");
        message.textContent =
            "Try another search or explore a different category.";

        empty.append(heading, message);
        productGrid.appendChild(empty);

        return;
    }

    items.forEach(product => {
        productGrid.appendChild(createProductCard(product));
    });
}


// 10. SEARCH AND CATEGORY FILTERING

function searchProducts() {
    const query = (searchInput?.value || "")
        .toLowerCase()
        .trim();

    const filtered = products.filter(product => {
        const seller = getSeller(product);

        const searchableText = [
            product.name,
            product.category,
            product.location,
            product.description,
            seller.shop_name,
            seller.name,
            seller.location
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        const matchesSearch = searchableText.includes(query);

        const matchesCategory =
            !selectedCategory ||
            String(product.category || "").toLowerCase() ===
            selectedCategory.toLowerCase();

        return matchesSearch && matchesCategory;
    });

    displayProducts(filtered);
}


// 11. SEARCH EVENT LISTENERS

if (searchInput) {
    searchInput.addEventListener("input", searchProducts);
}

if (searchButton) {
    searchButton.addEventListener("click", searchProducts);
}


// 12. CATEGORY EVENT LISTENERS

document.querySelectorAll(".category").forEach(button => {
    button.addEventListener("click", () => {
        const category = button.dataset.category || "";

        selectedCategory =
            selectedCategory === category ? "" : category;

        document.querySelectorAll(".category").forEach(item => {
            item.classList.toggle(
                "active",
                item.dataset.category === selectedCategory &&
                selectedCategory !== ""
            );
        });

        searchProducts();

        document
            .getElementById("marketplace")
            ?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
    });
});


// 13. START MARKETPLACE

loadProducts();
