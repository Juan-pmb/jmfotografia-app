-- CreateTable
CREATE TABLE "Devolucion" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pedidoId" INTEGER NOT NULL,
    "valor" INTEGER NOT NULL,
    "observaciones" TEXT,
    "fechaDevolucion" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaCreacion" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Devolucion_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Devolucion_pedidoId_idx" ON "Devolucion"("pedidoId");

-- CreateIndex
CREATE INDEX "Devolucion_fechaDevolucion_idx" ON "Devolucion"("fechaDevolucion");
