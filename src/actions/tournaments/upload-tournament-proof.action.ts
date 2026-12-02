"use server";

import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { deleteAsset, uploadAsset } from "@/lib/assets-storage";
import { UploadTournamentProofSchema } from "@/schemas";
import { assertCanManageTournament } from "./tournament-action-auth";

const MAX_PROOF_SIZE_BYTES = 8 * 1024 * 1024;

export async function uploadTournamentProofAction(
  formData: FormData,
) {
  let uploadedPathname: string | null = null;

  try {
    const parsed = UploadTournamentProofSchema.safeParse({
      tournamentId: formData.get("tournamentId"),
    });

    if (!parsed.success) {
      throw new Error("Torneo inválido");
    }

    const { tournamentId } = parsed.data;
    await assertCanManageTournament(tournamentId);

    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new Error("Debes seleccionar una imagen");
    }

    if (!file.type.startsWith("image/")) {
      throw new Error("Solo se permiten imágenes");
    }

    if (file.size > MAX_PROOF_SIZE_BYTES) {
      throw new Error("La imagen supera el límite de 8 MB");
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: { status: true, proofImage: true },
    });

    if (!tournament) {
      throw new Error("Torneo no encontrado");
    }

    if (tournament.status === "finished" || tournament.status === "cancelled") {
      throw new Error("No se puede modificar el comprobante de este torneo");
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const outputBuffer = await sharp(inputBuffer)
      .rotate()
      .webp({ quality: 90, effort: 4 })
      .toBuffer();

    uploadedPathname = `tournaments/proofs/${tournamentId}-${crypto.randomUUID()}.webp`;
    const asset = await uploadAsset({
      path: uploadedPathname,
      buffer: outputBuffer,
      contentType: "image/webp",
    });

    await prisma.tournament.update({
      where: { id: tournamentId },
      data: { proofImage: asset.pathname },
      select: { id: true },
    });

    if (tournament.proofImage && tournament.proofImage !== asset.pathname) {
      await deleteAsset(tournament.proofImage);
    }

    return { pathname: asset.pathname };
  } catch (error) {
    if (uploadedPathname) {
      await deleteAsset(uploadedPathname).catch(() => undefined);
    }

    console.error("[uploadTournamentProofAction]", error);
    throw new Error(
      error instanceof Error ? error.message : "Error subiendo el comprobante",
    );
  }
}
