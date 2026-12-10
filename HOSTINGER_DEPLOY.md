# Deploying Navami Satva to Shared Hostinger & Git

Your project is 100% ready for **Normal Shared Hostinger (PHP 8 + Apache/LiteSpeed)** — zero Node.js server required in production!

---

## Option 1: Fastest Upload to Hostinger (1 Minute via File Manager)
1. Log in to **Hostinger hPanel** → **Websites** → **Manage** → **File Manager**.
2. Open the `public_html` folder (delete the default `default.php` if present).
3. Click **Upload** and select **`hostinger-public_html.zip`** from your project folder:
   `C:\Users\shubh\.gemini\antigravity\scratch\navami-satva\hostinger-public_html.zip`
4. Right-click `hostinger-public_html.zip` inside `public_html` → **Extract** (make sure files like `index.html`, `.htaccess`, `assets/`, and `api/` sit directly inside `public_html/`).
5. Visit your domain!
   - **Storefront:** `https://yourdomain.com`
   - **Admin Portal:** `https://yourdomain.com/#admin`
   - **API Health Check:** `https://yourdomain.com/api/health`

### Database on Hostinger
- **Zero-Setup Mode (Default):** Works immediately out of the box using SQLite (`public_html/api/data/navami.db`, auto-created on first visit).
- **Optional MySQL Mode:** If you prefer Hostinger MySQL, create a database in **hPanel → Databases**, then open `public_html/api/config.php` and set:
  ```php
  define('DB_DRIVER', 'mysql');
  define('DB_HOST', 'localhost');
  define('DB_NAME', 'u123456789_navami');
  define('DB_USER', 'u123456789_admin');
  define('DB_PASS', 'your-mysql-password');
  ```

---

## Option 2: Push to GitHub & Auto-Deploy via Hostinger Git
1. Create a new empty repository on **GitHub** (e.g. `navami-satva`).
2. Push this local Git repo to GitHub:
   ```powershell
   cd "C:\Users\shubh\.gemini\antigravity\scratch\navami-satva"
   git remote add origin https://github.com/YOUR_USERNAME/navami-satva.git
   git push -u origin main
   ```
3. In **Hostinger hPanel → Advanced → Git**:
   - Paste your GitHub repository URL and branch `main`.
   - Leave Install Path as default (`public_html`).
   - Click **Create** → **Deploy**.
   - The root `.htaccess` automatically routes traffic into `public_html/` and blocks source folders (`client/`, `server/`, `.git/`).

### Updating Your Site Later
Whenever you make changes locally:
```powershell
npm run build:hostinger
git add .
git commit -m "Update storefront"
git push
```
Then click **Deploy** (or enable Auto-Deployment webhook) in Hostinger hPanel → Git.
