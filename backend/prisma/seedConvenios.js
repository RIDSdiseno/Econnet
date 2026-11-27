import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  // Crear convenio SEK
  const sek = await prisma.convenio.upsert({
    where: { tipo: "SEK" },
    update: {},
    create: {
      nombre: "Colegio SEK Chile",
      tipo: "SEK",
      descripcion: "Convenio institucional para alumnos y apoderados del Colegio SEK Chile.",
      activo: true,
    },
  });
  console.log("Convenio SEK creado/existente:", sek.id);

  // Crear código de activación
  await prisma.codigoConvenio.upsert({
    where: { codigo: "SEK_ECONNET2026" },
    update: {},
    create: {
      codigo: "SEK_ECONNET2026",
      convenioId: sek.id,
      activo: true,
    },
  });
  console.log("Código SEK_ECONNET2026 creado/existente");

  // Asignar productos 59 y 60 al convenio SEK
  for (const id of [59, 60]) {
    const p = await prisma.producto.findUnique({ where: { id } });
    if (p) {
      await prisma.producto.update({
        where: { id },
        data: { convenios: { connect: { id: sek.id } } },
      });
      console.log(`Producto ${id} asignado a convenio SEK`);
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
