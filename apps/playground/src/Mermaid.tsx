import {
  isValidElement,
  useEffect,
  useId,
  useState,
  type ComponentProps,
} from "react";

function MermaidDiagram({ source }: { source: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [svg, setSvg] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    void import("mermaid")
      .then(async ({ default: mermaid }) => {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "neutral",
        });
        const result = await mermaid.render("diagram-" + id, source);
        if (active) setSvg(result.svg);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [id, source]);
  if (error) return <pre>{source}</pre>;
  return svg ? (
    <figure className="diagram" dangerouslySetInnerHTML={{ __html: svg }} />
  ) : (
    <p>Loading diagram…</p>
  );
}

export function DocumentationPre({
  children,
  ...props
}: ComponentProps<"pre">) {
  if (
    isValidElement<{ className?: string; children?: unknown }>(children) &&
    children.props.className?.split(/\s+/).includes("language-mermaid") &&
    typeof children.props.children === "string"
  ) {
    return <MermaidDiagram source={children.props.children} />;
  }
  return <pre {...props}>{children}</pre>;
}
