interface Proprietes {
  donnees: Record<string, unknown>;
}

export function DonneesStructurees({ donnees }: Proprietes) {
  const jsonSecurise = JSON.stringify(donnees).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonSecurise }}
    />
  );
}
