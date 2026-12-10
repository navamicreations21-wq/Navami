# Navami Satva — Organic Pooja Essentials & Sacred Gifting E-Commerce

Full-stack animated e-commerce storefront and Admin Dashboard built for **Navami Satva (Navami Creations)**.

## Features
- **High-Converting Animated Storefront**: Hero spotlight carousel, floating sacred motifs, category filters, instant search, variant pills on cards, 1-click **Add to Bag**, and **Buy Now Express**.
- **Video Purity Reels & Real Customer Proof**: Embedded product showcase videos (`1890.mp4`, `3494.mp4`) and verified customer WhatsApp/Facebook review screenshots with lightbox proof viewer.
- **Flipkart-Smooth Express Checkout**: Slide-over Sacred Bag with Free Shipping progress bar, automatic 10% Bulk Blessing Discount (5+ items), `SATVA10` promo code, Cash on Delivery (COD), Instant UPI (`7483493989@upi`), and **Razorpay Checkout** support.
- **Live Order Tracking**: Customers can track orders anytime via Order ID (`NS-YYYY-XXXXXX`) or mobile number.
- **Full Admin Dashboard (`#admin`)**:
  - **Overview**: Revenue, total orders, pending fulfillment, low-stock alerts, units sold.
  - **Orders Manager**: Search & filter orders, view shipping details, update status (`PLACED` → `CONFIRMED` → `PACKED` → `SHIPPED` → `DELIVERED`), payment status, courier tracking ID, and internal notes.
  - **Catalog Manager**: Add, edit, hide, or delete products, upload product images, manage pack variants, pricing, MRP, and stock.
  - **Razorpay & Store Settings**: Connect Razorpay in seconds by entering your `Razorpay Key ID` & `Razorpay Key Secret` and toggling live checkout on.

## Running Locally
1. Build the frontend:
   ```powershell
   npm run build
   ```
2. Start the server (serves both API and built storefront on `http://localhost:5000`):
   ```powershell
   npm start
   ```
   Or for hot-reload development (runs Express on `:5000` and Vite on `:5173`):
   ```powershell
   npm run dev
   ```

## Admin Portal Access
- Click **Admin** in the top navbar (or visit `http://localhost:5000/#admin`).
- Sign in with your configured admin password (changeable anytime in **Admin → Razorpay & Settings** or via `ADMIN_PASSWORD`).

## Connecting Razorpay Later
1. Sign in to your [Razorpay Dashboard](https://dashboard.razorpay.com) and generate your API Key ID and Key Secret.
2. Open **Admin → Razorpay & Settings**.
3. Check **Enable Live Razorpay Checkout on Storefront**, paste your **Razorpay Key ID** and **Razorpay Key Secret**, and click **Save All Settings**.
4. Razorpay online payments (UPI, Cards, NetBanking, Wallets) with server-side HMAC-SHA256 signature verification will be active immediately.
