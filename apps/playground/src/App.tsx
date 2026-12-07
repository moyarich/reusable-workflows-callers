import { MDXProvider } from "@mdx-js/react";
import { DocumentationLink } from "@moyarich/moyaforge/headless";
import { RegistryRoutes } from "@moyarich/moyaforge/registry-routes";
import { navigation } from "virtual:moyaforge-mdx/metadata";
import { HashRouter, NavLink, Navigate, useLocation } from "react-router-dom";
import { DocumentationPre } from "./Mermaid";

function Pages() {
  const { pathname } = useLocation();
  if (pathname === "/" && navigation[0])
    return <Navigate to={navigation[0].path} replace />;
  return (
    <RegistryRoutes
      fallback={<p>Loading documentation…</p>}
      notFound={<h1>Page not found</h1>}
    />
  );
}

export function App() {
  return (
    <HashRouter>
      <MDXProvider components={{ a: DocumentationLink, pre: DocumentationPre }}>
        <header>Reusable Workflows Callers</header>
        <div className="layout">
          <aside>
            <nav aria-label="Documentation">
              {navigation.map((page) => (
                <NavLink key={page.path} to={page.path}>
                  {page.title}
                </NavLink>
              ))}
            </nav>
          </aside>
          <main>
            <Pages />
          </main>
        </div>
      </MDXProvider>
    </HashRouter>
  );
}
