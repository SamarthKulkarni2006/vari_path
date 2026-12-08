import { readFile } from "node:fs/promises";
import { join } from "node:path";

const proteinRecords = {
  TP53: "NP_000537.3",
  BRCA1: "NP_009225.1",
} as const;

export async function GET(request: Request) {
  const gene = new URL(request.url).searchParams.get("gene")?.trim().toUpperCase();

  if (!gene || !(gene in proteinRecords)) {
    return Response.json({ error: "Protein sequence is not available for this gene." }, { status: 400 });
  }

  const accession = proteinRecords[gene as keyof typeof proteinRecords];

  try {
    const fasta = await readFile(
      join(process.cwd(), "data", "protein_sequences", `${accession}.fasta`),
      "utf8",
    );
    const [header, ...sequenceLines] = fasta.trim().split(/\r?\n/);
    const sequence = sequenceLines.join("").replace(/\s/g, "").toUpperCase();

    if (!header?.startsWith(">") || !sequence || !/^[ACDEFGHIKLMNPQRSTVWY]+$/.test(sequence)) {
      return Response.json({ error: `The ${gene} FASTA file is empty or invalid.` }, { status: 500 });
    }

    return Response.json({ gene, accession, sequence });
  } catch {
    return Response.json({ error: `The ${gene} FASTA file could not be read.` }, { status: 404 });
  }
}
