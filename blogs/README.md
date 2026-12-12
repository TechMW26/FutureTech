# MW Futuretech article

Use Node.js 22.12+ and npm. Run these commands in the project folder.

    npm ci
    npm run dev

Open the local URL printed by Vite. To type-check and build, run `npm run build`. Run `npm run preview` to serve the production build. The included dist folder is also ready to serve with a static HTTP server.

Edit the content in src/Article.tsx, the responsive styles in src/article.css, and the artwork in src/inspection.svg. The component includes the article guide, reading progress and footer. It has no site navbar. For integration, import Article into a React app with SVG support and install the dependencies listed in package.json. The standalone entry point uses src/base.css to reset the body margin.

Arimo and Gelasio are bundled locally via Fontsource. Font licenses are included in dist and in the installed Fontsource packages.
