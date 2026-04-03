# 🛠️ Nightflow Contribution Guide

Welcome to the Nightflow developer community! To maintain a stable and professional production environment, all developers must follow this Git workflow.

## 🌿 Branching Strategy

- **`main`**: Production-only branch. Matches the live `nightflow.vercel.app`. **No direct pushes allowed.**
- **`develop`**: Staging/Integration branch. All features are merged here first.
- **`feature/<name>`**: Individual feature or bug fix branches.

---

## 🚀 Step-by-Step Workflow

### 1. Start a New Feature
Always branch off from `develop` to ensure you have the latest stable code.
```bash
git checkout develop
git pull origin develop
git checkout -b feature/your-feature-name
```

### 2. Commit & Push
Work on your changes and push your branch to GitHub.
```bash
git add .
git commit -m "feat: adds specific functionality"
git push origin feature/your-feature-name
```

### 3. Open a Pull Request (PR)
On GitHub, open a PR targeting the **`develop`** branch.
- **Preview**: Vercel will automatically generate a unique preview URL for your PR. 
- **Review**: Ensure at least one other developer reviews and approves your code.

### 4. Merge to Develop
Once approved and the build passes, merge your feature into `develop`.

### 5. Production Release
When `develop` is stable and ready for production, an admin will merge `develop` into `main`. This triggers the final deployment to Vercel/Production.

---

## ⚠️ Safety Rules

- **Never** commit `.env` files. Use `.env.local` for your local secrets.
- **Always** run `npm run build` locally before pushing to ensure you haven't introduced build errors.
- **Use** descriptive commit messages (e.g., `feat:`, `fix:`, `refactor:`).
